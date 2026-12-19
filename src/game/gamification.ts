/**
 * Gamification: Coins, Mini Shop, Inventory, Coach Character messages, and Backup schema.
 */

import type { VoiceSettings } from './voice';
import type { LibraryQuestion } from './library';
import type { PersistedStats } from './types';
import type { SuiteStats } from './suite';

export interface Inventory {
  hints: number;
  extraLives: number;
  eliminations: number;
  xpBoosts: number;
}

export const DEFAULT_INVENTORY: Inventory = {
  hints: 3,
  extraLives: 1,
  eliminations: 2,
  xpBoosts: 0,
};

export type ShopItemId = 'hints_pack' | 'extra_life' | 'elim_pack' | 'xp_boost';

export interface ShopItem {
  id: ShopItemId;
  title: string;
  description: string;
  priceCoins: number;
  quantityLabel: string;
  accent: 'amber' | 'rose' | 'blue' | 'violet';
}

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'hints_pack',
    title: 'حزمة تلميحات ذكية',
    description: 'تساعدك على كشف فكرة السؤال الصعب دون خسارة الجولة.',
    priceCoins: 60,
    quantityLabel: '+3 تلميحات',
    accent: 'amber',
  },
  {
    id: 'extra_life',
    title: 'حياة إضافية',
    description: 'تضيف قلباً إضافياً في تحدي السلسلة والبقاء لتصمد أكثر.',
    priceCoins: 90,
    quantityLabel: '+1 حياة',
    accent: 'rose',
  },
  {
    id: 'elim_pack',
    title: 'أداة حذف خيارين',
    description: 'تحذف خيارين خاطئين في الأسئلة الرباعية لزيادة فرصتك.',
    priceCoins: 70,
    quantityLabel: '+2 استخدام',
    accent: 'blue',
  },
  {
    id: 'xp_boost',
    title: 'مضاعف خبرة وعملات',
    description: 'يضاعف نقاط الخبرة (XP) في جولتك القادمة لبناء مستواك بسرعة.',
    priceCoins: 110,
    quantityLabel: '+1 مضاعف',
    accent: 'violet',
  },
];

export function purchaseShopItem(
  currentCoins: number,
  inventory: Inventory,
  itemId: ShopItemId,
): { ok: boolean; coins: number; inventory: Inventory; message: string } {
  const item = SHOP_ITEMS.find((s) => s.id === itemId);
  if (!item) return { ok: false, coins: currentCoins, inventory, message: 'العنصر غير متاح.' };
  if (currentCoins < item.priceCoins) {
    return {
      ok: false,
      coins: currentCoins,
      inventory,
      message: `تحتاج ${item.priceCoins - currentCoins} عملة إضافية لشراء ${item.title}.`,
    };
  }
  const nextInv: Inventory = { ...inventory };
  if (itemId === 'hints_pack') nextInv.hints += 3;
  else if (itemId === 'extra_life') nextInv.extraLives += 1;
  else if (itemId === 'elim_pack') nextInv.eliminations += 2;
  else if (itemId === 'xp_boost') nextInv.xpBoosts += 1;

  return {
    ok: true,
    coins: currentCoins - item.priceCoins,
    inventory: nextInv,
    message: `تم شراء «${item.title}» بنجاح!`,
  };
}

export type CoachMood = 'welcome' | 'correct' | 'streak' | 'wrong' | 'levelup' | 'victory';

const COACH_LINES: Record<CoachMood, string[]> = {
  welcome: [
    'يا هلا بك في ميزان العقل! جاهز تتحدى نفسك اليوم؟',
    'أهلاً بالبطل! جولة سريعة اليوم ترفع مستواك وتزيد عملاتك.',
    'حياك الله! خلّنا نشوف قوة تركيزك وسرعة بديهتك.',
  ],
  correct: [
    'كفو عليك! إجابة دقيقة وذكية.',
    'ممتاز! تفكيرك منطقي ومنظم.',
    'أحسنت يا بطل، كمّل بنفس الحماس!',
  ],
  streak: [
    'ما شاء الله! سلسلة انتصارات متتالية — لا أحد يوقفك!',
    'أداء ناري! تركيزك اليوم في القمة.',
    'رائع جداً! السلسلة تضاعف عملاتك ونقاط خبرتك.',
  ],
  wrong: [
    'ما عليك! كل خطأ يعلّمنا فكرة جديدة، ركّز في السؤال الجاي.',
    'قريب جداً! اقرأ التفسير وخُذ نفساً عميقاً.',
    'لا تشيل هم، التحدي الحقيقي إنك تعود أقوى.',
  ],
  levelup: [
    'مبرووووك! ارتقيت لمستوى جديد — تستاهل كل خير!',
    'إنجاز رهيب! زادت خبرتك ووصلت لمرتبة أعلى.',
  ],
  victory: [
    'أبدعت يا نجم! نتيجة ترفع الرأس، شاركها مع أصحابك.',
    'بطل بمعنى الكلمة! جاهز لجولة أصعب؟',
  ],
};

export function pickCoachMessage(mood: CoachMood, seed = Math.random()): string {
  const pool = COACH_LINES[mood];
  const idx = Math.floor(Math.abs(seed) * pool.length) % pool.length;
  return pool[idx];
}

