import type { Difficulty } from './types';

export interface DomainScores {
  /** المنطق (0..100) */
  logic: number;
  /** السرعة (0..100) */
  speed: number;
  /** الذاكرة (0..100) */
  memory: number;
  /** المعرفة العامة (0..100) */
  knowledge: number;
}

export interface IQProfileReportData {
  sourceLabel: string;
  /** مؤشر القدرات (70..145) */
  abilityIndex: number;
  accuracy: number; // 0..100
  avgTimeSeconds: number;
  difficulty: Difficulty;
  domains: DomainScores;
  strongestDomain: string;
  weakestDomain: string;
  tierLabel: string;
  tierSummary: string;
  score: number;
  correctCount: number;
  totalCount: number;
  newBadges?: string[];
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  accent: 'violet' | 'blue' | 'amber' | 'emerald';
}

export const BADGE_DEFS: BadgeDef[] = [
  {
    id: 'first_run',
    title: 'البداية الأولى',
    description: 'أكمل أول اختبار أو تحدٍ في ميزان العقل.',
    accent: 'blue',
  },
  {
    id: 'quick_wit',
    title: 'سريع البديهة',
    description: 'حقق معدل سرعة عالياً وأجب عن الأسئلة في أقل من نصف الوقت.',
    accent: 'amber',
  },
  {
    id: 'logic_king',
    title: 'ملك المنطق',
    description: 'احصل على دقة 80% فأعلى في الألغاز المنطقية أو اختبار الذكاء.',
    accent: 'violet',
  },
  {
    id: 'hawk_eye',
    title: 'عين الصقر',
    description: 'خمّن لغزين بنجاح من أول تلميح في «من أكون؟» أو أتقن التماثل.',
    accent: 'emerald',
  },
  {
    id: 'steel_memory',
    title: 'ذاكرة فولاذية',
    description: 'أكمل تسلسل ذاكرة بطول 5 عناصر أو أكثر دون خطأ.',
    accent: 'blue',
  },
  {
    id: 'daily_champion',
    title: 'صائد تحدي اليوم',
    description: 'أكمل تحدي اليوم المتجدد وحافظ على سلسلتك.',
    accent: 'amber',
  },
  {
    id: 'streak_5',
    title: 'سلسلة متقدة',
    description: 'سجّل 5 إجابات صحيحة متتالية.',
    accent: 'violet',
  },
  {
    id: 'general_scholar',
    title: 'موسوعي المعرفة',
    description: 'تجاوز 20 سؤالاً ولغزاً محلولاً بنجاح.',
    accent: 'emerald',
  },
  {
    id: 'persistent',
    title: 'المثابر',
    description: 'أكمل حل 50 سؤالاً ولغزاً.',
    accent: 'blue',
  },
  {
    id: 'streak_10',
    title: 'سيد السلاسل',
    description: 'حقق 10 إجابات صحيحة متتالية.',
    accent: 'amber',
  },
  {
    id: 'self_explorer',
    title: 'مستكشف الذات',
    description: 'أكمل أحد اختبارات اكتشف شخصيتك.',
    accent: 'violet',
  },
  {
    id: 'firasa_sharp_eye',
    title: 'عين ثاقبة',
    description: 'حقق أداءً مميزاً في الملاحظة والتفاصيل.',
    accent: 'emerald',
  },
  {
    id: 'firasa_golden_intuition',
    title: 'حدس ذهبي',
    description: 'حقق أداءً مميزاً في الحدس السريع.',
    accent: 'amber',
  },
  {
    id: 'firasa_advanced',
    title: 'فراسة متقدمة',
    description: 'حقق نتيجة عالية في اختبار الفراسة التدريبي.',
    accent: 'blue',
  },
];

export const DOMAIN_LABELS: Record<keyof DomainScores, string> = {
  logic: 'المنطق',
  speed: 'السرعة',
  memory: 'الذاكرة',
  knowledge: 'المعرفة العامة',
};

const DIFF_MULTIPLIER: Record<Difficulty, number> = {
  easy: 0.94,
  medium: 1.0,
  hard: 1.1,
};

function clamp(n: number, min: number, max: number): number {
  return Math.round(Math.min(max, Math.max(min, n)));
}

export function computeAbilityIndex(params: {
  accuracy: number; // 0..100
  speedScore: number; // 0..100
  difficulty: Difficulty;
}): number {
  const accRatio = Math.min(1, Math.max(0, params.accuracy / 100));
  const spdRatio = Math.min(1, Math.max(0, params.speedScore / 100));
  const mult = DIFF_MULTIPLIER[params.difficulty];
  const raw = (72 + accRatio * 54 + spdRatio * 14) * mult;
  return clamp(raw, 72, 145);
}

