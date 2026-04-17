// ═══════════════════════════════════════════════════════════════
// JobPilot — Notification System
// ═══════════════════════════════════════════════════════════════

export async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    console.log('Notifications not supported');
    return false;
  }
  
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  
  const permission = await Notification.requestPermission();
  return permission === 'granted';
}

export function showNotification(title, options = {}) {
  if (Notification.permission !== 'granted') return;
  
  const notification = new Notification(title, {
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    vibrate: [200, 100, 200],
    ...options,
  });

  notification.onclick = () => {
    window.focus();
    notification.close();
  };

  return notification;
}

export function scheduleDigestReminder(time, matchCount) {
  const now = new Date();
  const [hours, minutes] = time.split(':').map(Number);
  
  const scheduled = new Date();
  scheduled.setHours(hours, minutes, 0, 0);
  
  // If the time has passed today, schedule for tomorrow
  if (scheduled <= now) {
    scheduled.setDate(scheduled.getDate() + 1);
  }
  
  const delay = scheduled - now;
  
  return setTimeout(() => {
    showNotification('🚀 JobPilot Digest Ready!', {
      body: `${matchCount} new job matches found for you. Tap to review and apply.`,
      tag: `digest-${time}`,
      requireInteraction: true,
    });
  }, delay);
}

export function getNextDigestTime(times = ['09:00', '14:30']) {
  const now = new Date();
  
  for (const time of times) {
    const [h, m] = time.split(':').map(Number);
    const target = new Date();
    target.setHours(h, m, 0, 0);
    if (target > now) {
      return { time, target, label: formatTime(target) };
    }
  }
  
  // All times passed, next is tomorrow
  const [h, m] = times[0].split(':').map(Number);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(h, m, 0, 0);
  return { time: times[0], target: tomorrow, label: formatTime(tomorrow) };
}

function formatTime(date) {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  });
}

export function formatRelativeTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
