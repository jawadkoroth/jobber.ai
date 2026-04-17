// ═══════════════════════════════════════════════════════════════
// JobPilot — Naukri.com Bot (Safest Indian Platform)
// ═══════════════════════════════════════════════════════════════

import logger from '../utils/logger.js';
import { humanType, humanClick, randomDelay, warmupSession, safeWaitForLoad } from '../utils/humanBehavior.js';
import { detectFormFields, fillFormFields, detectCaptcha, takeScreenshot, buildResumeDataMap } from '../engine/FormDetector.js';
import { processPageQuestions } from '../engine/QuestionAnswerer.js';
import { logActivity, incrementDailyCount, canApplyToday, isJobProcessed, upsertJob, markJobApplied, markJobFailed, markJobSkipped } from '../db/database.js';
import { applicationDelay } from '../utils/humanBehavior.js';
import { getPref, getJsonPref, getCredential } from '../db/preferences.js';
import { notify } from '../utils/telegram.js';

const NAUKRI_URL = 'https://www.naukri.com';
const SEARCH_ROLES = ['devops-engineer', 'cloud-engineer', 'sre-engineer', 'platform-engineer', 'devops-lead'];
const SEARCH_LOCATIONS = ['india', 'bangalore', 'remote'];

async function login(page) {
  logger.info('Attempting Naukri login', { platform: 'Naukri' });

  // First check if session cookies work by going to homepage
  await page.goto(NAUKRI_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await safeWaitForLoad(page, 8000);
  await randomDelay(2000, 3000);

  // Check if already logged in
  const loggedInSels = [
    '.nI-gNb-sb__loggedIn', '.view-profile-wrapper',
    'a[href*="/mnjuser/profile"]', '[class*="nI-gNb-drawer"]',
  ];
  for (const sel of loggedInSels) {
    if (await page.locator(sel).count() > 0) {
      logger.info('Already logged in to Naukri via session cookies', { platform: 'Naukri' });
      return true;
    }
  }

  // Go to login page
  try {
    await page.goto(`${NAUKRI_URL}/nlogin/login`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await safeWaitForLoad(page, 8000);
    await randomDelay(2000, 4000);

    // Try filling email
    const emailSels = ['input[placeholder*="Email" i]', 'input[type="text"]', '#usernameField'];
    let emailFilled = false;
    for (const sel of emailSels) {
      try {
        const el = page.locator(sel).first();
        if (await el.count() > 0 && await el.isVisible()) {
          await humanType(page, el, getCredential('Naukri', 'email'));
          emailFilled = true;
          logger.info('Email filled', { platform: 'Naukri' });
          break;
        }
      } catch {}
    }

    if (!emailFilled) {
      logger.warn('Could not find email field. Please login manually in the browser (120 sec)', { platform: 'Naukri' });
      await page.waitForURL(u => !u.toString().includes('login'), { timeout: 120000 }).catch(() => {});
      return !page.url().includes('login');
    }

    await randomDelay(500, 1200);

    // Fill password
    try {
      const pwdEl = page.locator('input[type="password"]').first();
      if (await pwdEl.count() > 0) {
        await humanType(page, pwdEl, getCredential('Naukri', 'password'));
        logger.info('Password filled', { platform: 'Naukri' });
      }
    } catch {}

    await randomDelay(500, 1000);

    // Click login button
    const btnSels = ['button[type="submit"]', '.loginButton', 'button:has-text("Login")'];
    for (const sel of btnSels) {
      try {
        const el = page.locator(sel).first();
        if (await el.count() > 0 && await el.isVisible()) {
          await humanClick(page, el);
          break;
        }
      } catch {}
    }

    await safeWaitForLoad(page, 15000);
    await randomDelay(3000, 5000);

    // Check for OTP / CAPTCHA — give user 120 seconds to solve manually
    const hasOTP = await page.locator('input[placeholder*="OTP" i], [class*="otp"]').count() > 0;
    const hasCaptcha2 = await detectCaptcha(page);

    if (hasOTP || hasCaptcha2) {
      logger.warn('Security check detected! Please solve OTP/CAPTCHA in the browser (120 sec)', { platform: 'Naukri' });
      notify(`⚠️ *Naukri Login Requires manual solve*\nAn OTP or CAPTCHA was detected. Please log in manually.`);
      try {
        await page.waitForURL(u => !u.toString().includes('login') && !u.toString().includes('verify'), { timeout: 120000 });
      } catch {}
    }

    // Final check
    await randomDelay(1500, 2500);
    for (const sel of loggedInSels) {
      if (await page.locator(sel).count() > 0) {
        logger.info('Naukri login successful', { platform: 'Naukri' });
        return true;
      }
    }

    const currentUrl = page.url();
    if (currentUrl.includes('homepage') || (!currentUrl.includes('login') && currentUrl.includes('naukri.com'))) {
      logger.info('Naukri login successful (URL check)', { platform: 'Naukri' });
      return true;
    }

    logger.warn('Naukri login may have failed', { platform: 'Naukri', url: currentUrl });
    return false;
  } catch (err) {
    logger.error('Naukri login error', { platform: 'Naukri', error: err.message });
    return false;
  }
}

async function searchJobs(page, role, location) {
  const searchUrl = `${NAUKRI_URL}/${role}-jobs-in-${location}?experience=3&jobAge=3`;
  logger.info(`Searching: ${searchUrl}`, { platform: 'Naukri' });

  await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await safeWaitForLoad(page, 10000);
  await randomDelay(2000, 3000);

  // Extract job listings
  const jobs = await page.evaluate(() => {
    const cards = document.querySelectorAll('.srp-jobtuple-wrapper, article.jobTuple, [class*="jobTupleHeader"], .cust-job-tuple');
    const results = [];

    cards.forEach((card, idx) => {
      try {
        const titleEl = card.querySelector('.title, a.title, [class*="jobTitle"]');
        const companyEl = card.querySelector('.comp-name, .subTitle, [class*="companyName"], a.comp-name');
        const locationEl = card.querySelector('.loc, .locWdth, [class*="location"], .ni-job-tuple-icon-srp-location + span');
        const expEl = card.querySelector('.exp, .expwdth, [class*="experience"]');
        const salaryEl = card.querySelector('.sal, .ni-job-tuple-icon-srp-rupee + span, [class*="salary"]');
        const linkEl = card.querySelector('a.title, a[class*="title"]');
        const dayEl = card.querySelector('.job-post-day, [class*="jobPostDay"]');

        if (!titleEl || !companyEl) return;

        results.push({
          title: titleEl.textContent.trim(),
          company: companyEl.textContent.trim(),
          location: locationEl?.textContent?.trim() || 'India',
          experience: expEl?.textContent?.trim() || '',
          salary: salaryEl?.textContent?.trim() || '',
          url: linkEl?.href || '',
          daysAgo: dayEl?.textContent?.trim() || '',
          id: `naukri_${linkEl?.href?.match(/jd\/(\d+)/)?.[1] || idx}`,
        });
      } catch {}
    });

    return results;
  });

  logger.info(`Found ${jobs.length} jobs for ${role} in ${location}`, { platform: 'Naukri' });
  return jobs;
}

async function applyToJob(page, job, resumeData, runId) {
  try {
    logger.info(`Applying: ${job.title} at ${job.company}`, { platform: 'Naukri' });
    logActivity(runId, 'Naukri', 'applying', `${job.title} at ${job.company}`);

    // Navigate to job page
    if (job.url) {
      await page.goto(job.url, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await safeWaitForLoad(page, 8000);
      await randomDelay(1500, 3000);
    }

    // Check for CAPTCHA
    if (await detectCaptcha(page)) {
      markJobSkipped(job.id, 'CAPTCHA detected');
      logActivity(runId, 'Naukri', 'captcha_detected', job.title, 'warn');
      return false;
    }

    // Find and click the Apply button
    const applyButton = page.locator(
      'button:has-text("Apply"), button:has-text("Apply Now"), .apply-button, #apply-button, [class*="apply-btn"], a:has-text("Apply on company")'
    ).first();

    const applyExists = await applyButton.count() > 0;
    if (!applyExists) {
      // Maybe already applied
      const alreadyApplied = await page.locator(':has-text("Already Applied"), :has-text("You have already applied")').count() > 0;
      if (alreadyApplied) {
        markJobSkipped(job.id, 'Already applied');
        return false;
      }
      markJobSkipped(job.id, 'No apply button found');
      return false;
    }

    await humanClick(page, applyButton);
    await randomDelay(2000, 4000);

    // Check if it opened a dialog/form or redirected
    const hasForm = await page.locator('form, .chatbot-body, .apply-form, [class*="application-form"]').count() > 0;

    if (hasForm) {
      // Fill any form fields
      const dataMap = buildResumeDataMap(resumeData);
      const fields = await detectFormFields(page);
      if (fields.length > 0) {
        await fillFormFields(page, fields, dataMap);
      }

      // Answer questions
      const answers = await processPageQuestions(page, job, resumeData);

      // Upload resume if needed
      const fileInput = page.locator('input[type="file"]').first();
      if (await fileInput.count() > 0 && process.env.RESUME_PATH) {
        try {
          await fileInput.setInputFiles(process.env.RESUME_PATH);
          logger.info('Resume uploaded', { platform: 'Naukri' });
        } catch {}
      }

      await randomDelay(1000, 2000);

      // Click submit
      const submitBtn = page.locator(
        'button[type="submit"], button:has-text("Submit"), button:has-text("Apply"), .submit-btn'
      ).first();
      if (await submitBtn.count() > 0) {
        await humanClick(page, submitBtn);
        await randomDelay(2000, 3000);
      }
    }

    // Take screenshot as proof
    const screenshot = await takeScreenshot(page, `naukri_${job.id}_${Date.now()}.png`);

    // Check for success indicators
    const success = await page.locator(':has-text("Successfully"), :has-text("Application submitted"), :has-text("applied successfully")').count() > 0
      || !hasForm; // If no form, clicking Apply was the action

    if (success) {
      markJobApplied(job.id, screenshot);
      incrementDailyCount('Naukri');
      logActivity(runId, 'Naukri', 'applied_success', `${job.title} at ${job.company}`);
      logger.info(`✓ Applied: ${job.title} at ${job.company}`, { platform: 'Naukri' });
      return true;
    } else {
      markJobFailed(job.id, 'Could not verify submission');
      logActivity(runId, 'Naukri', 'applied_uncertain', `${job.title} — could not verify`, 'warn');
      return false;
    }
  } catch (err) {
    logger.error(`Failed to apply: ${job.title}`, { platform: 'Naukri', error: err.message });
    markJobFailed(job.id, err.message);
    logActivity(runId, 'Naukri', 'apply_error', `${job.title}: ${err.message}`, 'error');
    return false;
  }
}

async function run(page, context, options) {
  const { runId, resumeData, maxPerRun, shouldStop } = options;
  const stats = { found: 0, applied: 0, skipped: 0, failed: 0 };

  // Login
  const loggedIn = await login(page);
  if (!loggedIn) {
    logActivity(runId, 'Naukri', 'login_failed', '', 'error');
    stats.failed++;
    return stats;
  }

  // Warm up session
  await warmupSession(page, 8000);

  // Search across roles and locations
  let allJobs = [];
  const searchRoles = getJsonPref('targetRoles');
  const searchLocations = getJsonPref('locations');
  // Use fallbacks if empty
  const rolesToSearch = searchRoles.length > 0 ? searchRoles : SEARCH_ROLES;
  const locsToSearch = searchLocations.length > 0 ? searchLocations : SEARCH_LOCATIONS;

  for (const role of rolesToSearch.slice(0, 3)) {
    const roleStr = role.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    for (const location of locsToSearch.slice(0, 2)) {
      if (shouldStop()) break;
      const jobs = await searchJobs(page, roleStr, location.toLowerCase());
      allJobs.push(...jobs);
      await randomDelay(2000, 4000);
    }
    if (shouldStop()) break;
  }

  // Deduplicate by ID
  const seen = new Set();
  allJobs = allJobs.filter(j => {
    if (seen.has(j.id)) return false;
    seen.add(j.id);
    return true;
  });

  stats.found = allJobs.length;
  logger.info(`Total unique jobs found: ${allJobs.length}`, { platform: 'Naukri' });

  // Apply to each job
  let appliedCount = 0;
  for (const job of allJobs) {
    if (shouldStop()) break;
    if (appliedCount >= maxPerRun) break;
    if (!canApplyToday('Naukri')) break;

    // Skip already processed
    if (isJobProcessed(job.id)) {
      stats.skipped++;
      continue;
    }

    // Save job to database
    upsertJob({ ...job, platform: 'Naukri', matchScore: 75 }); // Default match score

    // Apply
    const success = await applyToJob(page, job, resumeData, runId);
    if (success) {
      stats.applied++;
      appliedCount++;
    } else {
      stats.failed++;
    }

    // Delay between applications
    await applicationDelay();
  }

  return stats;
}

export default { run };
