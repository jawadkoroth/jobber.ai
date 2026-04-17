// ═══════════════════════════════════════════════════════════════
// JobPilot — Local Storage Manager
// ═══════════════════════════════════════════════════════════════

const STORAGE_PREFIX = 'jobpilot_';

const KEYS = {
  APPLICATIONS: `${STORAGE_PREFIX}applications`,
  SAVED_JOBS: `${STORAGE_PREFIX}saved_jobs`,
  DISMISSED_JOBS: `${STORAGE_PREFIX}dismissed_jobs`,
  RESUME: `${STORAGE_PREFIX}resume`,
  SETTINGS: `${STORAGE_PREFIX}settings`,
  COVER_LETTERS: `${STORAGE_PREFIX}cover_letters`,
  NOTES: `${STORAGE_PREFIX}notes`,
};

function getItem(key, fallback = null) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

function setItem(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Applications
export function getApplications() {
  return getItem(KEYS.APPLICATIONS, []);
}

export function addApplication(job, status = 'applied') {
  const apps = getApplications();
  const existing = apps.find(a => a.jobId === job.id);
  if (existing) {
    existing.status = status;
    existing.updatedAt = new Date().toISOString();
  } else {
    apps.push({
      id: `app-${Date.now()}`,
      jobId: job.id,
      job: { ...job },
      status,
      appliedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notes: '',
      coverLetter: '',
      nextAction: '',
      nextActionDate: '',
    });
  }
  setItem(KEYS.APPLICATIONS, apps);
  return apps;
}

export function updateApplication(appId, updates) {
  const apps = getApplications();
  const idx = apps.findIndex(a => a.id === appId);
  if (idx !== -1) {
    apps[idx] = { ...apps[idx], ...updates, updatedAt: new Date().toISOString() };
    setItem(KEYS.APPLICATIONS, apps);
  }
  return apps;
}

export function removeApplication(appId) {
  const apps = getApplications().filter(a => a.id !== appId);
  setItem(KEYS.APPLICATIONS, apps);
  return apps;
}

// Saved Jobs
export function getSavedJobs() {
  return getItem(KEYS.SAVED_JOBS, []);
}

export function toggleSaveJob(jobId) {
  const saved = getSavedJobs();
  const idx = saved.indexOf(jobId);
  if (idx === -1) {
    saved.push(jobId);
  } else {
    saved.splice(idx, 1);
  }
  setItem(KEYS.SAVED_JOBS, saved);
  return saved;
}

// Dismissed Jobs
export function getDismissedJobs() {
  return getItem(KEYS.DISMISSED_JOBS, []);
}

export function dismissJob(jobId) {
  const dismissed = getDismissedJobs();
  if (!dismissed.includes(jobId)) {
    dismissed.push(jobId);
  }
  setItem(KEYS.DISMISSED_JOBS, dismissed);
  return dismissed;
}

// Settings
export function getSettings() {
  return getItem(KEYS.SETTINGS, {
    digestTimes: ['09:00', '14:30'],
    timezone: 'Asia/Kolkata',
    minSalary: 15,
    preferredLocations: ['Bangalore, India', 'Remote (India)', 'Remote (Global)'],
    workType: ['Remote', 'Hybrid'],
    experienceRange: '3-5 years',
    notificationsEnabled: true,
    darkMode: true,
    maxDaysPosted: 3,
  });
}

export function updateSettings(updates) {
  const settings = getSettings();
  setItem(KEYS.SETTINGS, { ...settings, ...updates });
  return { ...settings, ...updates };
}

// Cover Letters
export function saveCoverLetter(jobId, content) {
  const letters = getItem(KEYS.COVER_LETTERS, {});
  letters[jobId] = { content, createdAt: new Date().toISOString() };
  setItem(KEYS.COVER_LETTERS, letters);
  return letters;
}

export function getCoverLetter(jobId) {
  const letters = getItem(KEYS.COVER_LETTERS, {});
  return letters[jobId] || null;
}

// Notes
export function saveJobNote(jobId, note) {
  const notes = getItem(KEYS.NOTES, {});
  notes[jobId] = note;
  setItem(KEYS.NOTES, notes);
  return notes;
}

export function getJobNote(jobId) {
  const notes = getItem(KEYS.NOTES, {});
  return notes[jobId] || '';
}

// Analytics helpers
export function getApplicationStats() {
  const apps = getApplications();
  return {
    total: apps.length,
    applied: apps.filter(a => a.status === 'applied').length,
    screening: apps.filter(a => a.status === 'screening').length,
    interview: apps.filter(a => a.status === 'interview').length,
    offer: apps.filter(a => a.status === 'offer').length,
    rejected: apps.filter(a => a.status === 'rejected').length,
    wishlist: apps.filter(a => a.status === 'wishlist').length,
  };
}

// Clear all data
export function clearAllData() {
  Object.values(KEYS).forEach(key => localStorage.removeItem(key));
}

export function exportData() {
  const data = {};
  Object.entries(KEYS).forEach(([name, key]) => {
    data[name] = getItem(key);
  });
  return data;
}

export function importData(data) {
  Object.entries(KEYS).forEach(([name, key]) => {
    if (data[name] !== undefined) {
      setItem(key, data[name]);
    }
  });
}
