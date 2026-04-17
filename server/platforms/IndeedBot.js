// ═══════════════════════════════════════════════════════════════
// JobPilot — Indeed Bot
// ═══════════════════════════════════════════════════════════════

import logger from '../utils/logger.js';
import { humanType, humanClick, randomDelay, warmupSession, safeWaitForLoad, humanScroll } from '../utils/humanBehavior.js';
import { detectFormFields, fillFormFields, detectCaptcha, takeScreenshot, buildResumeDataMap } from '../engine/FormDetector.js';
import { processPageQuestions } from '../engine/QuestionAnswerer.js';
import { logActivity, incrementDailyCount, canApplyToday, isJobProcessed, upsertJob, markJobApplied, markJobFailed, markJobSkipped } from '../db/database.js';
import { applicationDelay } from '../utils/humanBehavior.js';
import { getPref, getJsonPref, getCredential } from '../db/preferences.js';
import { notify } from '../utils/telegram.js';

const INDEED_URL = 'https://in.indeed.com';

async function login(page) {
  logger.info('Navigating to Indeed', { platform: 'Indeed' });
  await page.goto(INDEED_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await safeWaitForLoad(page, 8000);
  await randomDelay(1500, 3000);

  // Check if already logged in (Indeed uses session cookies)
  const isLoggedIn = await page.locator('[data-gnav-element-name="AccountMenu"], #userOptionsLabel, .gnav-LoggedInAccountLink').count() > 0;
  if (isLoggedIn) {
    logger.info('Already logged in to Indeed', { platform: 'Indeed' });
    return true;
  }

  try {
    // Navigate to login
    await page.goto(`${INDEED_URL}/account/login`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await randomDelay(1500, 3000);

    // Enter email
    await humanType(page, 'input[type="email"], input[name="__email"], #ifl-InputFormField-3', getCredential('Indeed', 'email'));
    await randomDelay(500, 1000);

    // Click continue/submit
    const continueBtn = page.locator('button[type="submit"], button:has-text("Continue"), button:has-text("Sign in")').first();
    await humanClick(page, continueBtn);
    await randomDelay(2000, 4000);

    // Handle password step
    const passwordInput = page.locator('input[type="password"], input[name="__password"]').first();
    if (await passwordInput.count() > 0) {
      await humanType(page, passwordInput, getCredential('Indeed', 'password'));
      await randomDelay(500, 1000);
      await humanClick(page, page.locator('button[type="submit"]').first());
      await safeWaitForLoad(page, 10000);
      await randomDelay(2000, 4000);
    }

    // Handle CAPTCHA/verification
    if (await detectCaptcha(page)) {
      logger.warn('CAPTCHA on Indeed — waiting 60 seconds', { platform: 'Indeed' });
      notify(`⚠️ *Indeed Login Requires manual solve*\nA CAPTCHA was detected.\nPlease log in manually.`);
      await randomDelay(60000, 65000);
    }

    logger.info('Indeed login attempt completed', { platform: 'Indeed' });
    return true;
  } catch (err) {
    logger.error('Indeed login error', { platform: 'Indeed', error: err.message });
    return false;
  }
}

async function searchJobs(page) {
  const searchRoles = getJsonPref('targetRoles');
  const searchLocations = getJsonPref('locations');
  const roles = searchRoles.length > 0 ? searchRoles : ['DevOps Engineer', 'Cloud Engineer'];
  const locations = searchLocations.length > 0 ? searchLocations : ['India', 'Remote'];

  const searchQueries = roles.slice(0, 2).map((r, i) => ({ q: r, l: locations[i % locations.length] }));

  const allJobs = [];

  for (const { q, l } of searchQueries) {
    const url = `${INDEED_URL}/jobs?q=${encodeURIComponent(q)}&l=${encodeURIComponent(l)}&fromage=3&sort=date`;
    logger.info(`Searching: ${q} in ${l}`, { platform: 'Indeed' });

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await safeWaitForLoad(page, 8000);
    await randomDelay(2000, 3000);

    // Scroll to load
    for (let i = 0; i < 3; i++) {
      await humanScroll(page, { distance: 400 });
      await randomDelay(800, 1500);
    }

    const jobs = await page.evaluate(() => {
      const cards = document.querySelectorAll('.job_seen_beacon, .result, .jobsearch-ResultsList > li, [data-jk]');
      const results = [];

      cards.forEach((card, idx) => {
        try {
          const titleEl = card.querySelector('.jobTitle a, h2.jobTitle span, .jcs-JobTitle span');
          const companyEl = card.querySelector('.companyName, [data-testid="company-name"], .company');
          const locationEl = card.querySelector('.companyLocation, [data-testid="text-location"]');
          const linkEl = card.querySelector('a[href*="/viewjob"], a.jcs-JobTitle, h2.jobTitle a');
          const jk = card.getAttribute('data-jk');

          if (!titleEl) return;

          results.push({
            title: titleEl.textContent.trim(),
            company: companyEl?.textContent?.trim() || '',
            location: locationEl?.textContent?.trim() || '',
            url: linkEl?.href || (jk ? `https://in.indeed.com/viewjob?jk=${jk}` : ''),
            id: `indeed_${jk || idx}`,
          });
        } catch {}
      });

      return results;
    });

    allJobs.push(...jobs);
    await randomDelay(3000, 5000);
  }

  return allJobs;
}

async function applyToJob(page, job, resumeData, runId) {
  try {
    logger.info(`Applying: ${job.title} at ${job.company}`, { platform: 'Indeed' });
    logActivity(runId, 'Indeed', 'applying', `${job.title} at ${job.company}`);

    await page.goto(job.url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await safeWaitForLoad(page, 8000);
    await randomDelay(2000, 3000);

    if (await detectCaptcha(page)) {
      markJobSkipped(job.id, 'CAPTCHA');
      return false;
    }

    // Find apply button
    const applyBtn = page.locator(
      'button:has-text("Apply now"), button:has-text("Apply on company site"), #indeedApplyButton, .jobsearch-IndeedApplyButton, button[id*="apply"]'
    ).first();

    if (await applyBtn.count() === 0) {
      markJobSkipped(job.id, 'No apply button');
      return false;
    }

    // Check if it's "Apply on company site" (external)
    const btnText = await applyBtn.textContent();
    if (btnText?.toLowerCase().includes('company site')) {
      // Opens external site — handle with generic form filler
      await humanClick(page, applyBtn);
      await randomDelay(3000, 5000);

      // Wait for new page/tab
      const pages = page.context().pages();
      const newPage = pages[pages.length - 1];
      if (newPage !== page) {
        // Fill the external form
        const dataMap = buildResumeDataMap(resumeData);
        const fields = await detectFormFields(newPage);
        if (fields.length > 0) {
          await fillFormFields(newPage, fields, dataMap);
          await processPageQuestions(newPage, job, resumeData);
        }
      }
    } else {
      // Indeed Apply flow
      await humanClick(page, applyBtn);
      await randomDelay(2000, 4000);

      // Handle Indeed apply steps
      let stepCount = 0;
      while (stepCount < 6) {
        stepCount++;
        await randomDelay(1000, 2000);

        // Fill visible form fields
        const dataMap = buildResumeDataMap(resumeData);
        const fields = await detectFormFields(page);
        if (fields.length > 0) {
          await fillFormFields(page, fields, dataMap);
        }

        // Answer questions
        await processPageQuestions(page, job, resumeData);

        // Upload resume
        const fileInput = page.locator('input[type="file"]').first();
        if (await fileInput.count() > 0 && getPref('resumePath')) {
          try { await fileInput.setInputFiles(getPref('resumePath')); } catch {}
        }

        // Check for submit
        const submitBtn = page.locator('button:has-text("Submit"), button:has-text("Submit your application")').first();
        if (await submitBtn.count() > 0) {
          await humanClick(page, submitBtn);
          await randomDelay(2000, 4000);
          break;
        }

        // Next step
        const nextBtn = page.locator('button:has-text("Continue"), button:has-text("Next")').first();
        if (await nextBtn.count() > 0) {
          await humanClick(page, nextBtn);
          await randomDelay(1500, 3000);
        } else {
          break;
        }
      }
    }

    const screenshot = await takeScreenshot(page, `indeed_${job.id}_${Date.now()}.png`);
    markJobApplied(job.id, screenshot);
    incrementDailyCount('Indeed');
    logActivity(runId, 'Indeed', 'applied_success', `${job.title} at ${job.company}`);
    logger.info(`✓ Applied: ${job.title} at ${job.company}`, { platform: 'Indeed' });
    return true;
  } catch (err) {
    logger.error(`Indeed apply failed: ${job.title}`, { platform: 'Indeed', error: err.message });
    markJobFailed(job.id, err.message);
    logActivity(runId, 'Indeed', 'apply_error', `${job.title}: ${err.message}`, 'error');
    return false;
  }
}

async function run(page, context, options) {
  const { runId, resumeData, maxPerRun, shouldStop } = options;
  const stats = { found: 0, applied: 0, skipped: 0, failed: 0 };

  const loggedIn = await login(page);
  if (!loggedIn) {
    logActivity(runId, 'Indeed', 'login_failed', '', 'error');
    stats.failed++;
    return stats;
  }

  await warmupSession(page, 8000);

  const jobs = await searchJobs(page);
  const seen = new Set();
  const uniqueJobs = jobs.filter(j => { if (seen.has(j.id)) return false; seen.add(j.id); return true; });
  stats.found = uniqueJobs.length;

  let appliedCount = 0;
  for (const job of uniqueJobs) {
    if (shouldStop()) break;
    if (appliedCount >= maxPerRun) break;
    if (!canApplyToday('Indeed')) break;
    if (isJobProcessed(job.id)) { stats.skipped++; continue; }

    upsertJob({ ...job, platform: 'Indeed', matchScore: 75 });
    const success = await applyToJob(page, job, resumeData, runId);
    if (success) { stats.applied++; appliedCount++; }
    else stats.failed++;

    await applicationDelay();
  }

  return stats;
}

export default { run };
