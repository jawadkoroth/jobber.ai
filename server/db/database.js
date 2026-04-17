// ═══════════════════════════════════════════════════════════════
// JobPilot — SQLite Database (Local Persistence)
// ═══════════════════════════════════════════════════════════════

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'data', 'jobpilot.db');

let db;

export function initDatabase() {
  try {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    // Create tables
    db.exec(`
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        company TEXT NOT NULL,
        platform TEXT NOT NULL,
        url TEXT,
        location TEXT,
        salary TEXT,
        experience TEXT,
        match_score INTEGER DEFAULT 0,
        status TEXT DEFAULT 'found',
        applied_at TEXT,
        screenshot_path TEXT,
        error_message TEXT,
        questions_answered TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        started_at TEXT NOT NULL,
        completed_at TEXT,
        trigger_type TEXT DEFAULT 'manual',
        platforms TEXT,
        jobs_found INTEGER DEFAULT 0,
        jobs_applied INTEGER DEFAULT 0,
        jobs_skipped INTEGER DEFAULT 0,
        jobs_failed INTEGER DEFAULT 0,
        duration_ms INTEGER DEFAULT 0,
        status TEXT DEFAULT 'running',
        error TEXT
      );

      CREATE TABLE IF NOT EXISTS daily_stats (
        date TEXT PRIMARY KEY,
        total_applied INTEGER DEFAULT 0,
        linkedin_applied INTEGER DEFAULT 0,
        naukri_applied INTEGER DEFAULT 0,
        indeed_applied INTEGER DEFAULT 0,
        company_applied INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS activity_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id INTEGER,
        timestamp TEXT DEFAULT (datetime('now')),
        platform TEXT,
        action TEXT NOT NULL,
        details TEXT,
        level TEXT DEFAULT 'info',
        FOREIGN KEY (run_id) REFERENCES runs(id)
      );

      CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
      CREATE INDEX IF NOT EXISTS idx_jobs_platform ON jobs(platform);
      CREATE INDEX IF NOT EXISTS idx_runs_status ON runs(status);
      CREATE INDEX IF NOT EXISTS idx_activity_run ON activity_log(run_id);
    `);

    logger.info('Database initialized', { path: DB_PATH });
    return db;
  } catch (err) {
    logger.error('Database initialization failed', { error: err.message });
    throw err;
  }
}

// ── Run Management ──
export function createRun(triggerType = 'manual', platforms = []) {
  const stmt = db.prepare(`
    INSERT INTO runs (started_at, trigger_type, platforms, status)
    VALUES (datetime('now'), ?, ?, 'running')
  `);
  const result = stmt.run(triggerType, JSON.stringify(platforms));
  return result.lastInsertRowid;
}

export function completeRun(runId, stats) {
  const stmt = db.prepare(`
    UPDATE runs SET
      completed_at = datetime('now'),
      jobs_found = ?, jobs_applied = ?, jobs_skipped = ?, jobs_failed = ?,
      duration_ms = ?, status = 'completed'
    WHERE id = ?
  `);
  stmt.run(stats.found, stats.applied, stats.skipped, stats.failed, stats.duration, runId);
}

export function failRun(runId, error) {
  const stmt = db.prepare(`
    UPDATE runs SET completed_at = datetime('now'), status = 'failed', error = ?
    WHERE id = ?
  `);
  stmt.run(error, runId);
}

export function getRecentRuns(limit = 20) {
  return db.prepare('SELECT * FROM runs ORDER BY id DESC LIMIT ?').all(limit);
}

export function getRun(runId) {
  return db.prepare('SELECT * FROM runs WHERE id = ?').get(runId);
}

// ── Job Management ──
export function upsertJob(job) {
  const stmt = db.prepare(`
    INSERT INTO jobs (id, title, company, platform, url, location, salary, experience, match_score, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'found')
    ON CONFLICT(id) DO UPDATE SET match_score = excluded.match_score
  `);
  stmt.run(job.id, job.title, job.company, job.platform, job.url, job.location, job.salary, job.experience, job.matchScore);
}

export function markJobApplied(jobId, screenshotPath = null, questionsAnswered = null) {
  const stmt = db.prepare(`
    UPDATE jobs SET status = 'applied', applied_at = datetime('now'),
    screenshot_path = ?, questions_answered = ?
    WHERE id = ?
  `);
  stmt.run(screenshotPath, questionsAnswered ? JSON.stringify(questionsAnswered) : null, jobId);
}

