// ═══════════════════════════════════════════════════════════════
// JobPilot — Human-Like Behavior Simulation
// ═══════════════════════════════════════════════════════════════

/**
 * Random delay between min and max milliseconds
 */
export function randomDelay(min = 500, max = 2000) {
  const delay = min + Math.random() * (max - min);
  return new Promise(r => setTimeout(r, delay));
}

/**
 * Delay between job applications (longer, configurable)
 */
export async function applicationDelay() {
  const min = parseInt(process.env.APPLY_DELAY_MIN_MS) || 8000;
  const max = parseInt(process.env.APPLY_DELAY_MAX_MS) || 25000;
  await randomDelay(min, max);
}

/**
 * Type text character by character with random delays (like a human)
 */
export async function humanType(page, selector, text, options = {}) {
  const { clearFirst = true, minDelay = 30, maxDelay = 120 } = options;

  const element = typeof selector === 'string' ? page.locator(selector) : selector;

  if (clearFirst) {
    await element.click();
    await page.keyboard.press('Control+a');
    await randomDelay(50, 150);
    await page.keyboard.press('Backspace');
    await randomDelay(100, 300);
  }

  for (const char of text) {
    await element.pressSequentially(char, { delay: minDelay + Math.random() * (maxDelay - minDelay) });
  }
}

/**
 * Move mouse to element in a human-like way before clicking
 */
export async function humanClick(page, selector, options = {}) {
  const element = typeof selector === 'string' ? page.locator(selector) : selector;
  
  // Scroll element into view
  await element.scrollIntoViewIfNeeded();
  await randomDelay(200, 500);

  // Get element position
  const box = await element.boundingBox();
  if (!box) {
    await element.click();
    return;
  }

  // Click at a slightly randomized position within the element
  const x = box.x + box.width * (0.3 + Math.random() * 0.4);
  const y = box.y + box.height * (0.3 + Math.random() * 0.4);

  // Move mouse with small intermediate steps
  await page.mouse.move(x, y, { steps: 5 + Math.floor(Math.random() * 10) });
  await randomDelay(50, 200);
  await page.mouse.click(x, y);
}

/**
 * Scroll page naturally (not instant jumps)
 */
export async function humanScroll(page, options = {}) {
  const { direction = 'down', distance = 300, steps = 3 } = options;
  const stepDistance = distance / steps;

  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, direction === 'down' ? stepDistance : -stepDistance);
    await randomDelay(100, 400);
  }
}

/**
 * Simulate browsing behavior (warm up session)
 */
export async function warmupSession(page, durationMs = 15000) {
  const startTime = Date.now();

  while (Date.now() - startTime < durationMs) {
    // Random scroll
    await humanScroll(page, {
      direction: Math.random() > 0.3 ? 'down' : 'up',
      distance: 100 + Math.random() * 400,
    });

    // Random pause (reading)
    await randomDelay(2000, 5000);

    // Random mouse movement
    const vw = 1366, vh = 768;
    await page.mouse.move(
      100 + Math.random() * (vw - 200),
      100 + Math.random() * (vh - 200),
      { steps: 3 + Math.floor(Math.random() * 5) }
    );

    await randomDelay(1000, 3000);
  }
}

/**
 * Select an option from a dropdown by visible text
 */
export async function selectByText(page, selector, text) {
  const element = typeof selector === 'string' ? page.locator(selector) : selector;
  
  // Try standard select first
  try {
    await element.selectOption({ label: text });
    return true;
  } catch {
    // Maybe it's a custom dropdown
  }

  // Try clicking to open, then clicking option
  try {
    await humanClick(page, element);
    await randomDelay(300, 600);
    const option = page.locator(`text="${text}"`).first();
    await humanClick(page, option);
    return true;
  } catch {
    return false;
  }
}

/**
 * Wait for navigation or network idle with timeout
 */
export async function safeWaitForLoad(page, timeout = 10000) {
  try {
    await page.waitForLoadState('networkidle', { timeout });
  } catch {
    // Network idle timeout is fine, page might still be usable
    try {
      await page.waitForLoadState('domcontentloaded', { timeout: 5000 });
    } catch {
      // Continue anyway
    }
  }
}

export default {
  randomDelay,
  applicationDelay,
  humanType,
  humanClick,
  humanScroll,
  warmupSession,
  selectByText,
  safeWaitForLoad,
};
