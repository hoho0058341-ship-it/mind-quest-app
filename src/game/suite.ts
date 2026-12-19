import { QUESTION_BANK } from './questions';
import { createRng, shuffleArray } from './engine';
import {
  INTERACTIVE_PUZZLES,
  PRACTICAL_THEORETICAL_BANK,
  type BalancePuzzle,
  type CodeLockPuzzle,
  type GearsPuzzle,
  type InteractivePuzzle,
  type PracticalTheoreticalQuestion,
  type SymmetryPuzzle,
} from './interactive';
import { DEFAULT_INVENTORY, type Inventory } from './gamification';
import { BADGE_DEFS, evaluateAllBadges, type DomainScores } from './iqProfile';
import { WHO_AM_I_BANK, type WhoAmIItem } from './whoami';
import type { Difficulty, IQQuestion } from './types';

export const SUITE_STORAGE_KEY = 'mizan_al_aql_suite_v2';

export { BADGE_DEFS as ACHIEVEMENTS };

export interface MistakeEntry {
  id: string;
  source: 'iq' | 'practical' | 'whoami';
  prompt: string;
  correctAnswer: string;
  explanation: string;
  addedAt: string;
}

export interface SuiteStats {
  totalXP: number;
  totalSolved: number;
  interactiveSolved: number;
  whoAmIFirstClueWins: number;
  whoAmIGamesPlayed: number;
  whoAmIBestScore: number;
  bestStreakOverall: number;
  dailyCompletedDates: string[];
  dailyStreak: number;
  survivalBestScore: number;
  blitzBestSolved: number;
  maxMemoryLevel: number;
  fastestSpeedScore: number;
  bestAccuracyLogic: number;
  domainScores: DomainScores;
  coins: number;
  inventory: Inventory;
  unlockedAchievements: string[];
  mistakes: MistakeEntry[];
}

export const DEFAULT_DOMAIN_SCORES: DomainScores = {
  logic: 60,
  speed: 60,
  memory: 60,
  knowledge: 60,
};

export const DEFAULT_SUITE_STATS: SuiteStats = {
  totalXP: 0,
  totalSolved: 0,
  interactiveSolved: 0,
  whoAmIFirstClueWins: 0,
  whoAmIGamesPlayed: 0,
  whoAmIBestScore: 0,
  bestStreakOverall: 0,
  dailyCompletedDates: [],
  dailyStreak: 0,
  survivalBestScore: 0,
  blitzBestSolved: 0,
  maxMemoryLevel: 0,
  fastestSpeedScore: 0,
  bestAccuracyLogic: 0,
  domainScores: { ...DEFAULT_DOMAIN_SCORES },
  coins: 120,
  inventory: { ...DEFAULT_INVENTORY },
  unlockedAchievements: [],
  mistakes: [],
};

// ======================== ARABIC NORMALIZER ========================

