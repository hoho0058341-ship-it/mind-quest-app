import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_INVENTORY,
  purchaseShopItem,
  validateBackupPayload,
} from './gamification.ts';
import { DEFAULT_STATS } from './engine.ts';
import { DEFAULT_SUITE_STATS } from './suite.ts';
import {
  BUNDLED_LIBRARY,
  LIBRARY_CATEGORIES,
  WHOAMI_SUBCATEGORIES,
  createCustomQuestion,
  drawNonRepeatingDeck,
  filterLibraryQuestions,
  getCategoryCounts,
  loadQuestionBatch,
  pickWhoAmIDiverseQuestions,
} from './library.ts';
import {
  EXPECTED_QUESTION_COUNTS,
  getQuestionBankValidationErrors,
  questions as newQuestions,
} from '../data/index.ts';
import { DEFAULT_VOICE_SETTINGS, buildResultSpeechText } from './voice.ts';

test('bundled questions.json contains at least 150 unique valid questions across all 9 categories', () => {
  assert.ok(BUNDLED_LIBRARY.length >= 150, `Expected >=150 questions, got ${BUNDLED_LIBRARY.length}`);

  const validCatIds = LIBRARY_CATEGORIES.map((c) => c.id);
  const ids = new Set<string>();
  for (const q of BUNDLED_LIBRARY) {
    assert.ok(q.id.trim().length > 0, 'Question id must be non-empty');
    assert.ok(!ids.has(q.id), `Duplicate question id: ${q.id}`);
    ids.add(q.id);

    assert.ok(validCatIds.includes(q.category), `Invalid category: ${q.category}`);
    assert.ok(q.prompt.trim().length > 0, `Empty prompt on ${q.id}`);
    assert.ok(Array.isArray(q.options) && q.options.length >= 2, `Invalid options on ${q.id}`);
    assert.ok(
      q.correctIndex >= 0 && q.correctIndex < q.options.length,
      `Out-of-range correctIndex on ${q.id}`,
    );
    assert.ok(q.explanation.trim().length > 0, `Empty explanation on ${q.id}`);
    if (q.category === 'whoami') {
      assert.ok(
        Array.isArray(q.clues) && q.clues.length >= 3,
        `WhoAmI question ${q.id} should have at least 3 progressive clues`,
      );
    }
  }

  const counts = getCategoryCounts(BUNDLED_LIBRARY);
  for (const cat of LIBRARY_CATEGORIES) {
    assert.ok(counts[cat.id] >= 10, `Expected category ${cat.id} to have >=10 items, got ${counts[cat.id]}`);
  }
});

test('new categorized bank contains exactly 150 valid, non-repeating questions', () => {
  assert.equal(newQuestions.length, 150);
  assert.deepEqual(getQuestionBankValidationErrors(), []);
  for (const [category, expected] of Object.entries(EXPECTED_QUESTION_COUNTS)) {
    assert.equal(newQuestions.filter((question) => question.category === category).length, expected);
  }
  for (const question of newQuestions) {
    if (question.category !== 'whoami') {
      assert.equal(question.options?.length, 4, `${question.id} should have four answer options`);
      assert.equal(new Set(question.options).size, question.options?.length);
      assert.ok(question.options?.includes(question.answer));
    }
  }
});

test('history category contains at least 40 questions with diverse formats', () => {
  const history = BUNDLED_LIBRARY.filter((q) => q.category === 'history');
  assert.ok(history.length >= 40, `Expected >=40 history questions, got ${history.length}`);
  const types = new Set(history.map((q) => q.type));
  assert.ok(types.has('mcq'), 'History should include mcq');
  assert.ok(types.has('true_false'), 'History should include true_false');
  assert.ok(types.has('fill_blank'), 'History should include fill_blank');
});

test('loadQuestionBatch paginates cleanly for large libraries', () => {
  const page1 = loadQuestionBatch(BUNDLED_LIBRARY, 0, 20);
  assert.equal(page1.items.length, 20);
  assert.equal(page1.hasMore, true);
  assert.equal(page1.total, BUNDLED_LIBRARY.length);

  const tail = loadQuestionBatch(BUNDLED_LIBRARY, BUNDLED_LIBRARY.length - 5, 20);
  assert.equal(tail.items.length, 5);
  assert.equal(tail.hasMore, false);
});