export function markJobFailed(jobId, errorMessage) {
  const stmt = db.prepare(`
    UPDATE jobs SET status = 'failed', error_message = ? WHERE id = ?
  `);
  stmt.run(errorMessage, jobId);
}

export function markJobSkipped(jobId, reason) {
  const stmt = db.prepare(`
    UPDATE jobs SET status = 'skipped', error_message = ? WHERE id = ?
  `);
  stmt.run(reason, jobId);
}

export function isJobProcessed(jobId) {
  const row = db.prepare('SELECT status FROM jobs WHERE id = ?').get(jobId);
  return row && (row.status === 'applied' || row.status === 'skipped');
}

export function getAppliedJobs(limit = 50) {
  return db.prepare("SELECT * FROM jobs WHERE status = 'applied' ORDER BY applied_at DESC LIMIT ?").all(limit);
}

export function getJobsByStatus(status, limit = 50) {
  return db.prepare('SELECT * FROM jobs WHERE status = ? ORDER BY created_at DESC LIMIT ?').all(status, limit);
}

// ── Daily Stats ──
export function getDailyStats(date = null) {
  const d = date || new Date().toISOString().slice(0, 10);
  let row = db.prepare('SELECT * FROM daily_stats WHERE date = ?').get(d);
  if (!row) {
    db.prepare('INSERT OR IGNORE INTO daily_stats (date) VALUES (?)').run(d);
    row = { date: d, total_applied: 0, linkedin_applied: 0, naukri_applied: 0, indeed_applied: 0, company_applied: 0 };
  }
  return row;
}

export function incrementDailyCount(platform) {
  const date = new Date().toISOString().slice(0, 10);
  db.prepare('INSERT OR IGNORE INTO daily_stats (date) VALUES (?)').run(date);

  const col = {
    LinkedIn: 'linkedin_applied',
    Naukri: 'naukri_applied',
    Indeed: 'indeed_applied',
    Company: 'company_applied',
  }[platform] || 'company_applied';

  db.prepare(`UPDATE daily_stats SET total_applied = total_applied + 1, ${col} = ${col} + 1 WHERE date = ?`).run(date);
}

export function canApplyToday(platform = null) {
  const stats = getDailyStats();
  const maxDaily = parseInt(process.env.MAX_APPLY_PER_DAY) || 40;

  if (stats.total_applied >= maxDaily) return false;

  if (platform) {
    const caps = {
      LinkedIn: { count: stats.linkedin_applied, cap: parseInt(process.env.LINKEDIN_DAILY_CAP) || 10 },
      Naukri: { count: stats.naukri_applied, cap: parseInt(process.env.NAUKRI_DAILY_CAP) || 20 },
      Indeed: { count: stats.indeed_applied, cap: parseInt(process.env.INDEED_DAILY_CAP) || 15 },
    };
    const platformCap = caps[platform];
    if (platformCap && platformCap.count >= platformCap.cap) return false;
  }

  return true;
}

// ── Activity Log ──
export function logActivity(runId, platform, action, details = '', level = 'info') {
  const stmt = db.prepare(`
    INSERT INTO activity_log (run_id, platform, action, details, level)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run(runId, platform, action, details, level);
}

export function getActivityLog(runId = null, limit = 100) {
  if (runId) {
    return db.prepare('SELECT * FROM activity_log WHERE run_id = ? ORDER BY id DESC LIMIT ?').all(runId, limit);
  }
  return db.prepare('SELECT * FROM activity_log ORDER BY id DESC LIMIT ?').all(limit);
}

// ── Aggregate Stats ──
export function getOverallStats() {
  const totalApplied = db.prepare("SELECT COUNT(*) as count FROM jobs WHERE status = 'applied'").get().count;
  const totalFailed = db.prepare("SELECT COUNT(*) as count FROM jobs WHERE status = 'failed'").get().count;
  const totalSkipped = db.prepare("SELECT COUNT(*) as count FROM jobs WHERE status = 'skipped'").get().count;
  const totalRuns = db.prepare('SELECT COUNT(*) as count FROM runs').get().count;
  const todayStats = getDailyStats();

  return { totalApplied, totalFailed, totalSkipped, totalRuns, todayStats };
}

export function closeDatabase() {
  if (db) db.close();
}

export default {
  initDatabase, closeDatabase,
  createRun, completeRun, failRun, getRecentRuns, getRun,
  upsertJob, markJobApplied, markJobFailed, markJobSkipped, isJobProcessed,
  getAppliedJobs, getJobsByStatus,
  getDailyStats, incrementDailyCount, canApplyToday,
  logActivity, getActivityLog, getOverallStats,
};
