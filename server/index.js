// ═══════════════════════════════════════════════════════════════
// JobPilot — Express API Server
// ═══════════════════════════════════════════════════════════════

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import logger from './utils/logger.js';
import { initDatabase, getRecentRuns, getRun, getActivityLog, getOverallStats, getAppliedJobs, getJobsByStatus, getDailyStats } from './db/database.js';
import { initPreferences, getAllPrefs, setPrefs, getPref } from './db/preferences.js';
import { runAutomation, getStatus, requestStop } from './engine/AutoApplyEngine.js';
import { startScheduler, stopScheduler, getNextRunTime, updateSchedule } from './scheduler.js';
import { notify } from './utils/telegram.js';
import multer from 'multer';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

// Ensure directories exist
['data', 'logs', 'sessions', 'screenshots'].forEach(dir => {
  const dirPath = path.join(__dirname, dir);
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
});

// Init database and preferences
initDatabase();
initPreferences();

// Configure file upload (Multer)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, __dirname),
  filename: (req, file, cb) => cb(null, 'resume.pdf')
});
const upload = multer({ storage });

// Create Express app
const app = express();
app.use(cors({
  origin: (origin, cb) => {
    // Allow any localhost origin (Vite may pick different ports)
    if (!origin || origin.match(/^http:\/\/localhost:\d+$/)) return cb(null, true);
    cb(null, false);
  }
}));
app.use(express.json());

// Serve screenshots
app.use('/screenshots', express.static(path.join(__dirname, 'screenshots')));

// ── Health Check ──
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// ── Automation Status ──
app.get('/api/status', (req, res) => {
  const status = getStatus();
  const nextRun = getNextRunTime();
  const stats = getOverallStats();
  res.json({ ...status, nextRun, stats });
});

// ── Run Automation ──
app.post('/api/run', async (req, res) => {
  const status = getStatus();
  if (status.isRunning) {
    return res.status(409).json({ error: 'Automation is already running' });
  }

  res.json({ message: 'Automation started', status: 'running' });

  // Run in background (don't await)
  runAutomation('manual').catch(err => {
    logger.error('Manual run failed', { error: err.message });
  });
});

// ── Stop Automation ──
app.post('/api/stop', (req, res) => {
  const stopped = requestStop();
  if (stopped) {
    res.json({ message: 'Stop signal sent — will halt after current application' });
  } else {
    res.status(400).json({ error: 'No automation currently running' });
  }
});

// ── Run History ──
app.get('/api/runs', (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const runs = getRecentRuns(limit);
  res.json(runs);
});

app.get('/api/runs/:id', (req, res) => {
  const run = getRun(parseInt(req.params.id));
  if (!run) return res.status(404).json({ error: 'Run not found' });

  const activities = getActivityLog(run.id, 200);
  res.json({ ...run, activities });
});

// ── Activity Log ──
app.get('/api/logs', (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  const runId = req.query.runId ? parseInt(req.query.runId) : null;
  const logs = getActivityLog(runId, limit);
  res.json(logs);
});

// ── Applied Jobs ──
app.get('/api/jobs/applied', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const jobs = getAppliedJobs(limit);
  res.json(jobs);
});

app.get('/api/jobs/:status', (req, res) => {
  const jobs = getJobsByStatus(req.params.status, parseInt(req.query.limit) || 50);
  res.json(jobs);
});

// ── Stats ──
app.get('/api/stats', (req, res) => {
  const stats = getOverallStats();
  const dailyStats = getDailyStats();
  res.json({ ...stats, daily: dailyStats });
});

// ── Schedule ──
app.get('/api/schedule', (req, res) => {
  const nextRun = getNextRunTime();
  res.json({
    morning: process.env.SCHEDULE_MORNING || '09:00',
    afternoon: process.env.SCHEDULE_AFTERNOON || '14:30',
    skipWeekends: process.env.SKIP_WEEKENDS === 'true',
    nextRun,
  });
});

app.post('/api/schedule', (req, res) => {
  const { morning, afternoon } = req.body;
  if (morning && afternoon) {
    const nextRun = updateSchedule(morning, afternoon);
    res.json({ message: 'Schedule updated', nextRun });
  } else {
    res.status(400).json({ error: 'Provide morning and afternoon times' });
  }
});

// ── Preferences ──
app.get('/api/preferences', (req, res) => {
  res.json(getAllPrefs());
});

app.post('/api/preferences', (req, res) => {
  setPrefs(req.body);
  res.json({ message: 'Preferences updated', prefs: getAllPrefs() });
});

// ── Telegram Test ──
app.post('/api/test-telegram', async (req, res) => {
  const { token, chatId } = req.body;
  if (token) setPrefs({ telegramToken: token });
  if (chatId) setPrefs({ telegramChatId: chatId });
  
  await notify('🔔 *Test Notification*\nYour Telegram integration is working perfectly!');
  res.json({ message: 'Test message sent' });
});

// ── Upload Resume ──
app.post('/api/upload-resume', upload.single('resume'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  setPrefs({ resumePath: path.join(__dirname, 'resume.pdf') });
  res.json({ message: 'Resume uploaded successfully' });
});

// ── Test Login (Manual Session Setup) ──
app.post('/api/test-login', async (req, res) => {
  const { platform } = req.body;
  if (!platform) return res.status(400).json({ error: 'Platform needed' });

  // Start detached manual process, don't wait for completion here
  const { createStealthContext, saveSession } = await import('./utils/stealth.js');
  const sessionPath = path.join(__dirname, 'sessions', `${platform.toLowerCase()}_session.json`);

  // Fire and forget
  (async () => {
    logger.info(`Starting manual login session for ${platform}`);
    const browser = await chromium.launch({ 
      headless: false, 
      args: ['--disable-blink-features=AutomationControlled', '--disable-infobars']
    });
    const context = await createStealthContext(browser, { storagePath: sessionPath });
    const page = await context.newPage();
    
    const urls = {
      Naukri: 'https://www.naukri.com/nlogin/login',
      LinkedIn: 'https://www.linkedin.com/login',
      Indeed: 'https://secure.indeed.com/auth'
    };
    
    await page.goto(urls[platform] || 'https://google.com');

    // Keep browser alive for 3 minutes for user to login
    logger.info(`Waiting 3 minutes for user to manually login to ${platform}...`);
    await page.waitForTimeout(180000);

    await saveSession(context, sessionPath);
    await browser.close();
    logger.info(`Saved manual login session for ${platform}`);
  })().catch(err => logger.error('Test login error:', err));

  res.json({ message: `Opened visible browser for ${platform}. You have 3 minutes to log in.` });
});

// ── Settings ──
app.post('/api/settings', (req, res) => {
  setPrefs(req.body);
  res.json({ message: 'Settings updated' });
});

// ── Credentials (write only, never read back passwords) ──
app.post('/api/credentials', (req, res) => {
  const { platform, email, password } = req.body;
  const updates = {};
  if (email) updates[`${platform.toLowerCase()}Email`] = email;
  if (password) updates[`${platform.toLowerCase()}Password`] = password;
  
  setPrefs(updates);
  res.json({ message: `${platform} credentials updated` });
});

// Start server
app.listen(PORT, () => {
  logger.info(`JobPilot API server running on http://localhost:${PORT}`);

  // Start scheduler
  const schedule = startScheduler();
  const nextRun = getNextRunTime();
  logger.info(`Next scheduled run: ${nextRun.label}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Shutting down...');
  stopScheduler();
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Shutting down...');
  stopScheduler();
  process.exit(0);
});
