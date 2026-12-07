// Formatting helpers used across the UI.

/** Colour for a magnitude, from green (small) to dark red (major). */
export function magnitudeColor(mag) {
  if (mag == null) return '#9ca3af';
  if (mag < 2) return '#22c55e';
  if (mag < 4) return '#eab308';
  if (mag < 5) return '#f97316';
  if (mag < 6) return '#ef4444';
  return '#991b1b';
}

/** Human label for a magnitude. */
export function magnitudeLabel(mag) {
  if (mag == null) return 'Unknown';
  if (mag < 2) return 'Micro';
  if (mag < 4) return 'Minor';
  if (mag < 5) return 'Light';
  if (mag < 6) return 'Moderate';
  if (mag < 7) return 'Strong';
  if (mag < 8) return 'Major';
  return 'Great';
}

/** Marker radius in pixels: grows with magnitude, never smaller than 4. */
export function markerRadius(mag) {
  return Math.max(4, (mag ?? 0) * 3.5);
}

/** "5 min ago", "3 h ago", "2 days ago". */
export function timeAgo(timestamp, now = Date.now()) {
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

/** Local date/time string for a timestamp. */
export function formatDateTime(timestamp, locale = undefined) {
  return new Date(timestamp).toLocaleString(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/** Magnitude to one decimal place, or "?" when missing. */
export function formatMagnitude(mag) {
  return mag == null ? '?' : mag.toFixed(1);
}
