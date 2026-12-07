import { test } from 'node:test';
import assert from 'node:assert/strict';
import { magnitudeColor, magnitudeLabel, markerRadius, timeAgo, formatMagnitude, formatDateTime } from '../js/format.js';

test('magnitude colours change at each band', () => {
  assert.equal(magnitudeColor(1.5), '#22c55e');
  assert.equal(magnitudeColor(3), '#eab308');
  assert.equal(magnitudeColor(4.5), '#f97316');
  assert.equal(magnitudeColor(5.5), '#ef4444');
  assert.equal(magnitudeColor(7), '#991b1b');
  assert.equal(magnitudeColor(null), '#9ca3af');
});

test('magnitude labels', () => {
  assert.equal(magnitudeLabel(1), 'Micro');
  assert.equal(magnitudeLabel(4.2), 'Light');
  assert.equal(magnitudeLabel(6.5), 'Strong');
  assert.equal(magnitudeLabel(8.1), 'Great');
  assert.equal(magnitudeLabel(undefined), 'Unknown');
});

test('marker radius has a minimum and grows with magnitude', () => {
  assert.equal(markerRadius(0), 4);
  assert.equal(markerRadius(null), 4);
  assert.ok(markerRadius(6) > markerRadius(3));
});

test('timeAgo formats relative times', () => {
  const now = 1_000_000_000;
  assert.equal(timeAgo(now - 10_000, now), 'just now');
  assert.equal(timeAgo(now - 5 * 60_000, now), '5 min ago');
  assert.equal(timeAgo(now - 3 * 3_600_000, now), '3 h ago');
  assert.equal(timeAgo(now - 86_400_000, now), '1 day ago');
  assert.equal(timeAgo(now - 3 * 86_400_000, now), '3 days ago');
  assert.equal(timeAgo(now + 5000, now), 'just now');
});

test('formatMagnitude', () => {
  assert.equal(formatMagnitude(5), '5.0');
  assert.equal(formatMagnitude(4.26), '4.3');
  assert.equal(formatMagnitude(null), '?');
});

test('formatDateTime returns a readable local date', () => {
  const s = formatDateTime(Date.UTC(2026, 0, 15, 12, 0), 'en-CA');
  assert.match(s, /2026/);
});
