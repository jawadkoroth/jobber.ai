// ═══════════════════════════════════════════════════════════════
// JobPilot — Scheduled Job Automation (node-cron)
// Runs at 9:00 AM and 2:30 PM IST daily
// ═══════════════════════════════════════════════════════════════

import cron from 'node-cron';
import logger from './utils/logger.js';
import { runAutomation } from './engine/AutoApplyEngine.js';

let morningJob = null;
let afternoonJob = null;

/**
 * Start the scheduler with configured times
 */
export function startScheduler() {
  const morningTime = process.env.SCHEDULE_MORNING || '09:00';
  const afternoonTime = process.env.SCHEDULE_AFTERNOON || '14:30';
  const skipWeekends = process.env.SKIP_WEEKENDS === 'true';

  const [mHour, mMin] = morningTime.split(':').map(Number);
  const [aHour, aMin] = afternoonTime.split(':').map(Number);

  // Day-of-week filter: 1-5 = Mon-Fri, * = all days
  const dayFilter = skipWeekends ? '1-5' : '*';

  // Morning schedule
  const morningCron = `${mMin} ${mHour} * * ${dayFilter}`;
  morningJob = cron.schedule(morningCron, async () => {
    logger.info(`═══ Scheduled Morning Run (${morningTime} IST) ═══`);
    try {
      await runAutomation('scheduled_morning');
    } catch (err) {
      logger.error('Morning scheduled run failed', { error: err.message });
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Kolkata',
  });

  // Afternoon schedule
  const afternoonCron = `${aMin} ${aHour} * * ${dayFilter}`;
  afternoonJob = cron.schedule(afternoonCron, async () => {
    logger.info(`═══ Scheduled Afternoon Run (${afternoonTime} IST) ═══`);
    try {
      await runAutomation('scheduled_afternoon');
    } catch (err) {
      logger.error('Afternoon scheduled run failed', { error: err.message });
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Kolkata',
  });

  logger.info(`Scheduler started — Morning: ${morningTime} IST, Afternoon: ${afternoonTime} IST`);
  if (skipWeekends) logger.info('Weekends are skipped');

  return { morningCron, afternoonCron };
}

/**
 * Stop the scheduler
 */
export function stopScheduler() {
  if (morningJob) { morningJob.stop(); morningJob = null; }
  if (afternoonJob) { afternoonJob.stop(); afternoonJob = null; }
  logger.info('Scheduler stopped');
}

/**
 * Get next scheduled run time
 */
export function getNextRunTime() {
  const now = new Date();
  const istOffset = 5.5 * 60; // IST is UTC+5:30
  const istNow = new Date(now.getTime() + (istOffset - now.getTimezoneOffset()) * 60000);

  const morningTime = process.env.SCHEDULE_MORNING || '09:00';
  const afternoonTime = process.env.SCHEDULE_AFTERNOON || '14:30';
  const [mH, mM] = morningTime.split(':').map(Number);
  const [aH, aM] = afternoonTime.split(':').map(Number);

  const istHour = istNow.getHours();
  const istMin = istNow.getMinutes();
  const currentMinutes = istHour * 60 + istMin;
  const morningMinutes = mH * 60 + mM;
  const afternoonMinutes = aH * 60 + aM;

  let nextLabel, nextTime;

  if (currentMinutes < morningMinutes) {
    nextLabel = `Today ${morningTime} IST`;
    nextTime = new Date(istNow);
    nextTime.setHours(mH, mM, 0, 0);
  } else if (currentMinutes < afternoonMinutes) {
    nextLabel = `Today ${afternoonTime} IST`;
    nextTime = new Date(istNow);
    nextTime.setHours(aH, aM, 0, 0);
  } else {
    nextLabel = `Tomorrow ${morningTime} IST`;
    nextTime = new Date(istNow);
    nextTime.setDate(nextTime.getDate() + 1);
    nextTime.setHours(mH, mM, 0, 0);
  }

  return { label: nextLabel, time: nextTime.toISOString() };
}

/**
 * Update schedule times
 */
export function updateSchedule(morningTime, afternoonTime) {
  stopScheduler();
  process.env.SCHEDULE_MORNING = morningTime;
  process.env.SCHEDULE_AFTERNOON = afternoonTime;
  startScheduler();
  return getNextRunTime();
}

export default { startScheduler, stopScheduler, getNextRunTime, updateSchedule };
