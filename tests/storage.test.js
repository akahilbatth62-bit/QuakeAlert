import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save } from '../js/storage.js';

function memoryStore() {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), data };
}

test('save then load round-trips values', () => {
  const store = memoryStore();
  save('alerts', { enabled: true, threshold: 5 }, store);
  assert.deepEqual(load('alerts', null, store), { enabled: true, threshold: 5 });
  assert.ok(store.data.has('quakealert:alerts'));
});

test('load returns the fallback when missing or corrupted', () => {
  const store = memoryStore();
  assert.equal(load('missing', 42, store), 42);
  store.setItem('quakealert:bad', '{not json');
  assert.equal(load('bad', 'fallback', store), 'fallback');
});

test('storage errors never crash the app', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('full'); } };
  assert.equal(load('x', 'safe', broken), 'safe');
  assert.doesNotThrow(() => save('x', 1, broken));
});
