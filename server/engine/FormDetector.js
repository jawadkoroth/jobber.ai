// ═══════════════════════════════════════════════════════════════
// JobPilot — Smart Form Field Detector & Filler
// ═══════════════════════════════════════════════════════════════

import logger from '../utils/logger.js';
import { humanType, humanClick, selectByText, randomDelay } from '../utils/humanBehavior.js';

// Field patterns mapped to resume data keys
const FIELD_PATTERNS = [
  { patterns: ['full.?name', 'your.?name', '^name$', 'candidate.?name', 'applicant.?name'], key: 'fullName' },
  { patterns: ['first.?name', 'fname', 'given.?name'], key: 'firstName' },
  { patterns: ['last.?name', 'lname', 'surname', 'family.?name'], key: 'lastName' },
  { patterns: ['e.?mail', 'email.?address'], key: 'email' },
  { patterns: ['phone', 'mobile', 'contact.?number', 'cell', 'telephone'], key: 'phone' },
  { patterns: ['current.?company', 'present.?company', 'current.?employer', 'company.?name', 'organization'], key: 'currentCompany' },
  { patterns: ['current.?role', 'current.?title', 'designation', 'job.?title', 'current.?position'], key: 'currentRole' },
  { patterns: ['experience', 'years.?of.?experience', 'total.?exp', 'work.?experience', 'years.?exp'], key: 'experience' },
  { patterns: ['location', 'city', 'current.?location', 'current.?city'], key: 'location' },
  { patterns: ['expected.?salary', 'expected.?ctc', 'salary.?expectation', 'desired.?salary', 'expected.?compensation'], key: 'expectedSalary' },
  { patterns: ['current.?salary', 'current.?ctc', 'present.?ctc', 'current.?compensation'], key: 'currentSalary' },
  { patterns: ['notice.?period', 'notice', 'joining.?time', 'availability'], key: 'noticePeriod' },
  { patterns: ['linkedin', 'linkedin.?url', 'linkedin.?profile'], key: 'linkedin' },
  { patterns: ['portfolio', 'website', 'personal.?website', 'blog'], key: 'website' },
  { patterns: ['github', 'github.?url', 'github.?profile'], key: 'github' },
  { patterns: ['cover.?letter', 'motivation.?letter', 'why.?interested', 'why.?apply'], key: 'coverLetter' },
];

/**
 * Build resume data map from raw resume object
 */
export function buildResumeDataMap(resume) {
  const nameParts = (resume.name || '').split(' ');
  return {
    fullName: resume.name || '',
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    email: resume.email || process.env.NAUKRI_EMAIL || '',
    phone: resume.phone || '',
    currentCompany: resume.experience?.[0]?.company || '',
    currentRole: resume.experience?.[0]?.role || resume.title || '',
    experience: String(resume.totalExperience || ''),
    location: resume.location || 'India',
    expectedSalary: resume.preferences?.minSalary ? `${resume.preferences.minSalary}-${resume.preferences.minSalary + 5} LPA` : '',
    currentSalary: resume.preferences?.minSalary ? `${Math.max(resume.preferences.minSalary - 3, 0)} LPA` : '',
    noticePeriod: resume.preferences?.noticePeriod || '30 days',
    linkedin: '',
    website: '',
    github: '',
    coverLetter: '', // Filled dynamically per job
    skills: resume.skills || [],
  };
}

/**
 * Detect what key a form field corresponds to
 */
function detectFieldKey(element) {
  const attrs = ['label', 'placeholder', 'name', 'id', 'aria-label'];
  for (const attr of attrs) {
    const val = element[attr]?.toLowerCase() || '';
    if (!val) continue;
    for (const { patterns, key } of FIELD_PATTERNS) {
      for (const pattern of patterns) {
        if (new RegExp(pattern, 'i').test(val)) {
          return key;
        }
      }
    }
  }
  return null;
}

/**
 * Scan a page for all form fields and map them to resume data
 */
