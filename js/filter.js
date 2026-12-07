// Pure functions for filtering, sorting and summarising quakes.
import { distanceKm } from './geo.js';

/**
 * Apply filters.
 * options: { minMagnitude, search, near: { lat, lon, radiusKm } | null }
 */
export function filterQuakes(quakes, { minMagnitude = 0, search = '', near = null } = {}) {
  const term = search.trim().toLowerCase();
  return quakes.filter((q) => {
    if (minMagnitude > 0 && (q.magnitude ?? -Infinity) < minMagnitude) return false;
    if (term && !q.place.toLowerCase().includes(term)) return false;
    if (near && distanceKm(near.lat, near.lon, q.lat, q.lon) > near.radiusKm) return false;
    return true;
  });
}

/** Sort by "time" (newest first) or "magnitude" (strongest first). Returns a new array. */
export function sortQuakes(quakes, by = 'time') {
  const copy = [...quakes];
  if (by === 'magnitude') copy.sort((a, b) => (b.magnitude ?? -1) - (a.magnitude ?? -1));
  else copy.sort((a, b) => b.time - a.time);
  return copy;
}

/** Count, strongest quake and average magnitude. */
export function summarize(quakes) {
  const withMag = quakes.filter((q) => q.magnitude != null);
  const strongest = withMag.reduce((best, q) => (!best || q.magnitude > best.magnitude ? q : best), null);
  const average = withMag.length
    ? withMag.reduce((sum, q) => sum + q.magnitude, 0) / withMag.length
    : null;
  return { count: quakes.length, strongest, average };
}

/** Quakes in `latest` that weren't in `previousIds` and meet the alert threshold. */
export function findNewAlerts(latest, previousIds, threshold) {
  return latest.filter((q) => !previousIds.has(q.id) && (q.magnitude ?? -Infinity) >= threshold);
}
