import {
  ArrowLeft,
  Award,
  BookOpen,
  Brain,
  Calendar,
  Coins,
  Eye,
  Flame,
  HelpCircle,
  Puzzle,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { pickCoachMessage } from '../game/gamification';
import { BADGE_DEFS } from '../game/iqProfile';
import { DIFFICULTY_LABELS, GAME_MODES } from '../game/questions';
import { computePlayerLevel, getTodayDateKey, type SuiteStats } from '../game/suite';
import type { Difficulty, GameModeId, PersistedStats } from '../game/types';
import { CoachBanner } from './CoachBanner';
import { BrandEmblem } from './PuzzleVisuals';

interface TitleScreenProps {
  selectedMode: GameModeId;
  selectedDifficulty: Difficulty;
  stats: PersistedStats;
  suiteStats: SuiteStats;
  libraryTotalCount: number;
  userName: string;
  accuracy: number;
  dailyCountdown: string;
  onSelectMode: (mode: GameModeId) => void;
  onSelectDifficulty: (difficulty: Difficulty) => void;
  onStartIQ: () => void;
  onOpenLab: () => void;
  onOpenWhoAmI: () => void;
  onOpenChallenge: () => void;
  onOpenLibrary: () => void;
  onOpenFriend: () => void;
  onOpenShop: () => void;
  onOpenInsights: () => void;
  onOpenPersonality: () => void;
  onOpenFirasa: () => void;
}

export function TitleScreen({
  selectedMode,
  selectedDifficulty,
  stats,
  suiteStats,
  libraryTotalCount,
  userName,
  accuracy,
  dailyCountdown,
  onSelectMode,
  onSelectDifficulty,
  onStartIQ,
  onOpenLab,
  onOpenWhoAmI,
  onOpenChallenge,
  onOpenLibrary,
  onOpenFriend,
  onOpenShop,
  onOpenInsights,
  onOpenPersonality,
  onOpenFirasa,
}: TitleScreenProps) {
  const level = computePlayerLevel(suiteStats.totalXP);
  const dailyDone = suiteStats.dailyCompletedDates.includes(getTodayDateKey());
  const latestBadges = suiteStats.unlockedAchievements
    .slice(-3)
    .reverse()
    .map((id) => BADGE_DEFS.find((badge) => badge.id === id))
    .filter((badge): badge is (typeof BADGE_DEFS)[number] => Boolean(badge));

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden pb-28 flex flex-col">
      {/* Luxury Dark Hero Section */}
      <section className="relative w-full border-b border-white/10">
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/title_studio_bg_1797628915346.jpg`}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-left opacity-15 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#070B14]/95 via-[#0B1120]/85 to-[#1E1B4B]/65" />
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-5 pb-6 space-y-5">
          {/* Top quiet utility strip: Level, Coins, Streak, Shop */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#CBD5E1] tabular-nums">
              <span>
                المستوى <strong className="text-white">{level.level}</strong>: {level.title}
              </span>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="inline-flex items-center gap-1">
                <Flame className="w-4 h-4 text-[#FBBF24]" />
                <strong className="text-white">{suiteStats.dailyStreak}</strong> أيام
              </span>
            </div>

            <button
              type="button"
              data-open-shop="true"
              onClick={onOpenShop}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#D97706]/18 hover:bg-[#D97706]/28 border border-[#FBBF24]/35 text-[#FDE68A] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer tabular-nums"
            >
              <Coins className="w-4 h-4 text-[#FBBF24]" />
              <span>{suiteStats.coins}</span>
              <ShoppingBag className="w-4 h-4 mr-1" />
              <span>المتجر</span>
            </button>
          </div>

          {/* Brand & Primary CTAs: "ابدأ اللعب" & "تحدي اليوم" */}
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <div className="max-w-xl space-y-3">
              <div className="flex items-center gap-3.5">
                <BrandEmblem className="w-12 h-12 shrink-0" />
                <h1 className="font-display text-3xl sm:text-5xl font-bold bg-gradient-to-l from-white via-[#EDE9FE] to-[#93C5FD] bg-clip-text text-transparent leading-tight">
                  ميزان العقل
                </h1>
              </div>
              <p className="text-sm font-semibold text-[#C4B5FD]">
                أهلاً {userName.trim() || 'بك'}، هل أنت مستعد لتحدٍ جديد؟
              </p>
              <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
                مكتبة تضم <strong className="text-white tabular-nums">{libraryTotalCount}</strong> سؤالاً ولغزاً قابلة للتوسع، مساعد صوتي سعودي، تحديات يومية، ومنافسة صديق على نفس الجهاز.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  data-start="true"
                  onClick={onStartIQ}
                  className="min-h-[50px] px-8 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white text-sm sm:text-base font-bold inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-violet-950/40"
                >
                  <span>ابدأ اللعب</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  data-open-daily="true"
                  onClick={onOpenChallenge}
                  className="min-h-[50px] px-6 rounded-xl bg-[#D97706]/20 hover:bg-[#D97706]/30 border border-[#FBBF24]/40 text-[#FDE68A] text-sm sm:text-base font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-[#FBBF24]" />
                  <span>{dailyDone ? 'تحدي اليوم (مكتمل ✓)' : 'تحدي اليوم'}</span>
                  <span className="text-[11px] tabular-nums" dir="ltr">{dailyCountdown}</span>
                </button>
              </div>
            </div>

            {/* Difficulty & Mode Selectors */}
            <div className="flex flex-wrap items-center gap-3.5 shrink-0">
              <div>
                <div className="text-[11px] font-medium text-[#94A3B8] mb-1.5">مستوى الصعوبة</div>
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10" role="radiogroup" aria-label="مستوى الصعوبة">
                  {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      role="radio"
                      aria-checked={d === selectedDifficulty}
                      onClick={() => onSelectDifficulty(d)}
                      className={`min-h-[38px] px-3.5 text-xs font-semibold rounded-lg cursor-pointer ${
                        d === selectedDifficulty
                          ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {DIFFICULTY_LABELS[d]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-[#94A3B8] mb-1.5">طول اختبار الذكاء</div>
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10" role="radiogroup" aria-label="نمط الاختبار">
                  {GAME_MODES.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      role="radio"
                      aria-checked={mode.id === selectedMode}
                      onClick={() => onSelectMode(mode.id)}
                      className={`min-h-[38px] px-3.5 text-xs font-semibold rounded-lg cursor-pointer ${
                        mode.id === selectedMode
                          ? 'bg-white text-[#0F172A]'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-5 space-y-5">
        {/* Coach Greeting Banner */}
        <CoachBanner message={pickCoachMessage('welcome', 0)} mood="welcome" compact />

        {/* Player Stats Card + Latest Badges */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-white">بطاقة إحصائياتك</h2>
              <button
                type="button"
                onClick={onOpenInsights}
                className="text-xs font-semibold text-[#A78BFA] hover:underline cursor-pointer"
              >
                عرض التفاصيل
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              <div className="glass-subtle rounded-xl p-3">
                <div className="text-[11px] text-[#94A3B8]">أعلى مؤشر</div>
                <div className="font-display text-2xl font-bold text-[#C4B5FD] tabular-nums">{stats.bestIQ || 0}</div>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <div className="text-[11px] text-[#94A3B8]">المحلول</div>
                <div className="font-display text-2xl font-bold text-white tabular-nums">{suiteStats.totalSolved}</div>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <div className="text-[11px] text-[#94A3B8]">الخبرة (XP)</div>
                <div className="font-display text-2xl font-bold text-[#60A5FA] tabular-nums">{suiteStats.totalXP}</div>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <div className="text-[11px] text-[#94A3B8]">العملات</div>
                <div className="font-display text-2xl font-bold text-[#FBBF24] tabular-nums">{suiteStats.coins}</div>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <div className="text-[11px] text-[#34D399]">دقة الإجابة</div>
                <div className="font-display text-2xl font-bold text-[#6EE7B7] tabular-nums">{accuracy}%</div>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] text-[#CBD5E1] mb-1 tabular-nums">
                <span>تقدّم المستوى {level.level}</span>
                <span>{level.progressPercent}% نحو المستوى التالي</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#8B5CF6] to-[#3B82F6]"
                  style={{ width: `${Math.max(4, level.progressPercent)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Latest Badges */}
          <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white inline-flex items-center gap-2">
                <Award className="w-5 h-5 text-[#FBBF24]" />
                <span>آخر الأوسمة</span>
              </h2>
              <span className="text-xs text-[#94A3B8] tabular-nums">
                {suiteStats.unlockedAchievements.length}/{BADGE_DEFS.length}
              </span>
            </div>

            {latestBadges.length === 0 ? (
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                أكمل أول اختبار أو تحدٍ يومي لتحصل على أول وسام وتظهر إنجازاتك هنا!
              </p>
            ) : (
              <div className="space-y-2">
                {latestBadges.map((b) => (
                  <div key={b.id} className="glass-subtle rounded-xl px-3 py-2 flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{b.title}</span>
                    <Award className="w-4 h-4 text-[#FBBF24]" />
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenInsights}
              className="min-h-[38px] rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-white cursor-pointer"
            >
              كل الأوسمة وبنك الأخطاء
            </button>
          </div>
        </div>

        {/* Play & Explore Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={onOpenPersonality}
            className="glass-panel rounded-2xl p-5 text-right hover:border-[#8B5CF6]/50 transition-all flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-[#7C3AED]/20 border border-[#8B5CF6]/35 text-[#C4B5FD] flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-[#A78BFA]">4 اختبارات</span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">اكتشف شخصيتك</h3>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                استكشف تفضيلاتك في الشخصية ولغات الحب والتفكير والهدوء.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenFirasa}
            className="glass-panel rounded-2xl p-5 text-right hover:border-[#60A5FA]/50 transition-all flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-[#2563EB]/20 border border-[#3B82F6]/35 text-[#93C5FD] flex items-center justify-center">
                <Eye className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-[#93C5FD]">30 سؤالاً</span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">فراسة</h3>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                تدريب ترفيهي على قراءة المواقف والحدس وملاحظة التفاصيل.
              </p>
            </div>
          </button>

          <button
            type="button"
            data-open-library="true"
            onClick={onOpenLibrary}
            className="glass-panel rounded-2xl p-5 text-right hover:border-[#8B5CF6]/50 transition-all flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-[#7C3AED]/20 border border-[#8B5CF6]/35 text-[#C4B5FD] flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-[#A78BFA] tabular-nums">{libraryTotalCount} سؤالاً</span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">المكتبة الشاملة والتاريخ</h3>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                9 تصنيفات منها 72 سؤالاً تاريخياً، بحث، فلاتر، جلب دفعات، وإضافة أسئلتك الخاصة.
              </p>
            </div>
          </button>

          <button
            type="button"
            data-open-friend="true"
            onClick={onOpenFriend}
            className="glass-panel rounded-2xl p-5 text-right hover:border-[#60A5FA]/50 transition-all flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-[#2563EB]/20 border border-[#60A5FA]/35 text-[#93C5FD] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-[#93C5FD]">لاعبان</span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">تحدي صديق</h3>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                مرّر الجهاز بين لاعبين، اختارا التصنيف، وتنافسا مع إعلان الفائز صوتياً!
              </p>
            </div>
          </button>

          <button
            type="button"
            data-open-whoami="true"
            onClick={onOpenWhoAmI}
            className="glass-panel rounded-2xl p-5 text-right hover:border-[#34D399]/50 transition-all flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-[#059669]/20 border border-[#34D399]/35 text-[#6EE7B7] flex items-center justify-center">
                <HelpCircle className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-[#6EE7B7] tabular-nums">65 لغزاً · 5 فئات</span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">لعبة من أنا؟</h3>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                شخصيات تاريخية، مهن، حيوانات، أماكن، وأشياء بـ3 تلميحات متدرجة.
              </p>
            </div>
          </button>

          <button
            type="button"
            data-open-lab="true"
            onClick={onOpenLab}
            className="glass-panel rounded-2xl p-5 text-right hover:border-[#60A5FA]/50 transition-all flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-[#2563EB]/20 border border-[#60A5FA]/35 text-[#93C5FD] flex items-center justify-center">
                <Puzzle className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-[#CBD5E1]">تفاعل · ذاكرة</span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">مختبر الألغاز والذاكرة</h3>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                ميزان الأوزان، قفل الخزنة، التماثل، التروس، وتحدي حفظ تسلسل الألوان والأرقام.
              </p>
            </div>
          </button>

          <button
            type="button"
            data-open-challenge="true"
            onClick={onOpenChallenge}
            className="glass-panel rounded-2xl p-5 text-right hover:border-[#FBBF24]/50 transition-all flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-[#D97706]/20 border border-[#FBBF24]/35 text-[#FCD34D] flex items-center justify-center">
                <Trophy className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-[#FCD34D]">يومي · 10 متتالية</span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">التحديات والمنافسة</h3>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                تحدي اليوم، سباق ضد الوقت، 10 أسئلة متتالية، وتحدي السلسلة بقلوب إضافية.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onStartIQ}
            className="glass-panel rounded-2xl p-5 text-right hover:border-[#A78BFA]/50 transition-all flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 border border-[#8B5CF6]/40 text-[#C4B5FD] flex items-center justify-center">
                <Brain className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-[#C4B5FD]">رادار القدرات</span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">اختبار الذكاء البصري</h3>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                مصفوفات، ساعات، مجسمات، وتسلسلات عددية مع مخطط راداري ومشاركة النتيجة.
              </p>
            </div>
          </button>
        </div>
      </section>
    </main>
  );
}
