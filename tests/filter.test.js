import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterQuakes, sortQuakes, summarize, findNewAlerts } from '../js/filter.js';
import { parseFeed } from '../js/usgs.js';
import { sampleFeed } from './fixtures.js';

const quakes = parseFeed(sampleFeed);
const ids = (list) => list.map((q) => q.id);

test('no filters keeps everything', () => {
  assert.equal(filterQuakes(quakes).length, 5);
});

test('minimum magnitude filter excludes smaller and unknown magnitudes', () => {
  assert.deepEqual(ids(filterQuakes(quakes, { minMagnitude: 3 })), ['a1', 'c3', 'd4']);
});

test('search is case-insensitive and matches part of the place', () => {
  assert.deepEqual(ids(filterQuakes(quakes, { search: 'japan' })), ['a1', 'd4']);
  assert.deepEqual(ids(filterQuakes(quakes, { search: '  TORONTO ' })), ['c3']);
});

test('near-me filter keeps only quakes inside the radius', () => {
  const near = { lat: 43.59, lon: -79.64, radiusKm: 100 }; // Mississauga
  assert.deepEqual(ids(filterQuakes(quakes, { near })), ['c3']);
});

test('filters combine', () => {
  assert.deepEqual(ids(filterQuakes(quakes, { minMagnitude: 6, search: 'japan' })), ['d4']);
});

test('sort by magnitude puts strongest first without changing the input', () => {
  const before = ids(quakes);
  assert.deepEqual(ids(sortQuakes(quakes, 'magnitude')), ['d4', 'a1', 'c3', 'b2', 'e5']);
  assert.deepEqual(ids(quakes), before);
});

test('sort by time puts newest first', () => {
  assert.deepEqual(ids(sortQuakes([...quakes].reverse(), 'time')), ['a1', 'c3', 'b2', 'd4', 'e5']);
});

test('summarize counts quakes, finds the strongest and averages known magnitudes', () => {
  const s = summarize(quakes);
  assert.equal(s.count, 5);
  assert.equal(s.strongest.id, 'd4');
  assert.equal(s.average.toFixed(2), ((5.4 + 2.1 + 3.3 + 7.1) / 4).toFixed(2));
});

test('summarize handles an empty list', () => {
  assert.deepEqual(summarize([]), { count: 0, strongest: null, average: null });
});

test('findNewAlerts returns only unseen quakes at or above the threshold', () => {
  const seen = new Set(['a1']);
  assert.deepEqual(ids(findNewAlerts(quakes, seen, 5)), ['d4']);
  assert.deepEqual(ids(findNewAlerts(quakes, new Set(), 3.3)), ['a1', 'c3', 'd4']);
});
