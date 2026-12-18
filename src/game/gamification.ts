/**
 * Gamification: Coins, Mini Shop, Inventory, Coach Character messages, and Backup schema.
 */

import type { VoiceSettings } from './voice';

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
  iqStats: unknown;
  suiteStats: unknown;
  customQuestions: unknown[];
  usedQuestionIds: string[];
  voiceSettings: VoiceSettings;
  muted: boolean;
  coachEnabled: boolean;
}

export function validateBackupPayload(raw: unknown): raw is FullBackupPayload {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    obj.schema === 'mizan_al_aql_backup_v1' &&
    typeof obj.suiteStats === 'object' &&
    obj.suiteStats !== null &&
    Array.isArray(obj.customQuestions ?? [])
  );
}
