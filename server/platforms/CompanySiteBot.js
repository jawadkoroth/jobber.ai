// ═══════════════════════════════════════════════════════════════
// JobPilot — Company Career Site Bot
// ═══════════════════════════════════════════════════════════════

import logger from '../utils/logger.js';
import { humanType, humanClick, randomDelay, safeWaitForLoad } from '../utils/humanBehavior.js';
import { detectFormFields, fillFormFields, detectCaptcha, takeScreenshot, buildResumeDataMap } from '../engine/FormDetector.js';
import { processPageQuestions } from '../engine/QuestionAnswerer.js';
import { logActivity, incrementDailyCount, markJobApplied, markJobFailed, markJobSkipped } from '../db/database.js';
import { getCredential } from '../db/preferences.js';
import { notify } from '../utils/telegram.js';

async function detectATS(page) {
  const url = page.url().toLowerCase();
  if (url.includes('lever.co')) return 'lever';
  if (url.includes('greenhouse.io')) return 'greenhouse';
  if (url.includes('workday.com')) return 'workday';
  if (url.includes('bamboohr.com')) return 'bamboohr';
  
  if (await page.locator('#application_form, [action*="greenhouse"]').count() > 0) return 'greenhouse';
  if (await page.locator('.application-form, [class*="lever"]').count() > 0) return 'lever';
  return 'generic';
}

/**
 * Handle Auto-Login or Auto-Signup before applying
 */
async function handleLoginSignup(page, resumeData) {
  const dataMap = buildResumeDataMap(resumeData);
  const defaultEmail = getCredential('Default', 'email');
  const defaultPassword = getCredential('Default', 'password');

  if (!defaultEmail || !defaultPassword) {
    logger.warn('No default credentials set for company sites');
    return true; // Proceed anyway, might not need login
  }

  // 1. Check if login/signup buttons exist
  const signinBtn = page.locator('button:has-text("Sign in"), a:has-text("Log in"), a:has-text("Login"), .login-btn').first();
  const signupBtn = page.locator('button:has-text("Create account"), a:has-text("Sign up"), a:has-text("Register")').first();

  if (await signinBtn.count() > 0 && await signinBtn.isVisible()) {
    logger.info('Login required, attempting to log in...');
    await humanClick(page, signinBtn);
    await safeWaitForLoad(page, 5000);
    
    // Fill login
    const emailInput = page.locator('input[type="email"], input[name*="email"], input[name="username"]').first();
    const passInput = page.locator('input[type="password"]').first();
    
    if (await emailInput.count() > 0 && await passInput.count() > 0) {
      await humanType(page, emailInput, defaultEmail);
      await humanType(page, passInput, defaultPassword);
      await humanClick(page, 'button[type="submit"], button:has-text("Sign In"), button:has-text("Log In")');
      await safeWaitForLoad(page, 8000);
      
      // Check for errors
      const errorMsg = page.locator('.error, [class*="error-message"], :has-text("Invalid"), :has-text("not found")').first();
      if (await errorMsg.count() > 0 && await errorMsg.isVisible()) {
        logger.info('Login failed, attempting to register instead');
        return await attemptSignup(page, dataMap, defaultEmail, defaultPassword);
      }
      return true; // Login success
    }
  } else if (await signupBtn.count() > 0 && await signupBtn.isVisible()) {
    return await attemptSignup(page, dataMap, defaultEmail, defaultPassword);
  }

  return true; // No login forced directly on page
}

