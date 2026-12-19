import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDailyQuestionUsageRemainingMs,
  loadDailyQuestionUsage,
  loadPlayerName,
  PLAYER_NAME_STORAGE_KEY,
  QUESTION_USAGE_WINDOW_MS,
  resetDailyQuestionUsage,
  savePlayerName,
  saveDailyQuestionUsage,
  USED_QUESTIONS_STORAGE_KEY,
} from './storage.ts';

function installMemoryStorage() {
  const values = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, String(value)),
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: storage },
  });
  return () => {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else Reflect.deleteProperty(globalThis, 'window');
  };
}

test('daily question usage persists IDs and expires exactly after 24 hours', () => {
  const restoreWindow = installMemoryStorage();
  try {
    const now = 1_800_000_000_000;
    saveDailyQuestionUsage(['logic_001', 'math_001', 'logic_001'], now);
    assert.deepEqual(loadDailyQuestionUsage(now), {
      usedQuestionIds: ['logic_001', 'math_001'],
      startedAt: now,
    });
    assert.equal(getDailyQuestionUsageRemainingMs(now), QUESTION_USAGE_WINDOW_MS);
    assert.deepEqual(loadDailyQuestionUsage(now + QUESTION_USAGE_WINDOW_MS), {
      usedQuestionIds: [],
      startedAt: now + QUESTION_USAGE_WINDOW_MS,
    });
  } finally {
    restoreWindow();
  }
});

test('resetting daily usage clears IDs and starts a fresh window', () => {
  const restoreWindow = installMemoryStorage();
  try {
    const usage = resetDailyQuestionUsage(1_800_000_000_000);
    assert.deepEqual(usage, { usedQuestionIds: [], startedAt: 1_800_000_000_000 });
    assert.equal(
      JSON.parse(window.localStorage.getItem(USED_QUESTIONS_STORAGE_KEY) ?? 'null').startedAt,
      usage.startedAt,
    );
  } finally {
    restoreWindow();
  }
});

test('player name persists in local storage and is restored on reload', () => {
  const restoreWindow = installMemoryStorage();
  try {
    savePlayerName(`  ${'A'.repeat(45)}  `);
    assert.equal(window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY), 'A'.repeat(40));
    assert.equal(loadPlayerName(), 'A'.repeat(40));
  } finally {
    restoreWindow();
  }
});