test('filterLibraryQuestions supports category, difficulty, type, and search filters', () => {
  const easyHistory = filterLibraryQuestions(BUNDLED_LIBRARY, {
    category: 'history',
    difficulty: 'easy',
  });
  assert.ok(easyHistory.length > 0);
  assert.ok(easyHistory.every((q) => q.category === 'history' && q.difficulty === 'easy'));

  const trueFalse = filterLibraryQuestions(BUNDLED_LIBRARY, { type: 'true_false' });
  assert.ok(trueFalse.length > 0);
  assert.ok(trueFalse.every((q) => q.type === 'true_false'));

  const custom = createCustomQuestion({
    category: 'general',
    difficulty: 'easy',
    type: 'mcq',
    prompt: 'ما هي عاصمة المملكة العربية السعودية؟',
    options: ['الرياض', 'جدة', 'الدمام', 'مكة'],
    correctIndex: 0,
    hint: 'في وسط المملكة',
    explanation: 'الرياض هي عاصمة المملكة العربية السعودية.',
  });
  const searched = filterLibraryQuestions([custom, ...BUNDLED_LIBRARY], { search: 'عاصمة المملكة' });
  assert.ok(searched.some((q) => q.id === custom.id));
});

test('drawNonRepeatingDeck protects against repeats and flags exhaustion', () => {
  const pool = BUNDLED_LIBRARY.slice(0, 6);
  const first = drawNonRepeatingDeck(pool, [], 4, () => 0.1);
  assert.equal(first.exhausted, false);
  assert.equal(first.deck.length, 4);

  const used = first.deck.map((q) => q.id);
  const second = drawNonRepeatingDeck(pool, used, 4, () => 0.1);
  assert.equal(second.exhausted, false);
  assert.equal(second.deck.length, 2);

  const allUsed = [...used, ...second.deck.map((q) => q.id)];
  const empty = drawNonRepeatingDeck(pool, allUsed, 4, () => 0.1);
  assert.equal(empty.exhausted, true);
  assert.equal(empty.deck.length, 0);
});

test('purchaseShopItem validates coins and updates inventory correctly', () => {
  const okRes = purchaseShopItem(120, DEFAULT_INVENTORY, 'extra_life');
  assert.equal(okRes.ok, true);
  assert.equal(okRes.coins, 30);
  assert.equal(okRes.inventory.extraLives, DEFAULT_INVENTORY.extraLives + 1);

  const failRes = purchaseShopItem(20, DEFAULT_INVENTORY, 'xp_boost');
  assert.equal(failRes.ok, false);
  assert.equal(failRes.coins, 20);
  assert.equal(failRes.inventory.xpBoosts, DEFAULT_INVENTORY.xpBoosts);
});

test('validateBackupPayload accepts valid payload and rejects corrupted objects', () => {
  assert.equal(
    validateBackupPayload({
      schema: 'mizan_al_aql_backup_v1',
      exportedAt: '2026-12-18T00:00:00Z',
      iqStats: DEFAULT_STATS,
      suiteStats: DEFAULT_SUITE_STATS,
      customQuestions: [],
      usedQuestionIds: [],
      voiceSettings: DEFAULT_VOICE_SETTINGS,
      muted: false,
      coachEnabled: true,
    }),
    true,
  );
  assert.equal(validateBackupPayload(null), false);
  assert.equal(validateBackupPayload({ schema: 'wrong' }), false);
  assert.equal(validateBackupPayload({ schema: 'mizan_al_aql_backup_v1', suiteStats: null }), false);
});

test('buildResultSpeechText produces motivational Arabic summary', () => {
  const high = buildResultSpeechText({
    sourceLabel: 'تحدي اليوم',
    correct: 5,
    total: 5,
    score: 1000,
  });
  assert.match(high, /تحدي اليوم/);
  assert.match(high, /5 من أصل 5/);
  assert.match(high, /1000 نقطة/);
  assert.match(high, /ما شاء الله/);

  const mid = buildResultSpeechText({
    sourceLabel: 'المكتبة',
    correct: 3,
    total: 5,
    score: 450,
  });
  assert.match(mid, /أحسنت/);
});