export function getAbilityTier(index: number): { label: string; summary: string } {
  if (index >= 130) {
    return {
      label: 'أداء استثنائي',
      summary: 'سرعة بديهة لافتة وتحليل منطقي دقيق يتفوق على معظم التحديات.',
    };
  }
  if (index >= 118) {
    return {
      label: 'قدرات متقدمة',
      summary: 'توازن ممتاز بين الدقة والاستدلال السريع مع مرونة عالية في الألغاز.',
    };
  }
  if (index >= 106) {
    return {
      label: 'فوق المتوسط',
      summary: 'مستوى قوي ومبشر؛ واصل التدريب على تحديات الذاكرة والسرعة للصعود للقمة.',
    };
  }
  if (index >= 92) {
    return {
      label: 'ضمن المتوسط',
      summary: 'أساس منطقي متماسك؛ راجع التفسيرات واستخدم بنك الأخطاء لتطوير نقاطك.',
    };
  }
  return {
    label: 'انطلاقة واعدة',
    summary: 'كل جولة تدريب ترفع مؤشرك بسرعة. جرّب المستوى السهل أولاً لبناء الزخم.',
  };
}

export function buildIQProfileReport(params: {
  sourceLabel: string;
  correctCount: number;
  totalCount: number;
  avgTimeSeconds: number;
  timeLimitSeconds: number;
  difficulty: Difficulty;
  score: number;
  domainOverrides?: Partial<DomainScores>;
  historicalDomains?: Partial<DomainScores>;
}): IQProfileReportData {
  const safeTotal = Math.max(1, params.totalCount);
  const accuracy = clamp((params.correctCount / safeTotal) * 100, 0, 100);
  const safeLimit = Math.max(1, params.timeLimitSeconds);
  const speedRatio = 1 - Math.min(safeLimit, Math.max(0, params.avgTimeSeconds)) / safeLimit;
  const speedScore = clamp(accuracy === 0 ? 20 : speedRatio * 75 + accuracy * 0.25, 18, 100);

  const abilityIndex = computeAbilityIndex({
    accuracy,
    speedScore,
    difficulty: params.difficulty,
  });
  const tier = getAbilityTier(abilityIndex);

  const base = params.historicalDomains ?? {};
  const overrides = params.domainOverrides ?? {};

  const domains: DomainScores = {
    logic: clamp(overrides.logic ?? base.logic ?? Math.round(accuracy * 0.9 + 8), 15, 100),
    speed: clamp(overrides.speed ?? speedScore, 15, 100),
    memory: clamp(overrides.memory ?? base.memory ?? Math.round(accuracy * 0.72 + 18), 15, 100),
    knowledge: clamp(overrides.knowledge ?? base.knowledge ?? Math.round(accuracy * 0.8 + 14), 15, 100),
  };

  const entries = (Object.entries(domains) as [keyof DomainScores, number][]).sort(
    (a, b) => b[1] - a[1],
  );

  return {
    sourceLabel: params.sourceLabel,
    abilityIndex,
    accuracy,
    avgTimeSeconds: Math.round(params.avgTimeSeconds * 10) / 10,
    difficulty: params.difficulty,
    domains,
    strongestDomain: DOMAIN_LABELS[entries[0][0]],
    weakestDomain: DOMAIN_LABELS[entries[entries.length - 1][0]],
    tierLabel: tier.label,
    tierSummary: tier.summary,
    score: params.score,
    correctCount: params.correctCount,
    totalCount: params.totalCount,
  };
}

/** Blend a new domain score smoothly into persisted rolling average (60% old / 40% new). */
export function blendDomainScores(
  previous: DomainScores,
  incoming: Partial<DomainScores>,
): DomainScores {
  const mix = (oldVal: number, newVal?: number) =>
    newVal === undefined ? oldVal : clamp(oldVal * 0.6 + newVal * 0.4, 10, 100);
  return {
    logic: mix(previous.logic, incoming.logic),
    speed: mix(previous.speed, incoming.speed),
    memory: mix(previous.memory, incoming.memory),
    knowledge: mix(previous.knowledge, incoming.knowledge),
  };
}