export function normalizeArabic(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[.,،؛:!?؟"'«»()\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingAl(text: string): string {
  return text.startsWith('ال') && text.length > 3 ? text.slice(2) : text;
}

export function isWhoAmIGuessCorrect(item: WhoAmIItem, guess: string): boolean {
  const normGuess = normalizeArabic(guess);
  if (!normGuess) return false;

  const candidates = [item.answer, ...item.aliases].map(normalizeArabic);
  for (const c of candidates) {
    if (normGuess === c) return true;
    if (stripLeadingAl(normGuess) === stripLeadingAl(c)) return true;
  }
  return false;
}

export function getWhoAmICluePoints(cluesRevealed: number): number {
  if (cluesRevealed <= 1) return 350;
  if (cluesRevealed === 2) return 240;
  return 140;
}

export function getWhoAmIFirstLetterHint(answer: string): string {
  const trimmed = answer.trim();
  const clean = trimmed.startsWith('ال') && trimmed.length > 3 ? trimmed.slice(2) : trimmed;
  return `${clean.charAt(0)}... (${clean.length} حروف بدون «ال»)`;
}

export function pickWhoAmIDeck(
  difficulty: Difficulty,
  count = 5,
  rng: () => number = Math.random,
): WhoAmIItem[] {
  const exact = shuffleArray(
    WHO_AM_I_BANK.filter((i) => i.difficulty === difficulty),
    rng,
  );
  if (exact.length >= count) return exact.slice(0, count);
  const rest = shuffleArray(
    WHO_AM_I_BANK.filter((i) => i.difficulty !== difficulty),
    rng,
  );
  return [...exact, ...rest].slice(0, count);
}

// ======================== INTERACTIVE EVALUATORS ========================

export function checkBalancePuzzle(
  puzzle: BalancePuzzle,
  selectedWeightIndices: readonly number[],
): { leftSum: number; rightSum: number; isBalanced: boolean; diff: number } {
  const leftSum = puzzle.leftWeights.reduce((a, b) => a + b, 0);
  const added = selectedWeightIndices.reduce((sum, idx) => sum + (puzzle.availableWeights[idx] ?? 0), 0);
  const fixedSum = puzzle.rightFixed.reduce((a, b) => a + b, 0);
  const rightSum = fixedSum + added;
  return {
    leftSum,
    rightSum,
    isBalanced: leftSum === rightSum,
    diff: leftSum - rightSum,
  };
}

export function checkCodeLockPuzzle(
  puzzle: CodeLockPuzzle,
  guess: [number, number, number],
): boolean {
  return (
    guess[0] === puzzle.solution[0] &&
    guess[1] === puzzle.solution[1] &&
    guess[2] === puzzle.solution[2]
  );
}

export function getSymmetrySolutionKeys(puzzle: SymmetryPuzzle): string[] {
  const n = puzzle.gridSize;
  return puzzle.lockedLeft.map(([r, c]) => `${r},${n - 1 - c}`).sort();
}

export function checkSymmetryGrid(
  puzzle: SymmetryPuzzle,
  selectedRightKeys: readonly string[],
): { isCorrect: boolean; missingCount: number; extraCount: number } {
  const expected = new Set(getSymmetrySolutionKeys(puzzle));
  const actual = new Set(selectedRightKeys);
  let missingCount = 0;
  let extraCount = 0;
  for (const key of expected) {
    if (!actual.has(key)) missingCount += 1;
  }
  for (const key of actual) {
    if (!expected.has(key)) extraCount += 1;
  }
  return {
    isCorrect: missingCount === 0 && extraCount === 0,
    missingCount,
    extraCount,
  };
}

export function getGearTargetDirection(puzzle: GearsPuzzle): 'cw' | 'ccw' {
  const isSameAsFirst = puzzle.targetGearIndex % 2 === 0;
  if (isSameAsFirst) return puzzle.firstDirection;
  return puzzle.firstDirection === 'cw' ? 'ccw' : 'cw';
}

export function pickInteractiveDeck(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): InteractivePuzzle[] {
  const exact = shuffleArray(
    INTERACTIVE_PUZZLES.filter((p) => p.difficulty === difficulty),
    rng,
  );
  const others = shuffleArray(
    INTERACTIVE_PUZZLES.filter((p) => p.difficulty !== difficulty),
    rng,
  );
  return [...exact, ...others];
}

export function pickPracticalDeck(
  difficulty: Difficulty,
  subFilter: 'all' | 'practical' | 'theoretical' = 'all',
  rng: () => number = Math.random,
): PracticalTheoreticalQuestion[] {
  const filtered =
    subFilter === 'all'
      ? PRACTICAL_THEORETICAL_BANK
      : PRACTICAL_THEORETICAL_BANK.filter((q) => q.subType === subFilter);
  const exact = shuffleArray(
    filtered.filter((q) => q.difficulty === difficulty),
    rng,
  );
  const others = shuffleArray(
    filtered.filter((q) => q.difficulty !== difficulty),
    rng,
  );
  return [...exact, ...others];
}

// ======================== DAILY CHALLENGE ========================

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dateKeyToSeed(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export type DailyChallengeItem =
  | { type: 'iq'; data: IQQuestion }
  | { type: 'practical'; data: PracticalTheoreticalQuestion }
  | { type: 'whoami'; data: WhoAmIItem }
  | { type: 'interactive'; data: InteractivePuzzle };

export function buildDailyChallenge(
  dateKey: string = getTodayDateKey(),
  excludedIds: readonly string[] = [],
): DailyChallengeItem[] {
  const rng = createRng(dateKeyToSeed(dateKey));
  const excluded = new Set(excludedIds);
  const iqPick = shuffleArray(QUESTION_BANK.filter((item) => !excluded.has(item.id)), rng);
  const prPick = shuffleArray(PRACTICAL_THEORETICAL_BANK.filter((item) => !excluded.has(item.id)), rng);
  const whoPick = shuffleArray(WHO_AM_I_BANK.filter((item) => !excluded.has(item.id)), rng);
  const intPick = shuffleArray(INTERACTIVE_PUZZLES.filter((item) => !excluded.has(item.id)), rng);

  return [
    ...(iqPick[0] ? [{ type: 'iq' as const, data: iqPick[0] }] : []),
    ...(prPick[0] ? [{ type: 'practical' as const, data: prPick[0] }] : []),
    ...(intPick[0] ? [{ type: 'interactive' as const, data: intPick[0] }] : []),
    ...(whoPick[0] ? [{ type: 'whoami' as const, data: whoPick[0] }] : []),
    ...(iqPick[1] ? [{ type: 'iq' as const, data: iqPick[1] }] : []),
  ];
}

export function computeDailyStreak(completedDates: readonly string[], todayKey: string): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);
  const cursor = new Date(`${todayKey}T12:00:00`);
  if (!set.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (true) {
    const key = getTodayDateKey(cursor);
    if (!set.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// ======================== XP LEVELS & ACHIEVEMENTS ========================

export function computePlayerLevel(xp: number): {
  level: number;
  title: string;
  currentLevelXP: number;
  nextLevelXP: number;
  progressPercent: number;
} {
  const tiers = [
    { level: 1, title: 'مبتدئ الفضول', min: 0, max: 300 },
    { level: 2, title: 'ممارس التحليل', min: 300, max: 800 },
    { level: 3, title: 'مفكر منطقي', min: 800, max: 1600 },
    { level: 4, title: 'محلل استراتيجي', min: 1600, max: 2800 },
    { level: 5, title: 'خبير الأنماط', min: 2800, max: 4500 },
    { level: 6, title: 'عبقري ميزان العقل', min: 4500, max: 7000 },
  ];
  const tier = tiers.find((t) => xp < t.max) ?? tiers[tiers.length - 1];
  const span = Math.max(1, tier.max - tier.min);
  const within = Math.max(0, Math.min(span, xp - tier.min));
  return {
    level: tier.level,
    title: tier.title,
    currentLevelXP: xp,
    nextLevelXP: tier.max,
    progressPercent: Math.round((within / span) * 100),
  };
}

export function evaluateAchievements(
  stats: SuiteStats,
  _bestIQ = 0,
): string[] {
  return evaluateAllBadges({
    existing: stats.unlockedAchievements,
    totalSolved: stats.totalSolved,
    bestStreak: stats.bestStreakOverall,
    whoAmIFirstClueWins: stats.whoAmIFirstClueWins,
    interactiveSolved: stats.interactiveSolved,
    dailyCount: stats.dailyCompletedDates.length,
    maxMemoryLevel: stats.maxMemoryLevel,
    fastestSpeedScore: stats.fastestSpeedScore,
    bestAccuracyLogic: Math.max(stats.bestAccuracyLogic, _bestIQ >= 120 ? 85 : 0),
  });
}

// ======================== PERSISTENCE ========================

export function loadSuiteStats(): SuiteStats {
  try {
    const raw = window.localStorage.getItem(SUITE_STORAGE_KEY);
    if (!raw) return DEFAULT_SUITE_STATS;
    const p = JSON.parse(raw) as Partial<SuiteStats>;
    if (!p || typeof p !== 'object') return DEFAULT_SUITE_STATS;
    const dailyDates = Array.isArray(p.dailyCompletedDates) ? p.dailyCompletedDates : [];
    return {
      totalXP: typeof p.totalXP === 'number' ? p.totalXP : 0,
      totalSolved: typeof p.totalSolved === 'number' ? p.totalSolved : 0,
      interactiveSolved: typeof p.interactiveSolved === 'number' ? p.interactiveSolved : 0,
      whoAmIFirstClueWins: typeof p.whoAmIFirstClueWins === 'number' ? p.whoAmIFirstClueWins : 0,
      whoAmIGamesPlayed: typeof p.whoAmIGamesPlayed === 'number' ? p.whoAmIGamesPlayed : 0,
      whoAmIBestScore: typeof p.whoAmIBestScore === 'number' ? p.whoAmIBestScore : 0,
      bestStreakOverall: typeof p.bestStreakOverall === 'number' ? p.bestStreakOverall : 0,
      dailyCompletedDates: dailyDates,
      dailyStreak: computeDailyStreak(dailyDates, getTodayDateKey()),
      survivalBestScore: typeof p.survivalBestScore === 'number' ? p.survivalBestScore : 0,
      blitzBestSolved: typeof p.blitzBestSolved === 'number' ? p.blitzBestSolved : 0,
      maxMemoryLevel: typeof p.maxMemoryLevel === 'number' ? p.maxMemoryLevel : 0,
      fastestSpeedScore: typeof p.fastestSpeedScore === 'number' ? p.fastestSpeedScore : 0,
      bestAccuracyLogic: typeof p.bestAccuracyLogic === 'number' ? p.bestAccuracyLogic : 0,
      domainScores:
        p.domainScores && typeof p.domainScores === 'object'
          ? {
              logic: typeof p.domainScores.logic === 'number' ? p.domainScores.logic : 60,
              speed: typeof p.domainScores.speed === 'number' ? p.domainScores.speed : 60,
              memory: typeof p.domainScores.memory === 'number' ? p.domainScores.memory : 60,
              knowledge: typeof p.domainScores.knowledge === 'number' ? p.domainScores.knowledge : 60,
            }
          : { ...DEFAULT_DOMAIN_SCORES },
      coins: typeof p.coins === 'number' ? Math.max(0, Math.round(p.coins)) : 120,
      inventory:
        p.inventory && typeof p.inventory === 'object'
          ? {
              hints: typeof p.inventory.hints === 'number' ? Math.max(0, p.inventory.hints) : DEFAULT_INVENTORY.hints,
              extraLives: typeof p.inventory.extraLives === 'number' ? Math.max(0, p.inventory.extraLives) : DEFAULT_INVENTORY.extraLives,
              eliminations: typeof p.inventory.eliminations === 'number' ? Math.max(0, p.inventory.eliminations) : DEFAULT_INVENTORY.eliminations,
              xpBoosts: typeof p.inventory.xpBoosts === 'number' ? Math.max(0, p.inventory.xpBoosts) : DEFAULT_INVENTORY.xpBoosts,
            }
          : { ...DEFAULT_INVENTORY },
      unlockedAchievements: Array.isArray(p.unlockedAchievements) ? p.unlockedAchievements : [],
      mistakes: Array.isArray(p.mistakes) ? p.mistakes.slice(0, 20) : [],
    };
  } catch {
    return DEFAULT_SUITE_STATS;
  }
}

export function saveSuiteStats(stats: SuiteStats): void {
  try {
    window.localStorage.setItem(SUITE_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}
