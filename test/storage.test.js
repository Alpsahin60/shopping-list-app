import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStore } from '../js/storage.js';

const KEY = 'einkaufsliste';

function fakeStorage(raw, { full = false } = {}) {
  const data = new Map(raw === undefined ? [] : [[KEY, raw]]);
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      if (full) throw new Error('QuotaExceededError');
      data.set(key, value);
    },
  };
}

test('Regression: die Liste übersteht das Neuladen', () => {
  const storage = fakeStorage();
  const items = [{ id: 1, name: 'Milch', amount: '2', done: true }];
  assert.equal(createStore(() => storage).save(items), true);
  assert.deepEqual(createStore(() => storage).load(), { items, problem: null });
});

test('sichert unbrauchbare Rohwerte und beginnt neu', () => {
  const now = new Date('2026-12-23T10:00:00Z');
  for (const raw of ['{kaputt', '{}', 'null', '[{"id":1}]']) {
    const storage = fakeStorage(raw);
    assert.deepEqual(createStore(() => storage).load(now), { items: [], problem: 'damaged' }, raw);
    assert.equal(storage.data.get(`${KEY}-sicherung-2026-12-23T10:00:00.000Z`), raw);
    assert.equal(storage.data.get(KEY), '[]');
  }
});

test('überschreibt beschädigte Daten nicht, solange die Sicherung scheitert', () => {
  const storage = fakeStorage('{kaputt', { full: true });
  const store = createStore(() => storage);
  assert.equal(store.load().problem, 'locked');
  storage.setItem = (key, value) => storage.data.set(key, value);
  assert.equal(store.save([]), false);
  assert.equal(storage.data.get(KEY), '{kaputt');
});

test('kommt ohne Speicher aus', () => {
  const store = createStore(() => { throw new Error('SecurityError'); });
  assert.deepEqual(store.load(), { items: [], problem: 'unavailable' });
  assert.equal(store.save([]), false);
});