export function evaluateAllBadges(params: {
  existing: readonly string[];
  totalSolved: number;
  bestStreak: number;
  whoAmIFirstClueWins: number;
  interactiveSolved: number;
  dailyCount: number;
  maxMemoryLevel: number;
  fastestSpeedScore: number;
  bestAccuracyLogic: number;
}): string[] {
  const set = new Set(params.existing);
  if (params.totalSolved >= 1) set.add('first_run');
  if (params.fastestSpeedScore >= 78) set.add('quick_wit');
  if (params.bestAccuracyLogic >= 80) set.add('logic_king');
  if (params.whoAmIFirstClueWins >= 2 || params.interactiveSolved >= 3) set.add('hawk_eye');
  if (params.maxMemoryLevel >= 5) set.add('steel_memory');
  if (params.dailyCount >= 1) set.add('daily_champion');
  if (params.bestStreak >= 5) set.add('streak_5');
  if (params.totalSolved >= 20) set.add('general_scholar');
  if (params.totalSolved >= 50) set.add('persistent');
  if (params.bestStreak >= 10) set.add('streak_10');
  return Array.from(set);
}

/** Computes countdown until next local midnight (24-hour Daily Challenge reset). */
export function getNextDailyCountdown(now: Date = new Date()): {
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
} {
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    hours,
    minutes,
    seconds,
    formatted: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
  };
}

export function buildShareText(report: IQProfileReportData, streak: number): string {
  return [
    `🧠 ميزان العقل — ${report.sourceLabel}`,
    `مؤشر القدرات: ${report.abilityIndex} (${report.tierLabel})`,
    `الدقة: ${report.accuracy}% · النقاط: ${report.score}`,
    `المنطق ${report.domains.logic}% · السرعة ${report.domains.speed}% · الذاكرة ${report.domains.memory}% · المعرفة ${report.domains.knowledge}%`,
    `سلسلة الأيام: ${streak}`,
  ].join('\n');
}

export function buildShareLinks(text: string): {
  whatsapp: string;
  twitter: string;
  facebook: string;
} {
  const encoded = encodeURIComponent(text);
  const pageUrl = encodeURIComponent(typeof window !== 'undefined' ? window.location.origin : '');
  return {
    whatsapp: `https://wa.me/?text=${encoded}`,
    twitter: `https://twitter.com/intent/tweet?text=${encoded}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}&quote=${encoded}`,
  };
}

/** Generates a crisp dark violet/blue PNG share card on an offscreen HTML canvas. */
export async function generateShareCardDataUrl(
  report: IQProfileReportData,
  streak: number,
): Promise<string | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 620;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Gradient dark background
  const grad = ctx.createLinearGradient(0, 0, 1080, 620);
  grad.addColorStop(0, '#0B1022');
  grad.addColorStop(0.55, '#19163A');
  grad.addColorStop(1, '#0D1E42');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 620);

  // Subtle decorative glow circles
  const r1 = ctx.createRadialGradient(900, 100, 20, 900, 100, 320);
  r1.addColorStop(0, 'rgba(124, 58, 237, 0.35)');
  r1.addColorStop(1, 'rgba(124, 58, 237, 0)');
  ctx.fillStyle = r1;
  ctx.fillRect(0, 0, 1080, 620);

  // Glass border card
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.roundRect(48, 48, 984, 524, 28);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';

  // Brand
  ctx.fillStyle = '#C4B5FD';
  ctx.font = '600 28px Cairo, sans-serif';
  ctx.fillText('ميزان العقل — تقرير القدرات الذهنية', 970, 118);

  // Big IQ Index
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 112px Cairo, sans-serif';
  ctx.fillText(String(report.abilityIndex), 970, 248);

  ctx.fillStyle = '#60A5FA';
  ctx.font = '700 36px Cairo, sans-serif';
  ctx.fillText(report.tierLabel, 970, 304);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 26px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(
    `${report.sourceLabel}  ·  الدقة ${report.accuracy}%  ·  سلسلة الأيام ${streak}`,
    970,
    360,
  );

  // Domain bars
  const bars: { label: string; value: number; color: string }[] = [
    { label: 'المنطق', value: report.domains.logic, color: '#8B5CF6' },
    { label: 'السرعة', value: report.domains.speed, color: '#3B82F6' },
    { label: 'الذاكرة', value: report.domains.memory, color: '#10B981' },
    { label: 'المعرفة العامة', value: report.domains.knowledge, color: '#F59E0B' },
  ];

  bars.forEach((b, idx) => {
    const y = 415 + idx * 36;
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(b.label, 970, y + 6);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(120, y - 10, 620, 18, 9);
    ctx.fill();

    ctx.fillStyle = b.color;
    ctx.beginPath();
    const w = Math.max(18, (b.value / 100) * 620);
    ctx.roundRect(120 + (620 - w), y - 10, w, 18, 9);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 20px Cairo, sans-serif';
    ctx.fillText(`${b.value}%`, 105, y + 6);
  });

  return canvas.toDataURL('image/png');
}
