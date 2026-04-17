// ═══════════════════════════════════════════════════════════════
// JobPilot — Auto-Apply Engine (Main Orchestrator)
// ═══════════════════════════════════════════════════════════════

import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';
import { createStealthContext, saveSession } from '../utils/stealth.js';
import { applicationDelay, warmupSession } from '../utils/humanBehavior.js';
import {
  createRun, completeRun, failRun, logActivity,
  incrementDailyCount, canApplyToday, isJobProcessed, upsertJob,
  markJobApplied, markJobFailed, markJobSkipped,
} from '../db/database.js';
import { getPref, getCredential, getJsonPref } from '../db/preferences.js';
import { notify } from '../utils/telegram.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SESSIONS_DIR = path.join(__dirname, '..', 'sessions');
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'screenshots');

// Automation state
let currentRun = null;
let isRunning = false;
let shouldStop = false;
let browser = null;

/**
 * Get current automation status
 */
export function getStatus() {
  return {
    isRunning,
    currentRun,
    shouldStop,
  };
}

/**
 * Stop the currently running automation
 */
export function requestStop() {
  if (isRunning) {
    shouldStop = true;
    logger.info('Stop requested — will halt after current application');
    return true;
  }
  return false;
}

/**
 * Run the full auto-apply pipeline
 */
export async function runAutomation(triggerType = 'manual') {
  if (isRunning) {
    logger.warn('Automation already running, skipping');
    return { error: 'Already running' };
  }

  isRunning = true;
  shouldStop = false;

  const enabledPlatforms = getEnabledPlatforms();
  const runId = createRun(triggerType, enabledPlatforms);
  currentRun = { id: runId, startedAt: new Date(), triggerType };

  const stats = { found: 0, applied: 0, skipped: 0, failed: 0 };
  const startTime = Date.now();

  logger.info('═══ Auto-Apply Run Started ═══', { runId, triggerType, platforms: enabledPlatforms });
  logActivity(runId, 'system', 'run_started', `Triggered: ${triggerType}, Platforms: ${enabledPlatforms.join(', ')}`);
  notify(`🚀 *Auto-Apply Run Started*\n_Trigger: ${triggerType}_\n_Platforms: ${enabledPlatforms.join(', ') || 'None'}_`);

  try {
    // Launch browser
    browser = await chromium.launch({
      headless: process.env.HEADLESS === 'true',
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-features=IsolateOrigins,site-per-process',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1366,768',
      ],
    });

    logger.info('Browser launched');
    logActivity(runId, 'system', 'browser_launched');

    // Run each platform bot
    for (const platform of enabledPlatforms) {
      if (shouldStop) {
        logger.info('Stop signal received, halting');
        logActivity(runId, 'system', 'stopped_by_user');
        break;
      }

      if (!canApplyToday(platform)) {
        logger.info(`Daily cap reached for ${platform}, skipping`);
        logActivity(runId, platform, 'daily_cap_reached');
        continue;
      }

      try {
        const platformStats = await runPlatformBot(platform, runId);
        stats.found += platformStats.found;
        stats.applied += platformStats.applied;
        stats.skipped += platformStats.skipped;
        stats.failed += platformStats.failed;
      } catch (err) {
        logger.error(`${platform} bot failed`, { error: err.message });
        logActivity(runId, platform, 'platform_error', err.message, 'error');
        stats.failed++;
      }
    }

    stats.duration = Date.now() - startTime;
    completeRun(runId, stats);
    logActivity(runId, 'system', 'run_completed',
      `Found: ${stats.found}, Applied: ${stats.applied}, Skipped: ${stats.skipped}, Failed: ${stats.failed}, Duration: ${Math.round(stats.duration / 1000)}s`
    );

    logger.info('═══ Auto-Apply Run Completed ═══', stats);
    notify(`✅ *Auto-Apply Run Completed*\nFound: ${stats.found}\nApplied: ${stats.applied}\nSkipped: ${stats.skipped}\nFailed: ${stats.failed}\nDuration: ${Math.round(stats.duration / 1000)}s`);

  } catch (err) {
    logger.error('Automation run failed', { error: err.message, stack: err.stack });
    failRun(runId, err.message);
    logActivity(runId, 'system', 'run_failed', err.message, 'error');
    notify(`❌ *Auto-Apply Run Failed*\nError: ${err.message}`);
  } finally {
    // Cleanup
    if (browser) {
      try { await browser.close(); } catch {}
      browser = null;
    }
    isRunning = false;
    currentRun = null;
    shouldStop = false;
  }

  return stats;
}

