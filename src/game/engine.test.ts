import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STATS,
  buildCategoryBreakdown,
  buildSessionDeck,
  calculateQuestionPoints,
  createRng,
  createRunSummary,
  estimateIQScore,
  formatSecondsArabic,
  getEliminatedOptionIndices,
  getIQTier,
  mergePersistedStats,
} from './engine';
import { QUESTION_BANK } from './questions';
import type { AnswerRecord, GameModeId, IQQuestion } from './types';

test('question bank integrity: unique IDs, 4 options, valid visual payloads', () => {
  const ids = new Set<string>();
  for (const q of QUESTION_BANK) {
    assert.equal(ids.has(q.id), false, `Duplicate question id: ${q.id}`);
    ids.add(q.id);
    assert.equal(q.options.length, 4, `Question ${q.id} must have 4 options`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `Invalid correctIndex on ${q.id}`);
    assert.ok(q.hint.length > 5, `Missing hint on ${q.id}`);
    assert.ok(q.explanation.length > 5, `Missing explanation on ${q.id}`);

    if (q.category === 'patterns') {
      assert.equal(q.matrix.length, 9, `Pattern ${q.id} matrix must have 9 slots`);
      assert.equal(q.matrix[8], null, `Pattern ${q.id} bottom-last slot must be null`);
      assert.equal(q.optionCells.length, 4, `Pattern ${q.id} must have 4 option cells`);
    }

    if (q.category === 'spatial' && (q.spatial.kind === 'rotate' || q.spatial.kind === 'mirror')) {
      assert.equal(q.spatial.options.length, 4, `Spatial ${q.id} must have 4 visual options`);
    }
  }
});

test('buildSessionDeck builds balanced decks across all 4 categories for every mode', () => {
  const modes: { id: GameModeId; expected: number }[] = [
    { id: 'quick', expected: 8 },
    { id: 'full', expected: 16 },
    { id: 'expert', expected: 12 },
  ];

  for (const mode of modes) {
    const deck = buildSessionDeck(mode.id, QUESTION_BANK, createRng(42));
    assert.equal(deck.length, mode.expected, `Mode ${mode.id} length mismatch`);

    const uniqueIds = new Set(deck.map((q) => q.id));
    assert.equal(uniqueIds.size, deck.length, `Mode ${mode.id} has duplicate questions`);

    const counts: Record<string, number> = {};
    for (const q of deck) {
      counts[q.category] = (counts[q.category] ?? 0) + 1;
      if (mode.id === 'expert') {
        assert.notEqual(q.difficulty, 'easy', 'Expert mode should exclude easy questions');
      }
    }

    const perCat = mode.expected / 4;
    assert.equal(counts.patterns, perCat);
    assert.equal(counts.numbers, perCat);
    assert.equal(counts.logic, perCat);
    assert.equal(counts.spatial, perCat);
  }
});

test('calculateQuestionPoints handles correctness, speed, streak, and hint penalty', () => {
  const wrong = calculateQuestionPoints({
    difficulty: 'hard',
    isCorrect: false,
    timeSpent: 3,
    timeLimit: 30,
    streakBefore: 4,
    usedHint: false,
  });
  assert.equal(wrong, 0);

  const fastNoHint = calculateQuestionPoints({
    difficulty: 'medium',
    isCorrect: true,
    timeSpent: 0,
    timeLimit: 30,
    streakBefore: 2,
    usedHint: false,
  });
  // 150 + 60 + 40 = 250
  assert.equal(fastNoHint, 250);

  const slowWithHint = calculateQuestionPoints({
    difficulty: 'easy',
    isCorrect: true,
    timeSpent: 30,
    timeLimit: 30,
    streakBefore: 0,
    usedHint: true,
  });
  // 100 + 0 + 0 - 35 = 65
  assert.equal(slowWithHint, 65);
});

test('getEliminatedOptionIndices eliminates exactly 2 wrong options and preserves correct answer', () => {
  const rng = createRng(99);
  for (const q of QUESTION_BANK) {
    const eliminated = getEliminatedOptionIndices(q, rng);
    assert.equal(eliminated.length, 2);
    assert.equal(new Set(eliminated).size, 2);
    assert.equal(eliminated.includes(q.correctIndex), false);
  }
});

test('IQ estimation, tiers, breakdown, and history merging behave accurately', () => {
  const sampleQuestion: IQQuestion = QUESTION_BANK[0];
  const allCorrect: AnswerRecord[] = ['patterns', 'numbers', 'logic', 'spatial'].map((cat, idx) => ({
    questionId: `q${idx}`,
    category: cat as AnswerRecord['category'],
    difficulty: idx % 2 === 0 ? 'medium' : 'hard',
    selectedIndex: sampleQuestion.correctIndex,
    correctIndex: sampleQuestion.correctIndex,
    isCorrect: true,
    timeSpent: 5,
    timeLimit: 30,
    usedHint: false,
    pointsEarned: 200,
  }));

  const allWrong: AnswerRecord[] = allCorrect.map((r) => ({
    ...r,
    isCorrect: false,
    selectedIndex: (r.correctIndex + 1) % 4,
    pointsEarned: 0,
  }));

  const highIQ = estimateIQScore(allCorrect, 'expert');
  const lowIQ = estimateIQScore(allWrong, 'quick');
  assert.ok(highIQ >= 130 && highIQ <= 145, `Expected high IQ in [130, 145], got ${highIQ}`);
  assert.ok(lowIQ >= 72 && lowIQ <= 80, `Expected low IQ in [72, 80], got ${lowIQ}`);
  assert.equal(getIQTier(highIQ).label, 'قدرات استثنائية');
  assert.equal(getIQTier(lowIQ).label, 'بداية واعدة');

  const breakdown = buildCategoryBreakdown([
    ...allCorrect.slice(0, 2),
    ...allWrong.slice(2, 4),
  ]);
  assert.equal(breakdown.length, 4);
  assert.equal(breakdown.find((b) => b.category === 'patterns')?.accuracy, 100);
  assert.equal(breakdown.find((b) => b.category === 'logic')?.accuracy, 0);

  const summary = createRunSummary({
    modeId: 'quick',
    records: allCorrect,
    hintsUsed: 1,
    eliminationsUsed: 1,
    extraTimesUsed: 0,
    now: new Date('2026-12-18T12:00:00Z'),
  });
  assert.equal(summary.correctCount, 4);
  assert.equal(summary.bestStreak, 4);
  assert.equal(summary.totalScore, 800);

  let stats = DEFAULT_STATS;
  for (let i = 0; i < 8; i++) {
    stats = mergePersistedStats(stats, { ...summary, id: `r${i}`, totalScore: 100 + i * 50 });
  }
  assert.equal(stats.gamesPlayed, 8);
  assert.equal(stats.history.length, 6);
  assert.equal(stats.bestScore, 450);
  assert.equal(formatSecondsArabic(75), '1:15 د');
  assert.equal(formatSecondsArabic(24), '24 ث');
});
