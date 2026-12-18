import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blendDomainScores,
  buildIQProfileReport,
  buildShareLinks,
  buildShareText,
  computeAbilityIndex,
  evaluateAllBadges,
  getNextDailyCountdown,
} from './iqProfile';
import { QUESTION_BANK } from './questions';
import { PRACTICAL_THEORETICAL_BANK } from './interactive';
import { WHO_AM_I_BANK } from './whoami';

test('expanded culturally appropriate Arabic banks meet +20 new question target', () => {
  assert.ok(QUESTION_BANK.length >= 32, `Expected >= 32 IQ questions, got ${QUESTION_BANK.length}`);
  assert.ok(PRACTICAL_THEORETICAL_BANK.length >= 18, `Expected >= 18 practical/theoretical, got ${PRACTICAL_THEORETICAL_BANK.length}`);
  assert.ok(WHO_AM_I_BANK.length >= 27, `Expected >= 27 Who Am I riddles, got ${WHO_AM_I_BANK.length}`);
});

test('computeAbilityIndex and buildIQProfileReport reflect accuracy, speed, and difficulty', () => {
  const easyIndex = computeAbilityIndex({ accuracy: 80, speedScore: 70, difficulty: 'easy' });
  const hardIndex = computeAbilityIndex({ accuracy: 80, speedScore: 70, difficulty: 'hard' });
  assert.ok(hardIndex > easyIndex, 'Harder difficulty should yield higher ability index');
  assert.ok(hardIndex <= 145 && easyIndex >= 72);

  const report = buildIQProfileReport({
    sourceLabel: 'اختبار الذكاء',
    correctCount: 7,
    totalCount: 8,
    avgTimeSeconds: 8,
    timeLimitSeconds: 30,
    difficulty: 'hard',
    score: 1420,
    domainOverrides: { logic: 92, memory: 64 },
  });

  assert.equal(report.accuracy, 88);
  assert.equal(report.domains.logic, 92);
  assert.equal(report.domains.memory, 64);
  assert.equal(report.strongestDomain, 'المنطق');

  const blended = blendDomainScores(
    { logic: 50, speed: 50, memory: 50, knowledge: 50 },
    { logic: 100 },
  );
  assert.equal(blended.logic, 70);
  assert.equal(blended.speed, 50);
});

test('evaluateAllBadges unlocks quick_wit, logic_king, hawk_eye, and steel_memory accurately', () => {
  const badges = evaluateAllBadges({
    existing: [],
    totalSolved: 22,
    bestStreak: 6,
    whoAmIFirstClueWins: 2,
    interactiveSolved: 4,
    dailyCount: 1,
    maxMemoryLevel: 5,
    fastestSpeedScore: 84,
    bestAccuracyLogic: 90,
  });

  assert.ok(badges.includes('quick_wit'));
  assert.ok(badges.includes('logic_king'));
  assert.ok(badges.includes('hawk_eye'));
  assert.ok(badges.includes('steel_memory'));
  assert.ok(badges.includes('daily_champion'));
  assert.ok(badges.includes('streak_5'));
  assert.ok(badges.includes('general_scholar'));
});

test('daily countdown and share links build valid outputs', () => {
  const sampleDate = new Date(2026, 11, 18, 22, 30, 15);
  const cd = getNextDailyCountdown(sampleDate);
  assert.equal(cd.hours, 1);
  assert.equal(cd.minutes, 29);
  assert.equal(cd.seconds, 45);
  assert.equal(cd.formatted, '01:29:45');

  const report = buildIQProfileReport({
    sourceLabel: 'تحدي اليوم',
    correctCount: 5,
    totalCount: 5,
    avgTimeSeconds: 6,
    timeLimitSeconds: 30,
    difficulty: 'medium',
    score: 980,
  });
  const text = buildShareText(report, 3);
  assert.ok(text.includes('ميزان العقل'));
  assert.ok(text.includes('المنطق'));

  const links = buildShareLinks(text);
  assert.ok(links.whatsapp.startsWith('https://wa.me/?text='));
  assert.ok(links.twitter.startsWith('https://twitter.com/intent/tweet?text='));
  assert.ok(links.facebook.startsWith('https://www.facebook.com/sharer/sharer.php'));
});