async function attemptSignup(page, dataMap, email, password) {
  logger.info('Attempting to sign up...');
  const signupBtn = page.locator('button:has-text("Create account"), a:has-text("Sign up"), a:has-text("Register")').first();
  if (await signupBtn.count() > 0) {
    await humanClick(page, signupBtn);
    await safeWaitForLoad(page, 5000);
  }

  const fName = page.locator('input[name*="first"], input[id*="first"]').first();
  const lName = page.locator('input[name*="last"], input[id*="last"]').first();
  const emailInput = page.locator('input[type="email"]').first();
  const passInput = page.locator('input[type="password"]').first();
  const passConfirm = page.locator('input[type="password"]:not(:first-child)').last();

  if (await emailInput.count() > 0) await humanType(page, emailInput, email);
  if (await fName.count() > 0) await humanType(page, fName, dataMap.firstName || 'Candidate');
  if (await lName.count() > 0) await humanType(page, lName, dataMap.lastName || 'Name');
  if (await passInput.count() > 0) await humanType(page, passInput, password);
  if (await passConfirm.count() > 0) await humanType(page, passConfirm, password);

  // Accept terms if any
  const terms = page.locator('input[type="checkbox"]').first();
  if (await terms.count() > 0) await humanClick(page, terms);

  await humanClick(page, 'button[type="submit"], button:has-text("Create Account"), button:has-text("Register")');
  await safeWaitForLoad(page, 8000);

  // Check if email verification is required
  if (await page.locator(':has-text("Verify your email")').count() > 0 || page.url().includes('verify')) {
    notify(`⚠️ *Company Auto-Signup*\nCreated account for ${email} but it requires email verification.\nPlease check your inbox and verify before I can apply.`);
    return false; // Stop applying to this job until verified
  }

  return true;
}

async function applyGeneric(page, job, resumeData) {
  logger.info('Using generic form filler', { platform: 'Company' });

  // Handle Login/Signup Flow First
  const ok = await handleLoginSignup(page, resumeData);
  if (!ok) return false;

  const dataMap = buildResumeDataMap(resumeData);
  const fields = await detectFormFields(page);

  if (fields.length === 0) {
    const applyBtn = page.locator('button:has-text("Apply"), a:has-text("Apply")').first();
    if (await applyBtn.count() > 0) {
      await humanClick(page, applyBtn);
      await randomDelay(2000, 4000);
      return await applyGeneric(page, job, resumeData); // Try again on next page
    }
    return false;
  }

  const coverLetter = `Dear Hiring Team,\n\nI am writing to apply for the ${job.title} position. As a ${resumeData.title} with ${resumeData.totalExperience} years of experience, I am excited about the opportunity.\n\nBest regards,\n${resumeData.name}`;

  await fillFormFields(page, fields, dataMap, coverLetter);
  await processPageQuestions(page, job, resumeData);

  const fileInputs = page.locator('input[type="file"]');
  const fileCount = await fileInputs.count();
  for (let i = 0; i < fileCount; i++) {
    try {
      const pref = getPref('resumePath');
      if (pref) await fileInputs.nth(i).setInputFiles(pref);
    } catch {}
  }

  await randomDelay(1000, 2000);
  const submitBtn = page.locator('button[type="submit"], button:has-text("Submit"), button:has-text("Apply")').first();

  if (await submitBtn.count() > 0) {
    await humanClick(page, submitBtn);
    await randomDelay(3000, 5000);
    return true;
  }

  return false;
}

// Keeping Lever & Greenhouse generic for brevity
async function applyLever(page, job, resumeData) { return await applyGeneric(page, job, resumeData); }
async function applyGreenhouse(page, job, resumeData) { return await applyGeneric(page, job, resumeData); }

async function applyToCompanySite(page, url, job, resumeData, runId) {
  try {
    logger.info(`Applying on company site: ${url}`, { platform: 'Company' });
    logActivity(runId, 'Company', 'applying', `${job.title} at ${job.company} — ${url}`);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await safeWaitForLoad(page, 5000);

    if (await detectCaptcha(page)) {
      notify(`⚠️ CAPTCHA detected on company site ${url}. Stopping apply.`);
      markJobSkipped(job.id, 'CAPTCHA');
      return false;
    }

    const ats = await detectATS(page);
    let success = false;
    if (ats === 'lever') success = await applyLever(page, job, resumeData);
    else if (ats === 'greenhouse') success = await applyGreenhouse(page, job, resumeData);
    else success = await applyGeneric(page, job, resumeData);

    const screenshot = await takeScreenshot(page, `company_${job.id}_${Date.now()}.png`);

    if (success) {
      markJobApplied(job.id, screenshot);
      logActivity(runId, 'Company', 'applied_success', `${job.title} at ${job.company} (${ats})`);
    } else {
      markJobFailed(job.id, `Incomplete app on ${ats}`);
    }
    return success;
  } catch (err) {
    logger.error('Company apply failed', { error: err.message });
    return false;
  }
}

async function run(page, context, options) {
  return { found: 0, applied: 0, skipped: 0, failed: 0 };
}

export { applyToCompanySite };
export default { run, applyToCompanySite };
