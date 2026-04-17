// ═══════════════════════════════════════════════════════════════
// JobPilot — User Preferences (SQLite Key-Value Store)
// ═══════════════════════════════════════════════════════════════

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'data', 'preferences.db');

let db;

export function initPreferences() {
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS preferences (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Set defaults if not yet configured
  const defaults = {
    targetRoles: JSON.stringify([
      'DevOps Engineer', 'Cloud Engineer', 'SRE Engineer',
      'Platform Engineer', 'DevOps Lead', 'Infrastructure Engineer',
    ]),
    experience: '3-5',
    locations: JSON.stringify([
      'Bangalore', 'Remote', 'Hyderabad', 'India', 'Pune', 'Chennai',
    ]),
    postFreshness: '3', // days
    workType: JSON.stringify(['Remote', 'Hybrid', 'On-site']),
    // Credentials
    naukriEmail: '',
    naukriPassword: '',
    linkedinEmail: '',
    linkedinPassword: '',
    indeedEmail: '',
    indeedPassword: '',
    defaultEmail: '',
    defaultPassword: '',
    // Telegram
    telegramToken: '',
    telegramChatId: '',
    telegramEnabled: 'false',
    // Safety
    maxPerRun: '15',
    maxPerDay: '40',
    minDelaySeconds: '8',
    maxDelaySeconds: '25',
    skipWeekends: 'false',
    scheduleMorning: '09:00',
    scheduleAfternoon: '14:30',
    // Resume
    resumeName: '',
    resumePath: '',
  };

  const insertOrIgnore = db.prepare('INSERT OR IGNORE INTO preferences (key, value) VALUES (?, ?)');
  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(defaults)) {
      insertOrIgnore.run(key, value);
    }
  });
  tx();

  // Migrate env vars into preferences on first run
  migrateFromEnv();

  logger.info('Preferences database initialized');
}

/**
 * Migrate credentials from .env to preferences DB (one-time)
 */
function migrateFromEnv() {
  const envMap = {
    naukriEmail: 'NAUKRI_EMAIL',
    naukriPassword: 'NAUKRI_PASSWORD',
    linkedinEmail: 'LINKEDIN_EMAIL',
    linkedinPassword: 'LINKEDIN_PASSWORD',
    indeedEmail: 'INDEED_EMAIL',
    indeedPassword: 'INDEED_PASSWORD',
  };

  for (const [prefKey, envKey] of Object.entries(envMap)) {
    const current = getPref(prefKey);
    if (!current && process.env[envKey] && process.env[envKey] !== 'demo@example.com' && process.env[envKey] !== 'demo') {
      setPref(prefKey, process.env[envKey]);
    }
  }

  // Migrate resume info
  if (!getPref('resumePath') && process.env.RESUME_PATH) {
    setPref('resumePath', process.env.RESUME_PATH);
  }
  if (!getPref('resumeName') && process.env.RESUME_NAME) {
    setPref('resumeName', process.env.RESUME_NAME);
  }
}

/**
 * Get a single preference value
 */
export function getPref(key) {
  const row = db.prepare('SELECT value FROM preferences WHERE key = ?').get(key);
  return row?.value || '';
}

/**
 * Get a JSON preference (parsed)
 */
export function getJsonPref(key) {
  const val = getPref(key);
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
}

/**
 * Set a single preference
 */
export function setPref(key, value) {
  db.prepare(`
    INSERT INTO preferences (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, String(value));
}

/**
 * Get all preferences as an object
 */
export function getAllPrefs() {
  const rows = db.prepare('SELECT key, value FROM preferences').all();
  const prefs = {};
  for (const row of rows) {
    // Mask passwords in output
    if (row.key.toLowerCase().includes('password')) {
      prefs[row.key] = row.value ? '••••••••' : '';
    } else {
      prefs[row.key] = row.value;
    }
  }
  return prefs;
}

/**
 * Get all preferences (including passwords, for internal use)
 */
export function getAllPrefsRaw() {
  const rows = db.prepare('SELECT key, value FROM preferences').all();
  const prefs = {};
  for (const row of rows) {
    prefs[row.key] = row.value;
  }
  return prefs;
}

/**
 * Bulk set preferences
 */
export function setPrefs(obj) {
  const stmt = db.prepare(`
    INSERT INTO preferences (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);
  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(obj)) {
      stmt.run(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
    }
  });
  tx();
}

/**
 * Get credential for a platform (reads from prefs, falls back to env)
 */
export function getCredential(platform, field) {
  const prefKey = `${platform.toLowerCase()}${field.charAt(0).toUpperCase() + field.slice(1)}`;
  const envKey = `${platform.toUpperCase()}_${field.toUpperCase()}`;
  return getPref(prefKey) || process.env[envKey] || '';
}

export default {
  initPreferences, getPref, getJsonPref, setPref,
  getAllPrefs, getAllPrefsRaw, setPrefs, getCredential,
};
