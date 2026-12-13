export const relativeTime = (timestamp) => {
  const diff = Date.now() - timestamp;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(timestamp).toLocaleDateString();
};

export const clockParts = (date = new Date()) => {
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const day = date.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short' });
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local';
  const utc = date.toISOString().slice(11, 19);
  return { time, day, zone, utc };
};

export const titleFrom = (text) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 42 ? `${clean.slice(0, 42)}…` : clean || 'New conversation';
};