export interface FullBackupPayload {
  schema: 'mizan_al_aql_backup_v1';
  exportedAt: string;
  iqStats: PersistedStats;
  suiteStats: SuiteStats;
  customQuestions: LibraryQuestion[];
  usedQuestionIds: string[];
  voiceSettings: VoiceSettings;
  muted: boolean;
  coachEnabled: boolean;
  userName?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPersistedStats(value: unknown): value is PersistedStats {
  if (!isRecord(value)) return false;
  if (
    !isFiniteNumber(value.bestIQ) ||
    !isFiniteNumber(value.bestScore) ||
    !isFiniteNumber(value.gamesPlayed) ||
    !Array.isArray(value.history)
  ) {
    return false;
  }
  return value.history.every(
    (run) =>
      isRecord(run) &&
      typeof run.id === 'string' &&
      typeof run.modeLabel === 'string' &&
      isFiniteNumber(run.totalQuestions) &&
      isFiniteNumber(run.correctCount) &&
      isFiniteNumber(run.totalTimeSeconds) &&
      isFiniteNumber(run.estimatedIQ) &&
      Array.isArray(run.categories),
  );
}

function isSuiteStats(value: unknown): value is SuiteStats {
  if (!isRecord(value)) return false;
  const inventory = value.inventory;
  const domainScores = value.domainScores;
  const numericFields = [
    'totalXP',
    'totalSolved',
    'interactiveSolved',
    'whoAmIFirstClueWins',
    'whoAmIGamesPlayed',
    'whoAmIBestScore',
    'bestStreakOverall',
    'dailyStreak',
    'survivalBestScore',
    'blitzBestSolved',
    'maxMemoryLevel',
    'fastestSpeedScore',
    'bestAccuracyLogic',
    'coins',
  ];
  if (!numericFields.every((field) => isFiniteNumber(value[field]))) return false;
  if (
    !Array.isArray(value.dailyCompletedDates) ||
    !value.dailyCompletedDates.every((date) => typeof date === 'string') ||
    !Array.isArray(value.unlockedAchievements) ||
    !value.unlockedAchievements.every((badge) => typeof badge === 'string') ||
    !Array.isArray(value.mistakes) ||
    !isRecord(inventory) ||
    !isRecord(domainScores)
  ) {
    return false;
  }
  const inventoryFields = ['hints', 'extraLives', 'eliminations', 'xpBoosts'];
  const domainFields = ['logic', 'speed', 'memory', 'knowledge'];
  return (
    inventoryFields.every((field) => isFiniteNumber(inventory[field])) &&
    domainFields.every((field) => isFiniteNumber(domainScores[field])) &&
    value.mistakes.every(
      (mistake) =>
        isRecord(mistake) &&
        typeof mistake.id === 'string' &&
        typeof mistake.prompt === 'string' &&
        typeof mistake.correctAnswer === 'string' &&
        typeof mistake.explanation === 'string',
    )
  );
}

function isCustomQuestion(value: unknown): value is LibraryQuestion {
  if (!isRecord(value) || !Array.isArray(value.options)) return false;
  const correctIndex = value.correctIndex;
  if (typeof correctIndex !== 'number') return false;
  const categories = [
    'logic',
    'math',
    'history',
    'geography',
    'science',
    'general',
    'whoami',
    'practical',
    'speed',
  ];
  return (
    typeof value.id === 'string' &&
    categories.includes(String(value.category)) &&
    ['easy', 'medium', 'hard'].includes(String(value.difficulty)) &&
    ['mcq', 'true_false', 'fill_blank', 'whoami'].includes(String(value.type)) &&
    typeof value.prompt === 'string' &&
    value.options.length >= 2 &&
    value.options.every((option) => typeof option === 'string') &&
    Number.isInteger(correctIndex) &&
    correctIndex >= 0 &&
    correctIndex < value.options.length &&
    typeof value.hint === 'string' &&
    typeof value.explanation === 'string'
  );
}

function isVoiceSettings(value: unknown): value is VoiceSettings {
  if (!isRecord(value)) return false;
  return (
    typeof value.voiceMuted === 'boolean' &&
    typeof value.selectedVoiceURI === 'string' &&
    isFiniteNumber(value.rate) &&
    ['saudi', 'browser'].includes(String(value.engine)) &&
    ['faisal', 'noura', 'salman'].includes(String(value.saudiVoiceId))
  );
}

export function validateBackupPayload(raw: unknown): raw is FullBackupPayload {
  if (!isRecord(raw)) return false;
  const obj = raw;
  const customQuestions = obj.customQuestions;
  const questionsAreValid =
    Array.isArray(customQuestions) &&
    customQuestions.every(isCustomQuestion);
  return (
    obj.schema === 'mizan_al_aql_backup_v1' &&
    typeof obj.exportedAt === 'string' &&
    Number.isFinite(Date.parse(obj.exportedAt)) &&
    isSuiteStats(obj.suiteStats) &&
    isPersistedStats(obj.iqStats) &&
    Array.isArray(obj.usedQuestionIds) &&
    obj.usedQuestionIds.every((id) => typeof id === 'string') &&
    isVoiceSettings(obj.voiceSettings) &&
    typeof obj.muted === 'boolean' &&
    typeof obj.coachEnabled === 'boolean' &&
    (obj.userName === undefined || typeof obj.userName === 'string') &&
    questionsAreValid
  );
}