test('Who Am I bank has 65 unique items with required subcategory counts and 3 clues each', () => {
  const whoItems = BUNDLED_LIBRARY.filter((q) => q.category === 'whoami');
  assert.equal(whoItems.length, 65, `Expected exactly 65 whoami items, got ${whoItems.length}`);

  const ids = new Set(whoItems.map((q) => q.id));
  assert.equal(ids.size, 65, 'All 65 whoami IDs must be unique');
  for (let i = 1; i <= 50; i += 1) {
    const expectedId = `who_${String(i).padStart(3, '0')}`;
    assert.ok(ids.has(expectedId), `Missing expected id ${expectedId}`);
  }
  for (let i = 1; i <= 15; i += 1) {
    const expectedId = `whoAmI_${String(i).padStart(3, '0')}`;
    assert.ok(ids.has(expectedId), `Missing expected id ${expectedId}`);
  }

  const expectedCounts: Record<string, number> = {
    historical: 18,
    professions: 13,
    animals: 13,
    places: 11,
    objects: 10,
  };
  const actualCounts: Record<string, number> = {};
  for (const q of whoItems) {
    assert.ok(q.subCategory, `Missing subCategory on ${q.id}`);
    actualCounts[q.subCategory] = (actualCounts[q.subCategory] ?? 0) + 1;
    assert.equal(q.clues?.length, 3, `Expected exactly 3 progressive clues on ${q.id}`);
    for (const clue of q.clues ?? []) {
      assert.ok(clue.trim().length > 0, `Empty clue on ${q.id}`);
    }
    assert.ok(q.answerText && q.answerText.trim().length > 0, `Missing answerText on ${q.id}`);
    assert.equal(
      q.answerText,
      q.options[q.correctIndex],
      `answerText must match options[correctIndex] on ${q.id}`,
    );
    assert.equal(new Set(q.options).size, 4, `Options must be 4 distinct strings on ${q.id}`);
  }

  for (const sub of WHOAMI_SUBCATEGORIES) {
    assert.equal(
      actualCounts[sub.id],
      expectedCounts[sub.id],
      `Subcategory ${sub.id} expected ${expectedCounts[sub.id]}, got ${actualCounts[sub.id]}`,
    );
  }
});

test('pickWhoAmIDiverseQuestions selects randomly from subcategories first and guarantees 5 distinct subcategories per 5-item round', () => {
  const whoItems = BUNDLED_LIBRARY.filter((q) => q.category === 'whoami');
  const seededRng = (seed: number) => {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 0x100000000;
    };
  };

  for (const seed of [1, 7, 42, 99]) {
    const round = pickWhoAmIDiverseQuestions(whoItems, {
      count: 5,
      subCategory: 'all',
      rng: seededRng(seed),
    });
    assert.equal(round.length, 5);
    const subs = new Set(round.map((q) => q.subCategory));
    assert.equal(
      subs.size,
      5,
      `Expected all 5 distinct subcategories in round (seed ${seed}), got ${Array.from(subs).join(', ')}`,
    );
  }

  // Respects specific subcategory filter
  const animalsOnly = pickWhoAmIDiverseQuestions(whoItems, {
    count: 5,
    subCategory: 'animals',
    rng: seededRng(13),
  });
  assert.equal(animalsOnly.length, 5);
  assert.ok(animalsOnly.every((q) => q.subCategory === 'animals'));

  // Respects excludeIds to avoid repeats
  const firstRound = pickWhoAmIDiverseQuestions(whoItems, {
    count: 5,
    subCategory: 'all',
    rng: seededRng(21),
  });
  const firstIds = firstRound.map((q) => q.id);
  const secondRound = pickWhoAmIDiverseQuestions(whoItems, {
    count: 5,
    subCategory: 'all',
    excludeIds: firstIds,
    rng: seededRng(22),
  });
  assert.ok(secondRound.every((q) => !firstIds.includes(q.id)));
});
