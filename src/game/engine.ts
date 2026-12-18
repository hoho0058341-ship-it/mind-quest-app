import { CATEGORY_LABELS, GAME_MODES, QUESTION_BANK } from './questions';
import type {
  AnswerRecord,
  CategoryBreakdown,
  Difficulty,
  GameModeId,
  GameRunSummary,
  IQQuestion,
  PersistedStats,
  QuestionCategory,
} from './types';

export const STORAGE_KEY = 'mizan_al_aql_stats_v1';

export const DEFAULT_STATS: PersistedStats = {
  bestIQ: 0,
  bestScore: 0,
  gamesPlayed: 0,
  history: [],
};

const DIFFICULTY_BASE_POINTS: Record<Difficulty, number> = {
  easy: 100,
  medium: 150,
  hard: 220,
};

const DIFFICULTY_WEIGHT: Record<Difficulty, number> = {
  easy: 1.0,
  medium: 1.35,
  hard: 1.75,
};

export function getModeConfig(modeId: GameModeId) {
  return GAME_MODES.find((m) => m.id === modeId) ?? GAME_MODES[0];
}

/** Deterministic PRNG (Mulberry32) so tests can inject a seed. */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects a balanced deck across all 4 cognitive categories and orders questions
 * from approachable to challenging so the opening feels inviting.
 */
export function buildSessionDeck(
  modeId: GameModeId,
  pool: readonly IQQuestion[] = QUESTION_BANK,
  rng: () => number = Math.random,
  difficultyFilter: 'all' | Difficulty = 'all',
): IQQuestion[] {
  const config = getModeConfig(modeId);
  const categories: QuestionCategory[] = ['patterns', 'numbers', 'logic', 'spatial'];
  const perCategory = Math.floor(config.questionCount / categories.length);
  const selected: IQQuestion[] = [];

  for (const cat of categories) {
    let candidates = pool.filter((q) => q.category === cat);
    if (modeId === 'expert') {
      // Prioritize medium and hard questions
      const hardAndMed = candidates.filter((q) => q.difficulty !== 'easy');
      candidates = hardAndMed.length >= perCategory ? hardAndMed : candidates;
    }

    const easy = shuffleArray(
      candidates.filter((q) => q.difficulty === 'easy'),
      rng,
    );
    const medium = shuffleArray(
      candidates.filter((q) => q.difficulty === 'medium'),
      rng,
    );
    const hard = shuffleArray(
      candidates.filter((q) => q.difficulty === 'hard'),
      rng,
    );

    const picked: IQQuestion[] = [];
    if (difficultyFilter !== 'all') {
      const preferred =
        difficultyFilter === 'easy'
          ? [...easy, ...medium, ...hard]
          : difficultyFilter === 'medium'
            ? [...medium, ...easy, ...hard]
            : [...hard, ...medium, ...easy];
      picked.push(...preferred);
    } else if (modeId === 'quick') {
      // 1 easy + 1 medium/hard per category = 8 balanced questions
      if (easy[0]) picked.push(easy[0]);
      const higher = shuffleArray([...medium, ...hard], rng);
      if (higher[0]) picked.push(higher[0]);
    } else if (modeId === 'expert') {
      // Pick hardest available first
      picked.push(...hard, ...medium, ...easy);
    } else {
      // Full mode: interleave easy -> medium -> hard
      picked.push(...easy, ...medium, ...hard);
    }

    selected.push(...picked.slice(0, perCategory));
  }

  // Sort smoothly into difficulty tiers while keeping categories interleaved inside each tier
  const tierOrder: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };
  const byTier: Record<number, IQQuestion[]> = { 0: [], 1: [], 2: [] };
  for (const q of selected) {
    byTier[tierOrder[q.difficulty]].push(q);
  }

  return [
    ...shuffleArray(byTier[0], rng),
    ...shuffleArray(byTier[1], rng),
    ...shuffleArray(byTier[2], rng),
  ];
}

export function calculateQuestionPoints(params: {
  difficulty: Difficulty;
  isCorrect: boolean;
  timeSpent: number;
  timeLimit: number;
  streakBefore: number;
  usedHint: boolean;
}): number {
  if (!params.isCorrect) return 0;

  const base = DIFFICULTY_BASE_POINTS[params.difficulty];
  const safeLimit = Math.max(1, params.timeLimit);
  const clampedSpent = Math.min(Math.max(0, params.timeSpent), safeLimit);
  const speedRatio = 1 - clampedSpent / safeLimit;
  const speedBonus = Math.round(speedRatio * 60);
  const streakBonus = Math.min(params.streakBefore, 5) * 20;
  const hintPenalty = params.usedHint ? 35 : 0;

  return Math.max(40, base + speedBonus + streakBonus - hintPenalty);
}

export function getEliminatedOptionIndices(
  question: IQQuestion,
  rng: () => number = Math.random,
): number[] {
  const wrongIndices = [0, 1, 2, 3].filter((idx) => idx !== question.correctIndex);
  return shuffleArray(wrongIndices, rng).slice(0, 2);
}

