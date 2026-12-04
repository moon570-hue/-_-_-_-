import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearQuickTestSession,
  createQuickTestSession,
  ensureQuickTestSession,
  formatCountdown,
  getRemainingSeconds,
  loadQuickTestSession,
  QUICK_TEST_DURATION_MS,
  QUICK_TEST_STORAGE_KEY,
  updateQuickTestProgress,
  type StorageLike,
} from './quickTestTimer.ts';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

test('createQuickTestSession stores a 5-minute end timestamp', () => {
  const storage = createMemoryStorage();
  const start = 1_700_000_000_000;
  const session = createQuickTestSession(start, storage);

  assert.equal(session.endTimestamp, start + QUICK_TEST_DURATION_MS);
  assert.equal(getRemainingSeconds(session.endTimestamp, start), 300);
  assert.equal(formatCountdown(300), '05:00');
});

test('ensureQuickTestSession preserves endTimestamp across reload/navigation while updating answers', () => {
  const storage = createMemoryStorage();
  const start = 1_700_000_000_000;
  const initial = ensureQuickTestSession(start, storage);

  // User answers 2 questions over 45 seconds
  const updated = updateQuickTestProgress({ 'qt-1': 1, 'qt-2': 0 }, 2, start + 45_000, storage);
  assert.equal(updated.endTimestamp, initial.endTimestamp);
  assert.equal(updated.currentIdx, 2);

  // Simulated page reload / returning to test at +90 seconds
  const resumed = ensureQuickTestSession(start + 90_000, storage);
  assert.equal(resumed.endTimestamp, initial.endTimestamp);
  assert.deepEqual(resumed.answers, { 'qt-1': 1, 'qt-2': 0 });
  assert.equal(resumed.currentIdx, 2);
  assert.equal(getRemainingSeconds(resumed.endTimestamp, start + 90_000), 210);
  assert.equal(formatCountdown(210), '03:30');
});

test('getRemainingSeconds clamps to 0 when expired and clearQuickTestSession resets storage', () => {
  const storage = createMemoryStorage();
  const start = 1_700_000_000_000;
  const session = createQuickTestSession(start, storage);

  assert.equal(getRemainingSeconds(session.endTimestamp, start + QUICK_TEST_DURATION_MS), 0);
  assert.equal(getRemainingSeconds(session.endTimestamp, start + QUICK_TEST_DURATION_MS + 10_000), 0);
  assert.equal(formatCountdown(0), '00:00');

  clearQuickTestSession(storage);
  assert.equal(loadQuickTestSession(storage), null);
  assert.equal(storage.getItem(QUICK_TEST_STORAGE_KEY), null);
});
