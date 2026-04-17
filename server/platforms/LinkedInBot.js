// ═══════════════════════════════════════════════════════════════
// JobPilot — LinkedIn Bot (Easy Apply Only — Highest Risk)
// ═══════════════════════════════════════════════════════════════

import logger from '../utils/logger.js';
import { humanType, humanClick, randomDelay, warmupSession, safeWaitForLoad, humanScroll } from '../utils/humanBehavior.js';
import { detectCaptcha, takeScreenshot, buildResumeDataMap } from '../engine/FormDetector.js';
import { answerQuestion } from '../engine/QuestionAnswerer.js';
import { logActivity, incrementDailyCount, canApplyToday, isJobProcessed, upsertJob, markJobApplied, markJobFailed, markJobSkipped } from '../db/database.js';
import { applicationDelay } from '../utils/humanBehavior.js';
import { getPref, getJsonPref, getCredential } from '../db/preferences.js';
import { notify } from '../utils/telegram.js';

const LINKEDIN_URL = 'https://www.linkedin.com';

async function login(page) {
  logger.info('Attempting LinkedIn login', { platform: 'LinkedIn' });

  // Check if already logged in via session cookies
  await page.goto(`${LINKEDIN_URL}/feed/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await safeWaitForLoad(page, 8000);
  await randomDelay(2000, 3000);

  if (page.url().includes('/feed') || page.url().includes('/mynetwork') || page.url().includes('/jobs')) {
    logger.info('Already logged in to LinkedIn via session', { platform: 'LinkedIn' });
    return true;
  }

  try {
    await page.goto(`${LINKEDIN_URL}/login`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await safeWaitForLoad(page, 5000);
    await randomDelay(2000, 3000);

    // Fill credentials
    try {
      await humanType(page, '#username', getCredential('LinkedIn', 'email'));
      await randomDelay(500, 1200);
      await humanType(page, '#password', getCredential('LinkedIn', 'password'));
      await randomDelay(800, 1500);
      await humanClick(page, 'button[type="submit"]');
    } catch (e) {
      logger.warn('Could not fill login form. Please login manually in the browser (120 sec)', { platform: 'LinkedIn' });
      await page.waitForURL(u => u.toString().includes('/feed'), { timeout: 120000 }).catch(() => {});
      return page.url().includes('/feed');
    }

    await safeWaitForLoad(page, 15000);
    await randomDelay(3000, 5000);

    // Check for CAPTCHA / verification — give 120 seconds for manual solve
    const hasCaptcha = await detectCaptcha(page);
    const hasPin = await page.locator('input[name="pin"], #input__email_verification_pin, [class*="challenge"]').count() > 0;

    if (hasCaptcha || hasPin || page.url().includes('checkpoint') || page.url().includes('challenge')) {
      logger.warn('🔔 LinkedIn security check! Please solve it in the browser (120 sec)', { platform: 'LinkedIn' });
      notify(`⚠️ *LinkedIn Login Requires manual solve*\nAn OTP or CAPTCHA was detected.\nPlease log in manually.`);
      try {
        await page.waitForURL(u => {
          const s = u.toString();
          return s.includes('/feed') || s.includes('/mynetwork') || s.includes('/jobs');
        }, { timeout: 120000 });
      } catch {}
    }

    const ok = page.url().includes('/feed') || page.url().includes('/mynetwork') || page.url().includes('/jobs');
    logger.info(ok ? 'LinkedIn login successful' : 'LinkedIn login failed', { platform: 'LinkedIn' });
    return ok;
  } catch (err) {
    logger.error('LinkedIn login error', { platform: 'LinkedIn', error: err.message });
    return false;
  }
}

async function searchJobs(page) {
  const searchRoles = getJsonPref('targetRoles');
  const searchLocations = getJsonPref('locations');
  const roles = searchRoles.length > 0 ? searchRoles : ['DevOps Engineer', 'Cloud Engineer'];
  const location = searchLocations.length > 0 ? searchLocations[0] : 'India';

  const searchQueries = roles.slice(0, 2).map(r => `${r} ${location}`);

  const allJobs = [];

  for (const query of searchQueries.slice(0, 2)) { // Limit to 2 searches
    const searchUrl = `${LINKEDIN_URL}/jobs/search/?keywords=${encodeURIComponent(query)}&f_AL=true&f_TPR=r259200&sortBy=DD`;
    // f_AL=true = Easy Apply only, f_TPR=r259200 = Past 3 days

    logger.info(`Searching: ${query}`, { platform: 'LinkedIn' });
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await safeWaitForLoad(page, 8000);
    await randomDelay(2000, 4000);

    // Scroll to load more jobs
    for (let i = 0; i < 3; i++) {
      await humanScroll(page, { distance: 500 });
      await randomDelay(1000, 2000);
    }

    // Extract jobs
    const jobs = await page.evaluate(() => {
      const cards = document.querySelectorAll('.jobs-search-results__list-item, .job-card-container, li.jobs-search-results__list-item');
      const results = [];

      cards.forEach((card, idx) => {
        try {
          const titleEl = card.querySelector('.job-card-list__title, a.job-card-container__link, .artdeco-entity-lockup__title');
          const companyEl = card.querySelector('.job-card-container__primary-description, .artdeco-entity-lockup__subtitle');
          const locationEl = card.querySelector('.job-card-container__metadata-item, .artdeco-entity-lockup__caption');
          const linkEl = card.querySelector('a[href*="/jobs/view/"]');
          const easyApplyEl = card.querySelector('.job-card-container__apply-method, [class*="easy-apply"]');

          if (!titleEl) return;

          const jobId = linkEl?.href?.match(/\/jobs\/view\/(\d+)/)?.[1] || `li_${idx}`;

          results.push({
            title: titleEl.textContent.trim(),
            company: companyEl?.textContent?.trim() || '',
            location: locationEl?.textContent?.trim() || '',
            url: linkEl?.href || '',
            id: `linkedin_${jobId}`,
            isEasyApply: !!easyApplyEl || true, // We filtered for Easy Apply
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

async function applyEasyApply(page, job, resumeData, runId) {
  try {
    logger.info(`Applying via Easy Apply: ${job.title} at ${job.company}`, { platform: 'LinkedIn' });
    logActivity(runId, 'LinkedIn', 'applying', `${job.title} at ${job.company}`);

    // Navigate to job
    await page.goto(job.url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await safeWaitForLoad(page, 8000);
    await randomDelay(2000, 4000);

    // Check for CAPTCHA
    if (await detectCaptcha(page)) {
      markJobSkipped(job.id, 'CAPTCHA');
      return false;
    }

    // Click Easy Apply button
    const easyApplyBtn = page.locator('button:has-text("Easy Apply"), .jobs-apply-button').first();
    if (await easyApplyBtn.count() === 0) {
      markJobSkipped(job.id, 'No Easy Apply button');
      return false;
    }

    await humanClick(page, easyApplyBtn);
    await randomDelay(2000, 3000);

    // Handle multi-step Easy Apply form
    let stepCount = 0;
    const maxSteps = 8;

    while (stepCount < maxSteps) {
      stepCount++;
      await randomDelay(1000, 2000);

      // Check if form dialog is open
      const dialog = page.locator('.jobs-easy-apply-modal, [class*="easy-apply-modal"], .artdeco-modal');
      if (await dialog.count() === 0) break;

      // Fill text inputs in current step
      const inputs = dialog.locator('input[type="text"], input[type="tel"], input[type="email"], input[type="number"], textarea');
      const inputCount = await inputs.count();

      for (let i = 0; i < inputCount; i++) {
        const input = inputs.nth(i);
        const currentVal = await input.inputValue();
        if (currentVal && currentVal.length > 0) continue; // Already filled

        const label = await input.getAttribute('aria-label') || '';
        const placeholder = await input.getAttribute('placeholder') || '';
        const name = await input.getAttribute('name') || '';
        const hint = (label + ' ' + placeholder + ' ' + name).toLowerCase();

        let value = '';
        if (hint.includes('phone') || hint.includes('mobile')) value = resumeData.phone || '';
        else if (hint.includes('email')) value = resumeData.email || getCredential('LinkedIn', 'email');
        else if (hint.includes('city') || hint.includes('location')) value = resumeData.location || 'India';
        else if (hint.includes('experience') || hint.includes('years')) value = String(resumeData.totalExperience || 5);
        else if (hint.includes('salary') || hint.includes('ctc')) value = String(resumeData.preferences?.minSalary || 15);
        else if (hint.includes('name')) value = resumeData.name || '';
        else {
          // Try AI answer
          const answer = await answerQuestion(label || placeholder, job, resumeData);
          if (answer) value = answer.answer;
        }

        if (value) {
          await humanType(page, input, value, { minDelay: 20, maxDelay: 60 });
          await randomDelay(200, 500);
        }
      }

      // Handle dropdowns/selects in current step
      const selects = dialog.locator('select');
      const selectCount = await selects.count();
      for (let i = 0; i < selectCount; i++) {
        const select = selects.nth(i);
        const options = await select.locator('option').allTextContents();
        // Try to select a reasonable option (skip "Select")
        const validOption = options.find(o => o && !o.includes('Select') && !o.includes('--'));
        if (validOption) {
          await select.selectOption({ label: validOption });
        }
      }

      // Handle radio buttons (select first/yes option by default)
      const radioGroups = dialog.locator('fieldset, [role="radiogroup"]');
      const radioCount = await radioGroups.count();
      for (let i = 0; i < radioCount; i++) {
        const group = radioGroups.nth(i);
        const yesRadio = group.locator('label:has-text("Yes"), input[value="Yes"]').first();
        if (await yesRadio.count() > 0) {
          await humanClick(page, yesRadio);
        }
      }

      // Upload resume if file input is present
      const fileInput = dialog.locator('input[type="file"]').first();
      if (await fileInput.count() > 0 && process.env.RESUME_PATH) {
        try {
          await fileInput.setInputFiles(process.env.RESUME_PATH);
          await randomDelay(1000, 2000);
        } catch {}
      }

      await randomDelay(500, 1000);

      // Check for "Submit application" button (final step)
      const submitBtn = dialog.locator('button:has-text("Submit application"), button:has-text("Submit")').first();
      if (await submitBtn.count() > 0) {
        await humanClick(page, submitBtn);
        await randomDelay(2000, 4000);

        // Take screenshot
        const screenshot = await takeScreenshot(page, `linkedin_${job.id}_${Date.now()}.png`);
        markJobApplied(job.id, screenshot);
        incrementDailyCount('LinkedIn');
        logActivity(runId, 'LinkedIn', 'applied_success', `${job.title} at ${job.company}`);
        logger.info(`✓ Applied: ${job.title} at ${job.company}`, { platform: 'LinkedIn' });

        // Close any post-apply dialog
        const closeBtn = dialog.locator('button[aria-label="Dismiss"], button:has-text("Done")').first();
        if (await closeBtn.count() > 0) await humanClick(page, closeBtn);

        return true;
      }

      // Click "Next" or "Continue" for multi-step
      const nextBtn = dialog.locator('button:has-text("Next"), button:has-text("Continue"), button:has-text("Review")').first();
      if (await nextBtn.count() > 0) {
        await humanClick(page, nextBtn);
        await randomDelay(1000, 2000);
      } else {
        break; // No more steps
      }
    }

    markJobFailed(job.id, 'Could not complete Easy Apply flow');
    return false;
  } catch (err) {
    logger.error(`LinkedIn apply failed: ${job.title}`, { platform: 'LinkedIn', error: err.message });
    markJobFailed(job.id, err.message);
    logActivity(runId, 'LinkedIn', 'apply_error', `${job.title}: ${err.message}`, 'error');
    return false;
  }
}

async function run(page, context, options) {
  const { runId, resumeData, maxPerRun, shouldStop } = options;
  const stats = { found: 0, applied: 0, skipped: 0, failed: 0 };

  // LinkedIn-specific: lower cap
  const maxLinkedIn = parseInt(getPref('maxPerDay')) || 10;
  const linkedInMax = Math.min(maxPerRun, Math.floor(maxLinkedIn / 2));

  const loggedIn = await login(page);
  if (!loggedIn) {
    logActivity(runId, 'LinkedIn', 'login_failed', '', 'error');
    stats.failed++;
    return stats;
  }

  // Warm up: browse feed for a bit
  await page.goto(`${LINKEDIN_URL}/feed/`, { waitUntil: 'domcontentloaded' });
  await warmupSession(page, 15000);

  const jobs = await searchJobs(page);
  stats.found = jobs.length;

  // Deduplicate
  const seen = new Set();
  const uniqueJobs = jobs.filter(j => {
    if (seen.has(j.id)) return false;
    seen.add(j.id);
    return true;
  });

  let appliedCount = 0;
  for (const job of uniqueJobs) {
    if (shouldStop()) break;
    if (appliedCount >= linkedInMax) break;
    if (!canApplyToday('LinkedIn')) break;
    if (isJobProcessed(job.id)) { stats.skipped++; continue; }

    upsertJob({ ...job, platform: 'LinkedIn', matchScore: 75 });

    const success = await applyEasyApply(page, job, resumeData, runId);
    if (success) {
      stats.applied++;
      appliedCount++;
    } else {
      stats.failed++;
    }

    // LinkedIn needs LONGER delays (20-45 seconds)
    await randomDelay(20000, 45000);
  }

  return stats;
}

export default { run };
