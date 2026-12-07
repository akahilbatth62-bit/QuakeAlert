// USGS earthquake feed client.
// Docs: https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php

export const FEED_BASE = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary';
export const RANGES = ['hour', 'day', 'week', 'month'];

/** Build the feed URL for a time range ("hour" | "day" | "week" | "month"). */
export function feedUrl(range = 'day') {
  if (!RANGES.includes(range)) throw new Error(`Unknown range: ${range}`);
  return `${FEED_BASE}/all_${range}.geojson`;
}

/** Convert one GeoJSON feature into the simple object the app uses. */
export function toQuake(feature) {
  const [lon, lat, depth] = feature.geometry?.coordinates ?? [];
  const p = feature.properties ?? {};
  return {
    id: feature.id,
    magnitude: typeof p.mag === 'number' ? p.mag : null,
    place: p.place || 'Unknown location',
    time: p.time,
    url: p.url,
    tsunami: p.tsunami === 1,
    lat,
    lon,
    depthKm: depth,
  };
}

/** Parse a USGS GeoJSON response body into quakes, newest first. */
export function parseFeed(json) {
  if (!json || !Array.isArray(json.features)) throw new Error('Unexpected USGS response');
  return json.features
    .map(toQuake)
    .filter((q) => Number.isFinite(q.lat) && Number.isFinite(q.lon))
    .sort((a, b) => b.time - a.time);
}

/**
 * Fetch quakes for a range. Retries a couple of times on network/server errors.
 * `fetchImpl` is injectable so tests can pass a fake.
 */
export async function fetchQuakes(range = 'day', { fetchImpl = fetch, retries = 2, delayMs = 1000 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchImpl(feedUrl(range));
      if (!res.ok) throw new Error(`USGS responded ${res.status}`);
      return parseFeed(await res.json());
    } catch (err) {
      lastError = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, delayMs * (attempt + 1)));
    }
  }
  throw lastError;
}
