import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm } from '../js/geo.js';

test('distance from a point to itself is 0', () => {
  assert.equal(distanceKm(43.65, -79.38, 43.65, -79.38), 0);
});

test('Toronto to Montreal is about 504 km', () => {
  const d = distanceKm(43.6532, -79.3832, 45.5017, -73.5673);
  assert.ok(Math.abs(d - 504) < 10, `got ${d}`);
});

test('distance is symmetric', () => {
  assert.equal(distanceKm(10, 20, -30, 40), distanceKm(-30, 40, 10, 20));
});

test('half the equator is about 20,015 km', () => {
  const d = distanceKm(0, 0, 0, 180);
  assert.ok(Math.abs(d - 20015) < 5, `got ${d}`);
});