export async function detectFormFields(page) {
  const fields = [];

  // Get all visible input/textarea/select elements
  const elements = await page.evaluate(() => {
    const results = [];
    const inputs = document.querySelectorAll('input, textarea, select');

    for (const el of inputs) {
      if (el.offsetParent === null) continue; // Skip hidden
      if (el.type === 'hidden' || el.type === 'submit' || el.type === 'button') continue;

      // Find associated label
      let labelText = '';
      if (el.id) {
        const label = document.querySelector(`label[for="${el.id}"]`);
        if (label) labelText = label.textContent.trim();
      }
      if (!labelText) {
        const parent = el.closest('label, .form-group, .field, .input-group, [class*="field"]');
        if (parent) {
          const label = parent.querySelector('label, .label, [class*="label"]');
          if (label && label !== el) labelText = label.textContent.trim();
        }
      }

      results.push({
        tagName: el.tagName.toLowerCase(),
        type: el.type || '',
        name: el.name || '',
        id: el.id || '',
        placeholder: el.placeholder || '',
        label: labelText,
        'aria-label': el.getAttribute('aria-label') || '',
        required: el.required,
        value: el.value || '',
        selector: el.id ? `#${el.id}` : el.name ? `[name="${el.name}"]` : null,
      });
    }
    return results;
  });

  for (const el of elements) {
    const key = detectFieldKey(el);
    if (key || el.type === 'file') {
      fields.push({
        ...el,
        resumeKey: el.type === 'file' ? 'resumeUpload' : key,
      });
    }
  }

  logger.info(`Detected ${fields.length} mappable form fields`, {
    fields: fields.map(f => `${f.resumeKey}: ${f.label || f.placeholder || f.name}`),
  });

  return fields;
}

/**
 * Fill all detected form fields with resume data
 */
export async function fillFormFields(page, fields, resumeData, coverLetter = '') {
  const filled = [];
  const dataMap = { ...resumeData, coverLetter };

  for (const field of fields) {
    try {
      if (field.resumeKey === 'resumeUpload') {
        // Handle file upload
        const resumePath = process.env.RESUME_PATH;
        if (resumePath) {
          const selector = field.selector || `input[type="file"]`;
          await page.setInputFiles(selector, resumePath);
          filled.push({ field: 'resume', status: 'uploaded' });
          logger.info('Resume uploaded');
        }
        continue;
      }

      const value = dataMap[field.resumeKey];
      if (!value) continue;

      const selector = field.selector;
      if (!selector) continue;

      if (field.tagName === 'select') {
        await selectByText(page, selector, value);
        filled.push({ field: field.resumeKey, status: 'selected', value });
      } else if (field.tagName === 'textarea' || field.type === 'text' || field.type === 'email' || field.type === 'tel' || field.type === 'number' || field.type === 'url' || field.type === '') {
        await humanType(page, selector, value);
        filled.push({ field: field.resumeKey, status: 'filled', value: value.substring(0, 30) + '...' });
      }

      await randomDelay(300, 800);
    } catch (err) {
      logger.warn(`Failed to fill field ${field.resumeKey}`, { error: err.message });
      filled.push({ field: field.resumeKey, status: 'failed', error: err.message });
    }
  }

  logger.info(`Filled ${filled.filter(f => f.status !== 'failed').length}/${fields.length} fields`);
  return filled;
}

/**
 * Check if page has a CAPTCHA
 */
export async function detectCaptcha(page) {
  const captchaSelectors = [
    'iframe[src*="captcha"]',
    'iframe[src*="recaptcha"]',
    'iframe[src*="hcaptcha"]',
    '.g-recaptcha',
    '.h-captcha',
    '[id*="captcha"]',
    '[class*="captcha"]',
  ];

  for (const sel of captchaSelectors) {
    const count = await page.locator(sel).count();
    if (count > 0) {
      logger.warn('CAPTCHA detected on page');
      return true;
    }
  }
  return false;
}

/**
 * Take a screenshot as proof of application
 */
export async function takeScreenshot(page, filename) {
  try {
    const screenshotDir = 'screenshots';
    const filepath = `${screenshotDir}/${filename}`;
    await page.screenshot({ path: `server/${filepath}`, fullPage: false });
    return filepath;
  } catch (err) {
    logger.warn('Screenshot failed', { error: err.message });
    return null;
  }
}

export default {
  buildResumeDataMap,
  detectFormFields,
  fillFormFields,
  detectCaptcha,
  takeScreenshot,
};
