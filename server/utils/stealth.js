// ═══════════════════════════════════════════════════════════════
// JobPilot — Stealth Browser Setup (Anti-Detection)
// ═══════════════════════════════════════════════════════════════

import logger from './logger.js';
import fs from 'fs';

/**
 * Configure a Playwright browser context with stealth settings
 * to minimize automation detection fingerprints.
 */
export async function createStealthContext(browser, options = {}) {
  const {
    userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    viewport = { width: 1366, height: 768 },
    locale = 'en-IN',
    timezone = 'Asia/Kolkata',
    storagePath = null,
  } = options;

  const contextOptions = {
    userAgent,
    viewport,
    locale,
    timezoneId: timezone,
    deviceScaleFactor: 1,
    hasTouch: false,
    isMobile: false,
    javaScriptEnabled: true,
    ignoreHTTPSErrors: true,
    permissions: ['geolocation'],
    geolocation: { latitude: 12.9716, longitude: 77.5946 }, // Bangalore
    colorScheme: 'dark',
    extraHTTPHeaders: {
      'Accept-Language': 'en-IN,en;q=0.9,hi;q=0.8',
    },
  };

  // Reuse stored session if available
  if (storagePath && fs.existsSync(storagePath)) {
    try {
      contextOptions.storageState = storagePath;
      logger.info('Reusing saved browser session', { storagePath });
    } catch {
      logger.warn('No saved session found, starting fresh');
    }
  } else if (storagePath) {
    logger.info('No saved session file yet, starting fresh login');
  }

  const context = await browser.newContext(contextOptions);

  // Inject stealth scripts into every page
  await context.addInitScript(() => {
    // 1. Override navigator.webdriver
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });

    // 2. Override navigator.plugins (Chrome normally has plugins)
    Object.defineProperty(navigator, 'plugins', {
      get: () => [
        { name: 'Chrome PDF Plugin', description: 'Portable Document Format', filename: 'internal-pdf-viewer' },
        { name: 'Chrome PDF Viewer', description: '', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai' },
        { name: 'Native Client', description: '', filename: 'internal-nacl-plugin' },
      ],
    });

    // 3. Override navigator.languages
    Object.defineProperty(navigator, 'languages', { get: () => ['en-IN', 'en', 'hi'] });

    // 4. Override chrome runtime (present in real Chrome)
    window.chrome = {
      runtime: { id: undefined },
      loadTimes: () => ({}),
      csi: () => ({}),
    };

    // 5. Override permissions query
    const origQuery = window.navigator.permissions?.query;
    if (origQuery) {
      window.navigator.permissions.query = (params) => {
        if (params.name === 'notifications') {
          return Promise.resolve({ state: Notification.permission });
        }
        return origQuery(params);
      };
    }

    // 6. Pass WebGL vendor/renderer check
    const getParameter = WebGLRenderingContext.prototype.getParameter;
    WebGLRenderingContext.prototype.getParameter = function (param) {
      if (param === 37445) return 'Intel Inc.';        // UNMASKED_VENDOR_WEBGL
      if (param === 37446) return 'Intel Iris OpenGL Engine'; // UNMASKED_RENDERER_WEBGL
      return getParameter.call(this, param);
    };

    // 7. Prevent automation detection via stack traces
    const originalError = Error;
    Error = function (...args) {
      const err = new originalError(...args);
      const stack = err.stack || '';
      if (stack.includes('playwright') || stack.includes('puppeteer')) {
        err.stack = stack.replace(/playwright|puppeteer/gi, 'chrome');
      }
      return err;
    };
    Error.prototype = originalError.prototype;
  });

  logger.info('Stealth browser context created');
  return context;
}

/**
 * Save browser session (cookies, localStorage) for reuse
 */
export async function saveSession(context, storagePath) {
  try {
    await context.storageState({ path: storagePath });
    logger.info('Browser session saved', { storagePath });
  } catch (err) {
    logger.error('Failed to save session', { error: err.message });
  }
}

export default { createStealthContext, saveSession };
