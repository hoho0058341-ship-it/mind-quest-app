import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SUITE_STATS,
  buildDailyChallenge,
  checkBalancePuzzle,
  checkCodeLockPuzzle,
  checkSymmetryGrid,
  computeDailyStreak,
  computePlayerLevel,
  evaluateAchievements,
  getGearTargetDirection,
  getSymmetrySolutionKeys,
  getWhoAmICluePoints,
  getWhoAmIFirstLetterHint,
  isWhoAmIGuessCorrect,
  normalizeArabic,
} from './suite';
import { INTERACTIVE_PUZZLES, PRACTICAL_THEORETICAL_BANK } from './interactive';
import { WHO_AM_I_BANK } from './whoami';
import { BADGE_DEFS } from './iqProfile';

test('WHO_AM_I_BANK integrity across all 3 difficulty levels', () => {
  const ids = new Set<string>();
  const difficulties = new Set<string>();
  for (const item of WHO_AM_I_BANK) {
    assert.equal(ids.has(item.id), false, `Duplicate id ${item.id}`);
    ids.add(item.id);
    difficulties.add(item.difficulty);
    assert.equal(item.clues.length, 4);
    assert.equal(item.options.length, 4);
    assert.ok(item.correctIndex >= 0 && item.correctIndex <= 3);
    assert.equal(isWhoAmIGuessCorrect(item, item.answer), true);
  }
  assert.deepEqual([...difficulties].sort(), ['easy', 'hard', 'medium']);
});

test('Arabic normalizer and Who Am I matching handle hamza, ta marbuta, and leading Al', () => {
  assert.equal(normalizeArabic('  الخَريطةُ! '), 'الخريطه');
  assert.equal(normalizeArabic('أكسجين'), normalizeArabic('اكسجين'));

  const mirror = WHO_AM_I_BANK.find((i) => i.id === 'w6')!;
  assert.equal(isWhoAmIGuessCorrect(mirror, 'مراة'), true);
  assert.equal(isWhoAmIGuessCorrect(mirror, 'المرآة'), true);
  assert.equal(isWhoAmIGuessCorrect(mirror, 'شمس'), false);

  assert.equal(getWhoAmICluePoints(1), 350);
  assert.equal(getWhoAmICluePoints(2), 240);
  assert.equal(getWhoAmICluePoints(3), 140);
  assert.ok(getWhoAmIFirstLetterHint('الخريطة').startsWith('خ...'));
});

test('Interactive puzzle bank evaluators verify balance, code lock, symmetry, and gears', () => {
  // Balance scale bal1: left 10+5=15, rightFixed=7, available=[2,3,5,6,4]
  const bal1 = INTERACTIVE_PUZZLES.find((p) => p.id === 'bal1');
  assert.ok(bal1 && bal1.kind === 'balance');
  const balanced = checkBalancePuzzle(bal1, [1, 2]); // 3 + 5 = 8; 7 + 8 = 15
  assert.equal(balanced.isBalanced, true);
  assert.equal(balanced.leftSum, 15);
  assert.equal(balanced.rightSum, 15);
  const unbalanced = checkBalancePuzzle(bal1, [0]); // 7 + 2 = 9
  assert.equal(unbalanced.isBalanced, false);
  assert.equal(unbalanced.diff, 6);

  // Code lock lock1: [0, 4, 2]
  const lock1 = INTERACTIVE_PUZZLES.find((p) => p.id === 'lock1');
  assert.ok(lock1 && lock1.kind === 'codelock');
  assert.equal(checkCodeLockPuzzle(lock1, [0, 4, 2]), true);
  assert.equal(checkCodeLockPuzzle(lock1, [2, 4, 0]), false);

  // Symmetry sym1
  const sym1 = INTERACTIVE_PUZZLES.find((p) => p.id === 'sym1');
  assert.ok(sym1 && sym1.kind === 'symmetry');
  const expectedKeys = getSymmetrySolutionKeys(sym1);
  assert.equal(checkSymmetryGrid(sym1, expectedKeys).isCorrect, true);
  assert.equal(checkSymmetryGrid(sym1, expectedKeys.slice(1)).missingCount, 1);

  // Gears gear1: 4 gears, first cw -> target index 3 (4th gear) is ccw
  const gear1 = INTERACTIVE_PUZZLES.find((p) => p.id === 'gear1');
  assert.ok(gear1 && gear1.kind === 'gears');
  assert.equal(getGearTargetDirection(gear1), 'ccw');

  // Verify practical & theoretical questions
  assert.ok(PRACTICAL_THEORETICAL_BANK.length >= 8);
  for (const q of PRACTICAL_THEORETICAL_BANK) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
  }
});

test('Daily challenge is deterministic per date and streak calculates consecutive days', () => {
  const dayA1 = buildDailyChallenge('2026-12-18');
  const dayA2 = buildDailyChallenge('2026-12-18');
  const dayB = buildDailyChallenge('2026-12-19');

  assert.equal(dayA1.length, 5);
  assert.deepEqual(
    dayA1.map((x) => `${x.type}:${x.data.id}`),
    dayA2.map((x) => `${x.type}:${x.data.id}`),
  );
  assert.notDeepEqual(
    dayA1.map((x) => `${x.type}:${x.data.id}`),
    dayB.map((x) => `${x.type}:${x.data.id}`),
  );
  const excludedIds = dayA1.map((item) => item.data.id);
  const withoutUsedQuestions = buildDailyChallenge('2026-12-18', excludedIds);
  assert.ok(withoutUsedQuestions.every((item) => !excludedIds.includes(item.data.id)));

  assert.equal(computeDailyStreak(['2026-12-16', '2026-12-17', '2026-12-18'], '2026-12-18'), 3);
  assert.equal(computeDailyStreak(['2026-12-16', '2026-12-17'], '2026-12-18'), 2);
  assert.equal(computeDailyStreak(['2026-12-10'], '2026-12-18'), 0);
});

test('XP leveling and achievement evaluation work accurately', () => {
  assert.ok(BADGE_DEFS.length >= 10);
  const lvl1 = computePlayerLevel(120);
  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.progressPercent, 40);

  const lvl3 = computePlayerLevel(1200);
  assert.equal(lvl3.level, 3);

  const unlocked = evaluateAchievements(
    {
      ...DEFAULT_SUITE_STATS,
      totalSolved: 5,
      bestStreakOverall: 6,
      whoAmIFirstClueWins: 2,
      interactiveSolved: 4,
      dailyCompletedDates: ['2026-12-18'],
    },
    126,
  );
  assert.ok(unlocked.includes('first_run'));
  assert.ok(unlocked.includes('streak_5'));
  assert.ok(unlocked.includes('hawk_eye'));
  assert.ok(unlocked.includes('daily_champion'));
  assert.ok(unlocked.includes('logic_king'));
});