export function estimateIQScore(records: readonly AnswerRecord[], modeId: GameModeId): number {
  if (records.length === 0) return 100;

  let weightedEarned = 0;
  let weightedPossible = 0;
  let speedSum = 0;

  for (const rec of records) {
    const w = DIFFICULTY_WEIGHT[rec.difficulty];
    weightedPossible += w;
    if (rec.isCorrect) {
      const hintFactor = rec.usedHint ? 0.85 : 1.0;
      weightedEarned += w * hintFactor;
      const ratio = 1 - Math.min(rec.timeSpent, rec.timeLimit) / Math.max(1, rec.timeLimit);
      speedSum += ratio;
    }
  }

  const weightedAccuracy = weightedPossible > 0 ? weightedEarned / weightedPossible : 0;
  const avgSpeedFactor = records.length > 0 ? speedSum / records.length : 0;
  const modeOffset = modeId === 'expert' ? 8 : modeId === 'full' ? 3 : 0;

  // Map realistically onto 72..145 IQ bell-curve band
  const raw = 74 + weightedAccuracy * 58 + avgSpeedFactor * 8 + modeOffset;
  return Math.round(Math.min(145, Math.max(72, raw)));
}

export function getIQTier(iq: number): { label: string; summary: string } {
  if (iq >= 130) {
    return {
      label: 'قدرات استثنائية',
      summary: 'أداء مميز للغاية في تحليل الأنماط المعقدة وسرعة الاستدلال المنطقي.',
    };
  }
  if (iq >= 118) {
    return {
      label: 'ذكاء متقدم',
      summary: 'تفكير تحليلي قوي وقدرة عالية على ربط العلاقات العددية والمكانية.',
    };
  }
  if (iq >= 106) {
    return {
      label: 'فوق المتوسط',
      summary: 'استجابة ذهنية متزنة وفهم واضح للأنماط مع مجال لتسريع الحسم في الأسئلة الصعبة.',
    };
  }
  if (iq >= 92) {
    return {
      label: 'ضمن المتوسط',
      summary: 'أساس منطقي جيد؛ التدريب المنتظم على المصفوفات والتفكير المكاني يرفع نتيجتك بسرعة.',
    };
  }
  return {
    label: 'بداية واعدة',
    summary: 'استخدم ميزة التفسير بعد كل سؤال لتعزيز مهارات اكتشاف الأنماط والتفكير خطوة بخطوة.',
  };
}

export function buildCategoryBreakdown(records: readonly AnswerRecord[]): CategoryBreakdown[] {
  const categories: QuestionCategory[] = ['patterns', 'numbers', 'logic', 'spatial'];
  return categories.map((cat) => {
    const group = records.filter((r) => r.category === cat);
    const total = group.length;
    const correct = group.filter((r) => r.isCorrect).length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    return {
      category: cat,
      label: CATEGORY_LABELS[cat],
      correct,
      total,
      accuracy,
    };
  });
}

export function createRunSummary(params: {
  modeId: GameModeId;
  records: AnswerRecord[];
  hintsUsed: number;
  eliminationsUsed: number;
  extraTimesUsed: number;
  now?: Date;
}): GameRunSummary {
  const config = getModeConfig(params.modeId);
  const totalQuestions = params.records.length;
  const correctCount = params.records.filter((r) => r.isCorrect).length;
  const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const totalScore = params.records.reduce((sum, r) => sum + r.pointsEarned, 0);
  const totalTimeSeconds = Math.round(params.records.reduce((sum, r) => sum + r.timeSpent, 0));

  let bestStreak = 0;
  let running = 0;
  for (const rec of params.records) {
    if (rec.isCorrect) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }

  const estimatedIQ = estimateIQScore(params.records, params.modeId);
  const tier = getIQTier(estimatedIQ);
  const timestamp = (params.now ?? new Date()).toISOString();

  return {
    id: `run-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    modeId: params.modeId,
    modeLabel: config.label,
    completedAt: timestamp,
    totalQuestions,
    correctCount,
    accuracy,
    totalScore,
    estimatedIQ,
    tierLabel: tier.label,
    tierSummary: tier.summary,
    totalTimeSeconds,
    bestStreak,
    hintsUsed: params.hintsUsed,
    eliminationsUsed: params.eliminationsUsed,
    extraTimesUsed: params.extraTimesUsed,
    categories: buildCategoryBreakdown(params.records),
    records: params.records,
  };
}

export function mergePersistedStats(
  current: PersistedStats,
  summary: GameRunSummary,
): PersistedStats {
  const { records: _omitRecords, ...compact } = summary;
  const nextHistory = [compact, ...current.history].slice(0, 6);
  return {
    bestIQ: Math.max(current.bestIQ, summary.estimatedIQ),
    bestScore: Math.max(current.bestScore, summary.totalScore),
    gamesPlayed: current.gamesPlayed + 1,
    history: nextHistory,
  };
}

export function loadPersistedStats(): PersistedStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<PersistedStats>;
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_STATS;
    return {
      bestIQ: typeof parsed.bestIQ === 'number' ? parsed.bestIQ : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 6) : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function savePersistedStats(stats: PersistedStats): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function formatSecondsArabic(totalSeconds: number): string {
  const secs = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  if (mins === 0) return `${rem} ث`;
  return `${mins}:${rem.toString().padStart(2, '0')} د`;
}
