import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedUrl, toQuake, parseFeed, fetchQuakes } from '../js/usgs.js';
import { sampleFeed } from './fixtures.js';

const okResponse = (body) => ({ ok: true, status: 200, json: async () => body });

test('feedUrl builds the USGS URL for each range', () => {
  assert.equal(feedUrl('day'), 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson');
  assert.match(feedUrl('month'), /all_month\.geojson$/);
  assert.throws(() => feedUrl('year'), /Unknown range/);
});

test('toQuake maps GeoJSON fields and handles missing values', () => {
  const q = toQuake(sampleFeed.features[0]);
  assert.deepEqual(
    { id: q.id, magnitude: q.magnitude, lat: q.lat, lon: q.lon, depthKm: q.depthKm, tsunami: q.tsunami },
    { id: 'a1', magnitude: 5.4, lat: 35.68, lon: 139.69, depthKm: 10, tsunami: false },
  );
  const missing = toQuake(sampleFeed.features[4]);
  assert.equal(missing.magnitude, null);
  assert.equal(missing.place, 'Unknown location');
  assert.equal(toQuake(sampleFeed.features[3]).tsunami, true);
});

test('parseFeed returns quakes newest first', () => {
  const quakes = parseFeed(sampleFeed);
  assert.equal(quakes.length, 5);
  assert.deepEqual(quakes.map((q) => q.id), ['a1', 'c3', 'b2', 'd4', 'e5']);
});

test('parseFeed rejects unexpected responses', () => {
  assert.throws(() => parseFeed({}), /Unexpected/);
  assert.throws(() => parseFeed(null), /Unexpected/);
});

test('fetchQuakes calls the right URL and parses the result', async () => {
  let calledWith;
  const fake = async (url) => { calledWith = url; return okResponse(sampleFeed); };
  const quakes = await fetchQuakes('week', { fetchImpl: fake });
  assert.match(calledWith, /all_week\.geojson$/);
  assert.equal(quakes.length, 5);
});

test('fetchQuakes retries after a failure and then succeeds', async () => {
  let calls = 0;
  const flaky = async () => {
    calls++;
    if (calls === 1) return { ok: false, status: 503, json: async () => ({}) };
    return okResponse(sampleFeed);
  };
  const quakes = await fetchQuakes('day', { fetchImpl: flaky, delayMs: 1 });
  assert.equal(calls, 2);
  assert.equal(quakes.length, 5);
});

test('fetchQuakes gives up after the retry limit', async () => {
  let calls = 0;
  const down = async () => { calls++; throw new Error('network down'); };
  await assert.rejects(fetchQuakes('day', { fetchImpl: down, retries: 2, delayMs: 1 }), /network down/);
  assert.equal(calls, 3);
});