/**
 * Run a specific platform bot
 */
async function runPlatformBot(platform, runId) {
  const stats = { found: 0, applied: 0, skipped: 0, failed: 0 };

  logger.info(`──── Starting ${platform} Bot ────`);
  logActivity(runId, platform, 'bot_started');

  // Create a stealth context with saved session
  const sessionPath = path.join(SESSIONS_DIR, `${platform.toLowerCase()}_session.json`);
  const context = await createStealthContext(browser, { storagePath: sessionPath });
  const page = await context.newPage();

  try {
    // Load the appropriate bot
    let bot;
    switch (platform) {
      case 'Naukri':
        bot = (await import('../platforms/NaukriBot.js')).default;
        break;
      case 'LinkedIn':
        bot = (await import('../platforms/LinkedInBot.js')).default;
        break;
      case 'Indeed':
        bot = (await import('../platforms/IndeedBot.js')).default;
        break;
      case 'Company':
        bot = (await import('../platforms/CompanySiteBot.js')).default;
        break;
      default:
        logger.warn(`Unknown platform: ${platform}`);
        return stats;
    }

    // Run the bot
    const result = await bot.run(page, context, {
      runId,
      resumeData: getResumeData(),
      minMatchScore: parseInt(process.env.MIN_MATCH_SCORE) || 70,
      maxPerRun: parseInt(process.env.MAX_APPLY_PER_RUN) || 15,
      shouldStop: () => shouldStop,
    });

    Object.assign(stats, result);

    // Save session for next time
    await saveSession(context, sessionPath);

  } catch (err) {
    logger.error(`${platform} bot error`, { error: err.message });
    stats.failed++;
  } finally {
    await context.close();
  }

  logActivity(runId, platform, 'bot_completed',
    `Applied: ${stats.applied}, Skipped: ${stats.skipped}, Failed: ${stats.failed}`
  );

  return stats;
}

/**
 * Get enabled platforms based on credentials
 */
function getEnabledPlatforms() {
  const platforms = [];
  if (getCredential('Naukri', 'email')) platforms.push('Naukri');
  if (getCredential('Indeed', 'email')) platforms.push('Indeed');
  if (getCredential('LinkedIn', 'email')) platforms.push('LinkedIn');
  // Company sites don't need credentials initially (or rely on default)
  platforms.push('Company');
  return platforms;
}

/**
 * Get resume data for form filling
 */
function getResumeData() {
  // Import from DB preferences
  return {
    name: getPref('resumeName') || 'Jawad Koroth',
    email: getCredential('Naukri', 'email') || '',
    phone: '+91 9876543210',
    title: 'DevOps Engineer',
    totalExperience: parseInt(getPref('experience')) || 5,
    location: getJsonPref('locations')?.[0] || 'India',
    summary: 'Experienced DevOps Engineer with 4+ years of expertise in cloud infrastructure, CI/CD automation, and container orchestration.',
    skills: [
      'Docker', 'Kubernetes', 'AWS', 'Terraform', 'Ansible',
      'Jenkins', 'GitLab CI', 'GitHub Actions', 'Linux', 'Python',
      'Bash', 'Prometheus', 'Grafana', 'ELK Stack', 'Nginx',
      'Redis', 'PostgreSQL', 'Git', 'CI/CD', 'Helm',
      'ArgoCD', 'Vault', 'CloudFormation', 'IaC',
    ],
    experience: [
      { company: 'TechCorp Solutions', role: 'DevOps Engineer', duration: 'Jan 2023 - Present', years: 2 },
      { company: 'CloudBase Inc.', role: 'Junior DevOps Engineer', duration: 'Jun 2021 - Dec 2022', years: 1.5 },
    ],
    certifications: [
      { name: 'AWS Solutions Architect Associate' },
      { name: 'Certified Kubernetes Administrator (CKA)' },
      { name: 'HashiCorp Certified: Terraform Associate' },
    ],
    preferences: {
      targetRoles: getJsonPref('targetRoles'),
      locations: getJsonPref('locations'),
      minSalary: 15,
      workType: getJsonPref('workType'),
      noticePeriod: '30 days',
    },
  };
}

export default { runAutomation, getStatus, requestStop };
