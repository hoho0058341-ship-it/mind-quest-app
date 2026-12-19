import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Flame,
  Heart,
  Home,
  ListChecks,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import { shuffleArray } from '../game/engine';
import { PRACTICAL_THEORETICAL_BANK } from '../game/interactive';
import { buildIQProfileReport, getNextDailyCountdown } from '../game/iqProfile';
import type { LibraryQuestion } from '../game/library';
import { QUESTION_BANK } from '../game/questions';
import { soundEngine } from '../game/sound';
import {
  buildDailyChallenge,
  getTodayDateKey,
  type DailyChallengeItem,
  type SuiteStats,
} from '../game/suite';
import type { Difficulty } from '../game/types';
import { buildResultSpeechText, speakArabic, type VoiceSettings } from '../game/voice';
import { InteractivePuzzleView } from './InteractivePuzzleView';
import { IQProfileReport } from './IQProfileReport';
import { MatrixCellSVG, SpatialGridSVG, SpatialPromptVisual } from './PuzzleVisuals';
import { SpeakButton } from './SpeakButton';

type ChallengeMode = 'hub' | 'daily' | 'survival' | 'blitz' | 'ten';

interface RapidQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function buildRapidPool(
  extraQuestions: LibraryQuestion[] = [],
  excludedIds: readonly string[] = [],
): RapidQuestion[] {
  const excluded = new Set(excludedIds);
  const iq = QUESTION_BANK.filter(
    (q) => (q.category === 'numbers' || q.category === 'logic') && !excluded.has(q.id),
  ).map(
    (q) => ({
      id: q.id,
      prompt:
        q.category === 'numbers'
          ? `${q.prompt} (${q.sequence.join(' ، ')})`
          : q.category === 'logic' && q.clueLines
            ? `${q.prompt} — ${q.clueLines.join(' ')}`
            : q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    }),
  );
  const pr = PRACTICAL_THEORETICAL_BANK.filter((q) => !excluded.has(q.id)).map((q) => ({
    id: q.id,
    prompt: q.prompt,
    options: [...q.options],
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));
  const lib = extraQuestions.filter((q) => !excluded.has(q.id)).map((q) => ({
    id: q.id,
    prompt: q.prompt,
    options: [...q.options],
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));
  return shuffleArray([...iq, ...pr, ...lib]);
}

interface ChallengeHubProps {
  difficulty: Difficulty;
  suiteStats: SuiteStats;
  voiceSettings: VoiceSettings;
  allQuestions?: LibraryQuestion[];
  usedIds: string[];
  resetCountdown: string;
  onMarkQuestionsUsed: (ids: string[]) => void;
  onResetQuestionUsage: () => void;
  onHome: () => void;
  onConfetti: () => void;
  onConsumeExtraLife: () => boolean;
  onDailyComplete: (score: number, correct: number, dateKey: string, avgTimeSeconds: number) => void;
  onSurvivalComplete: (score: number, solved: number, attempts: number) => void;
  onBlitzComplete: (solved: number, score: number, attempts: number) => void;
  onTenComplete: (solved: number, score: number, avgTimeSeconds: number) => void;
}

export function ChallengeHub({
  difficulty,
  suiteStats,
  voiceSettings,
  allQuestions = [],
  usedIds,
  resetCountdown,
  onMarkQuestionsUsed,
  onResetQuestionUsage,
  onHome,
  onConfetti,
  onConsumeExtraLife,
  onDailyComplete,
  onSurvivalComplete,
  onBlitzComplete,
  onTenComplete,
}: ChallengeHubProps) {
  const todayKey = getTodayDateKey();
  const isDailyDoneToday = suiteStats.dailyCompletedDates.includes(todayKey);

  const [countdown, setCountdown] = useState(() => getNextDailyCountdown());
  const [mode, setMode] = useState<ChallengeMode>('hub');
  const [dailyItems, setDailyItems] = useState<DailyChallengeItem[]>(() =>
    buildDailyChallenge(todayKey, usedIds),
  );
  const [dailyIndex, setDailyIndex] = useState(0);
  const [dailyScore, setDailyScore] = useState(0);
  const [dailyCorrect, setDailyCorrect] = useState(0);
  const [dailySelected, setDailySelected] = useState<number | null>(null);
  const [dailyDone, setDailyDone] = useState(false);
  const [dailyStartMs, setDailyStartMs] = useState(() => Date.now());
  const [dailyAvgTime, setDailyAvgTime] = useState(14);
  const [shaking, setShaking] = useState(false);

  // Survival / Blitz / Ten-in-a-row shared runner state
  const [rapidPool, setRapidPool] = useState<RapidQuestion[]>([]);
  const [rapidIdx, setRapidIdx] = useState(0);
  const [lives, setLives] = useState(3);
  const [extraLifeUsedThisRun, setExtraLifeUsedThisRun] = useState(false);
  const [rapidScore, setRapidScore] = useState(0);
  const [rapidSolved, setRapidSolved] = useState(0);
  const [rapidAttempts, setRapidAttempts] = useState(0);
  const [rapidSelected, setRapidSelected] = useState<number | null>(null);
  const [rapidOver, setRapidOver] = useState(false);
  const [runStartMs, setRunStartMs] = useState(() => Date.now());

  // Blitz state (60 seconds)
  const [blitzSeconds, setBlitzSeconds] = useState(60);
  const [blitzCombo, setBlitzCombo] = useState(0);

  // Live 24h countdown timer for Daily Challenge
  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getNextDailyCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (mode !== 'blitz' || rapidOver) return;
    const timer = window.setInterval(() => {
      setBlitzSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, rapidOver]);

  useEffect(() => {
    if (mode === 'blitz' && blitzSeconds === 0 && !rapidOver) {
      setRapidOver(true);
      onBlitzComplete(rapidSolved, rapidScore, Math.max(1, rapidAttempts));
      if (rapidSolved >= 5) onConfetti();
      soundEngine.playFinish(rapidSolved >= 5);
      if (!voiceSettings.voiceMuted) {
        speakArabic(
          buildResultSpeechText({
            sourceLabel: 'سباق ضد الوقت',
            correct: rapidSolved,
            total: Math.max(1, rapidAttempts),
            score: rapidScore,
          }),
          voiceSettings,
        );
      }
    }
  }, [
    mode,
    blitzSeconds,
    rapidOver,
    rapidSolved,
    rapidScore,
    rapidAttempts,
    onBlitzComplete,
    onConfetti,
    voiceSettings,
  ]);

  const triggerShake = () => {
    setShaking(false);
    window.requestAnimationFrame(() => {
      setShaking(true);
      window.setTimeout(() => setShaking(false), 420);
    });
  };

  const startDaily = (ignoreUsed = false) => {
    setDailyItems(buildDailyChallenge(todayKey, ignoreUsed ? [] : usedIds));
    setMode('daily');
    setDailyIndex(0);
    setDailyScore(0);
    setDailyCorrect(0);
    setDailySelected(null);
    setDailyDone(false);
    setDailyStartMs(Date.now());
    soundEngine.playClick();
  };

  const startSurvival = (ignoreUsed = false) => {
    setRapidPool(buildRapidPool(allQuestions, ignoreUsed ? [] : usedIds));
    setRapidIdx(0);
    setLives(3);
    setExtraLifeUsedThisRun(false);
    setRapidScore(0);
    setRapidSolved(0);
    setRapidAttempts(0);
    setRapidSelected(null);
    setRapidOver(false);
    setRunStartMs(Date.now());
    setMode('survival');
    soundEngine.playClick();
  };

  const startBlitz = (ignoreUsed = false) => {
    setRapidPool(buildRapidPool(allQuestions, ignoreUsed ? [] : usedIds));
    setRapidIdx(0);
    setBlitzSeconds(60);
    setBlitzCombo(0);
    setRapidScore(0);
    setRapidSolved(0);
    setRapidAttempts(0);
    setRapidSelected(null);
    setRapidOver(false);
    setRunStartMs(Date.now());
    setMode('blitz');
    soundEngine.playClick();
  };

  const startTen = (ignoreUsed = false) => {
    setRapidPool(buildRapidPool(allQuestions, ignoreUsed ? [] : usedIds).slice(0, 10));
    setRapidIdx(0);
    setRapidScore(0);
    setRapidSolved(0);
    setRapidAttempts(0);
    setRapidSelected(null);
    setRapidOver(false);
    setRunStartMs(Date.now());
    setMode('ten');
    soundEngine.playClick();
  };

  const advanceDaily = () => {
    soundEngine.playClick();
    if (dailyIndex + 1 >= dailyItems.length) {
      const avgTime = Math.max(
        5,
        Math.round(((Date.now() - dailyStartMs) / 1000 / dailyItems.length) * 10) / 10,
      );
      setDailyAvgTime(avgTime);
      setDailyDone(true);
      onDailyComplete(dailyScore, dailyCorrect, todayKey, avgTime);
      if (dailyCorrect >= 3) onConfetti();
      soundEngine.playFinish(dailyCorrect >= 4);
      if (!voiceSettings.voiceMuted) {
        speakArabic(
          buildResultSpeechText({
            sourceLabel: 'تحدي اليوم',
            correct: dailyCorrect,
            total: dailyItems.length,
            score: dailyScore,
          }),
          voiceSettings,
        );
      }
      return;
    }
    setDailyIndex((p) => p + 1);
    setDailySelected(null);
  };

  const handleUseShopLife = () => {
    if (mode !== 'survival' || extraLifeUsedThisRun) return;
    if (onConsumeExtraLife()) {
      setLives((prev) => prev + 1);
      setExtraLifeUsedThisRun(true);
      soundEngine.playHint();
    }
  };

  const handleRapidAnswer = (optIdx: number) => {
    if (rapidSelected !== null || rapidOver) return;
    const q = rapidPool[rapidIdx];
    if (!q) return;
    if (!q) return;
    onMarkQuestionsUsed([q.id]);
    const isCorrect = optIdx === q.correctIndex;
    setRapidSelected(optIdx);
    const nextAttempts = rapidAttempts + 1;
    setRapidAttempts(nextAttempts);

    if (mode === 'survival') {
      if (isCorrect) {
        setRapidSolved((p) => p + 1);
        setRapidScore((p) => p + 150);
        soundEngine.playCorrect();
      } else {
        const nextLives = lives - 1;
        setLives(nextLives);
        soundEngine.playWrong();
        triggerShake();
        if (nextLives <= 0) {
          window.setTimeout(() => {
            setRapidOver(true);
            onSurvivalComplete(rapidScore, rapidSolved, nextAttempts);
            if (rapidSolved >= 5) onConfetti();
            soundEngine.playFinish(rapidSolved >= 5);
            if (!voiceSettings.voiceMuted) {
              speakArabic(
                buildResultSpeechText({
                  sourceLabel: 'تحدي السلسلة',
                  correct: rapidSolved,
                  total: nextAttempts,
                  score: rapidScore,
                }),
                voiceSettings,
              );
            }
          }, 550);
        }
      }
    } else if (mode === 'blitz') {
      if (isCorrect) {
        const nextCombo = blitzCombo + 1;
        setBlitzCombo(nextCombo);
        setRapidSolved((p) => p + 1);
        setRapidScore((p) => p + 100 + Math.min(nextCombo, 5) * 20);
        soundEngine.playCorrect();
      } else {
        setBlitzCombo(0);
        soundEngine.playWrong();
        triggerShake();
      }
      window.setTimeout(() => {
        if (rapidIdx + 1 >= rapidPool.length) {
          setRapidOver(true);
          onBlitzComplete(
            rapidSolved + (isCorrect ? 1 : 0),
            rapidScore + (isCorrect ? 100 + Math.min(blitzCombo + 1, 5) * 20 : 0),
            nextAttempts,
          );
          return;
        }
        setRapidIdx((p) => p + 1);
        setRapidSelected(null);
      }, 320);
    } else if (mode === 'ten') {
      if (isCorrect) {
        setRapidSolved((p) => p + 1);
        setRapidScore((p) => p + 150);
        soundEngine.playCorrect();
      } else {
        soundEngine.playWrong();
        triggerShake();
      }
    }
  };

  const advanceTen = () => {
    soundEngine.playClick();
    if (rapidIdx + 1 >= Math.min(10, rapidPool.length)) {
      const avgTime = Math.max(2, Math.round(((Date.now() - runStartMs) / 1000 / 10) * 10) / 10);
      setRapidOver(true);
      onTenComplete(rapidSolved, rapidScore, avgTime);
      if (rapidSolved >= 6) onConfetti();
      soundEngine.playFinish(rapidSolved >= 7);
      if (!voiceSettings.voiceMuted) {
        speakArabic(
          buildResultSpeechText({
            sourceLabel: 'تحدي 10 أسئلة متتالية',
            correct: rapidSolved,
            total: Math.min(10, rapidPool.length),
            score: rapidScore,
          }),
          voiceSettings,
        );
      }
      return;
    }
    setRapidIdx((p) => p + 1);
    setRapidSelected(null);
  };

  if (mode === 'hub') {
    return (
      <div className="min-h-screen w-full flex flex-col pb-28">
        <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              data-back-home="true"
              onClick={onHome}
              aria-label="رجوع للرئيسية"
              className="min-h-[42px] px-3 rounded-xl border border-white/12 bg-white/6 text-[#E2E8F0] hover:text-white hover:bg-white/12 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4 text-[#A78BFA]" />
              <span className="hidden sm:inline">رجوع للرئيسية</span>
              <span className="sm:hidden">الرئيسية</span>
            </button>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white">تحدي اليوم والمنافسة</h1>
              <p className="text-xs sm:text-sm text-[#94A3B8]">
                أربعة أنماط تحدٍ متنوعة لكسب الخبرة والعملات والأوسمة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs sm:text-sm text-[#CBD5E1] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#A78BFA]" />
              <span>التجديد خلال: <strong className="text-white" dir="ltr">{countdown.formatted}</strong></span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#FBBF24]" />
              <span>سلسلة الأيام: <strong className="text-white">{suiteStats.dailyStreak}</strong></span>
            </span>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-7">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. Daily Challenge */}
            <section className="glass-panel rounded-2xl p-6 flex flex-col justify-between border-[#8B5CF6]/35">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 border border-[#8B5CF6]/40 text-[#C4B5FD] flex items-center justify-center">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-[#A78BFA] tabular-nums" dir="ltr">
                    {countdown.formatted}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-white">تحدي اليوم</h2>
                <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                  5 أسئلة مختارة تتجدد كل 24 ساعة وتجمع بين اختبار الذكاء، التفكير العملي، التفاعل، و«من أنا؟».
                </p>
                <div className="mt-4 text-xs text-[#94A3B8] tabular-nums">
                  {todayKey} · {isDailyDoneToday ? 'مكتمل اليوم ✓' : 'متاح الآن'}
                </div>
              </div>
              <button
                type="button"
                data-start-daily="true"
                onClick={() => startDaily()}
                className="mt-6 min-h-[50px] w-full rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-semibold transition-opacity cursor-pointer"
              >
                {isDailyDoneToday ? 'إعادة تحدي اليوم' : 'ابدأ تحدي اليوم'}
              </button>
            </section>

            {/* 2. Ten Questions Streak */}
            <section className="glass-panel rounded-2xl p-6 flex flex-col justify-between border-[#3B82F6]/30">
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#2563EB]/20 border border-[#60A5FA]/35 text-[#93C5FD] flex items-center justify-center">
                  <ListChecks className="w-5 h-5" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-white">تحدي 10 أسئلة متتالية</h2>
                <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                  عشرة أسئلة متنوعة من مكتبة الألغاز والتاريخ والمنطق في جولة مركزة مع تقرير قدرات فوري ونطق النتيجة.
                </p>
                <div className="mt-4 text-xs text-[#94A3B8]">
                  جولة متوازنة · مكافأة عملات وخبرة مضاعفة عند 8 من 10 فأكثر
                </div>
              </div>
              <button
                type="button"
                data-start-ten="true"
                onClick={() => startTen()}
                className="mt-6 min-h-[50px] w-full rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white font-semibold transition-colors cursor-pointer"
              >
                ابدأ تحدي 10 أسئلة
              </button>
            </section>

            {/* 3. Survival (تحدي السلسلة) */}
            <section className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="w-12 h-12 rounded-xl bg-[#DC2626]/20 border border-[#EF4444]/35 text-[#FCA5A5] flex items-center justify-center">
                    <Heart className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-[#FCA5A5] tabular-nums">
                    حياة إضافية بالمتجر: {suiteStats.inventory.extraLives}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-white">تحدي السلسلة (كم سؤالاً تتحمل؟)</h2>
                <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                  واصل الحل بأقل أخطاء ممكنة مع 3 أرواح أساسية، ويمكنك تفعيل «حياة إضافية» من المتجر أثناء اللعب لتصمد أكثر.
                </p>
                <div className="mt-4 text-xs text-[#94A3B8] tabular-nums">
                  أعلى نتيجة محفوظة: {suiteStats.survivalBestScore} نقطة
                </div>
              </div>
              <button
                type="button"
                data-start-survival="true"
                onClick={() => startSurvival()}
                className="mt-6 min-h-[50px] w-full rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white font-semibold transition-colors cursor-pointer"
              >
                ابدأ تحدي السلسلة
              </button>
            </section>

            {/* 4. Blitz (سباق ضد الوقت) */}
            <section className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#D97706]/20 border border-[#F59E0B]/35 text-[#FCD34D] flex items-center justify-center">
                  <Timer className="w-5 h-5" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-white">سباق ضد الوقت (60 ثانية)</h2>
                <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                  حل أكبر عدد ممكن من الألغاز والأسئلة خلال دقيقة واحدة مع مضاعف سرعة للإجابات الصحيحة المتتالية.
                </p>
                <div className="mt-4 text-xs text-[#94A3B8] tabular-nums">
                  أفضل رقم قياسي: {suiteStats.blitzBestSolved} إجابات صحيحة
                </div>
              </div>
              <button
                type="button"
                data-start-blitz="true"
                onClick={() => startBlitz()}
                className="mt-6 min-h-[50px] w-full rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white font-semibold transition-colors cursor-pointer"
              >
                ابدأ سباق الوقت
              </button>
            </section>
          </div>
        </main>
      </div>
    );
  }

  // ======================== DAILY RUNNER ========================
  if (mode === 'daily') {
    if (dailyItems.length === 0) {
      return (
        <main className="min-h-screen w-full flex items-center justify-center px-4 pb-20">
          <section className="glass-panel max-w-lg w-full rounded-2xl p-6 text-center space-y-4 animate-panel-enter">
            <h1 className="font-display text-2xl font-bold text-white">أكملت جميع الأسئلة المتاحة اليوم!</h1>
            <p className="text-sm text-[#CBD5E1]">
              يتجدد سجل الأسئلة خلال <span className="font-bold text-[#FDE68A] tabular-nums">{resetCountdown}</span>.
            </p>
            <button
              type="button"
              onClick={() => {
                onResetQuestionUsage();
                startDaily(true);
              }}
              className="min-h-[46px] px-5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-sm font-bold cursor-pointer"
            >
              إعادة تعيين السجل
            </button>
          </section>
        </main>
      );
    }
    if (dailyDone) {
      const report = buildIQProfileReport({
        sourceLabel: 'تحدي اليوم',
        correctCount: dailyCorrect,
        totalCount: dailyItems.length,
        avgTimeSeconds: dailyAvgTime,
        timeLimitSeconds: 30,
        difficulty,
        score: dailyScore,
        historicalDomains: suiteStats.domainScores,
      });

      return (
        <div className="min-h-screen w-full pt-8 pb-28 px-4 sm:px-6">
          <div className="w-full max-w-4xl mx-auto space-y-6 animate-panel-enter">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#94A3B8] tabular-nums">
                  {todayKey} · التحدي القادم خلال <span dir="ltr">{countdown.formatted}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  أكملت تحدي اليوم بنجاح!
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode('hub')}
                  className="min-h-[46px] px-5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white font-semibold cursor-pointer"
                >
                  التحديات
                </button>
                <button
                  type="button"
                  onClick={onHome}
                  className="min-h-[46px] px-4 rounded-xl bg-white/6 border border-white/12 text-[#E2E8F0] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-4 h-4 text-[#A78BFA]" />
                  <span>رجوع للرئيسية</span>
                </button>
              </div>
            </div>
            <IQProfileReport
              report={report}
              streak={suiteStats.dailyStreak}
              unlockedBadges={suiteStats.unlockedAchievements}
            />
          </div>
        </div>
      );
    }

    const item = dailyItems[dailyIndex];
    const spokenDaily =
      item.type === 'whoami'
        ? `من أنا؟ ${item.data.clues.slice(0, 3).join('. ')}`
        : item.type === 'interactive'
          ? item.data.prompt
          : item.data.prompt;

    return (
      <div className="min-h-screen w-full flex flex-col pb-12">
        <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onHome}
              className="min-h-[40px] px-3 rounded-xl border border-white/12 bg-white/6 text-xs font-semibold text-[#E2E8F0] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>رجوع للرئيسية</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('hub')}
              className="text-xs font-semibold text-[#94A3B8] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
          <div className="font-display text-base sm:text-lg font-bold text-white tabular-nums">
            تحدي اليوم · {dailyIndex + 1} من {dailyItems.length}
          </div>
          <div className="text-sm font-semibold text-[#A78BFA] tabular-nums">{dailyScore} نقطة</div>
        </header>

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6">
          <article className={`glass-panel rounded-2xl p-5 sm:p-8 animate-panel-enter ${shaking ? 'animate-shake border-[#EF4444]/60' : ''}`}>
            {item.type === 'interactive' ? (
              <InteractivePuzzleView
                puzzle={item.data}
                onComplete={(ok, _hint, pts) => {
                  onMarkQuestionsUsed([item.data.id]);
                  if (ok) {
                    setDailyCorrect((p) => p + 1);
                    setDailyScore((p) => p + pts);
                    onConfetti();
                  }
                }}
                onNext={advanceDaily}
                nextLabel={dailyIndex + 1 >= dailyItems.length ? 'عرض التقرير' : 'التالي'}
              />
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#A78BFA]">
                    {item.type === 'whoami'
                      ? `من أنا؟ · ${item.data.category}`
                      : item.type === 'practical'
                        ? 'لغز عملي / نظري'
                        : 'سؤال ذكاء'}
                  </div>
                  <SpeakButton text={spokenDaily} voiceSettings={voiceSettings} label="اسمع السؤال" />
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                  {item.type === 'whoami' ? 'خمّن من أنا من خلال التلميحات التالية:' : item.data.prompt}
                </h2>

                {item.type === 'whoami' && (
                  <ul className="glass-subtle rounded-xl divide-y divide-white/10 px-4">
                    {item.data.clues.slice(0, 3).map((clue, idx) => (
                      <li key={idx} className="py-3 text-sm sm:text-base text-[#F1F5F9]">
                        {idx + 1}. {clue}
                      </li>
                    ))}
                  </ul>
                )}

                {item.type === 'iq' && item.data.category === 'patterns' && (
                  <div dir="ltr" className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-white/5 border border-white/10 max-w-[300px] mx-auto">
                    {item.data.matrix.map((cell, ci) =>
                      cell ? (
                        <div key={ci} className="aspect-square rounded-lg bg-white/95 border border-white/25 p-1">
                          <MatrixCellSVG spec={cell} />
                        </div>
                      ) : (
                        <div key={ci} className="aspect-square rounded-lg bg-[#7C3AED]/20 border-2 border-dashed border-[#A78BFA] flex items-center justify-center font-display text-2xl font-bold text-[#C4B5FD]">
                          ؟
                        </div>
                      ),
                    )}
                  </div>
                )}

                {item.type === 'iq' && item.data.category === 'numbers' && (
                  <div dir="ltr" className="flex flex-wrap items-center justify-center gap-2 py-4 rounded-xl bg-white/5 border border-white/10">
                    {item.data.sequence.map((s, si) => (
                      <span
                        key={si}
                        className={`min-w-[50px] h-12 px-2 rounded-lg font-display text-xl font-bold flex items-center justify-center tabular-nums ${
                          typeof s === 'string'
                            ? 'bg-[#7C3AED]/25 border-2 border-dashed border-[#A78BFA] text-[#C4B5FD]'
                            : 'bg-white/10 border border-white/15 text-white'
                        }`}
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}

                {item.type === 'iq' && item.data.category === 'spatial' && (
                  <div className="glass-subtle rounded-xl py-4">
                    <SpatialPromptVisual spatial={item.data.spatial} />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {item.data.options.map((opt, oi) => {
                    const isRight = oi === item.data.correctIndex;
                    const isSel = dailySelected === oi;
                    const isVisual =
                      (item.type === 'iq' && item.data.category === 'patterns') ||
                      (item.type === 'iq' &&
                        item.data.category === 'spatial' &&
                        (item.data.spatial.kind === 'rotate' || item.data.spatial.kind === 'mirror'));
                    let cls = 'bg-white/6 border-white/12 text-[#F1F5F9] hover:border-[#8B5CF6]';
                    if (dailySelected !== null) {
                      if (isRight) cls = 'bg-[#059669]/20 border-[#10B981] text-[#6EE7B7]';
                      else if (isSel) cls = 'bg-[#DC2626]/20 border-[#EF4444] text-[#FCA5A5]';
                      else cls = 'bg-white/4 border-white/8 text-[#64748B]';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={dailySelected !== null}
                        onClick={() => {
                          onMarkQuestionsUsed([item.data.id]);
                          setDailySelected(oi);
                          if (isRight) {
                            setDailyCorrect((p) => p + 1);
                            setDailyScore((p) => p + 200);
                            soundEngine.playCorrect();
                            onConfetti();
                          } else {
                            soundEngine.playWrong();
                            triggerShake();
                          }
                        }}
                        className={`min-h-[58px] px-4 py-3 rounded-xl border-2 text-right font-semibold text-sm sm:text-base flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        {isVisual && item.type === 'iq' && item.data.category === 'patterns' ? (
                          <div className="w-16 h-16 mx-auto rounded-lg bg-white/95 p-1">
                            <MatrixCellSVG spec={item.data.optionCells[oi]} />
                          </div>
                        ) : isVisual &&
                          item.type === 'iq' &&
                          item.data.category === 'spatial' &&
                          (item.data.spatial.kind === 'rotate' || item.data.spatial.kind === 'mirror') ? (
                          <div className="w-16 h-16 mx-auto rounded-lg bg-white/95 p-1">
                            <SpatialGridSVG
                              cells={item.data.spatial.options[oi].cells}
                              accentCell={item.data.spatial.options[oi].accentCell}
                            />
                          </div>
                        ) : (
                          <span>{opt}</span>
                        )}
                        {dailySelected !== null && isRight && <Check className="w-4 h-4 text-[#34D399] shrink-0" />}
                        {dailySelected !== null && isSel && !isRight && <X className="w-4 h-4 text-[#F87171] shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {dailySelected !== null && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/10">
                    <p className="text-sm text-[#E2E8F0]">
                      {item.type === 'whoami' ? item.data.fact : item.data.explanation}
                    </p>
                    <button
                      type="button"
                      onClick={advanceDaily}
                      className="min-h-[46px] px-6 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
                    >
                      <span>{dailyIndex + 1 >= dailyItems.length ? 'عرض التقرير' : 'التالي'}</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </article>
        </main>
      </div>
    );
  }

  // ======================== SURVIVAL / BLITZ / TEN RUNNER ========================
  if (rapidPool.length === 0) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center px-4 pb-20">
        <section className="glass-panel max-w-lg w-full rounded-2xl p-6 text-center space-y-4 animate-panel-enter">
          <h1 className="font-display text-2xl font-bold text-white">أكملت جميع الأسئلة المتاحة اليوم!</h1>
          <p className="text-sm text-[#CBD5E1]">
            يتجدد سجل الأسئلة خلال <span className="font-bold text-[#FDE68A] tabular-nums">{resetCountdown}</span>.
          </p>
          <button
            type="button"
            onClick={() => {
              onResetQuestionUsage();
              if (mode === 'survival') startSurvival(true);
              else if (mode === 'blitz') startBlitz(true);
              else startTen(true);
            }}
            className="min-h-[46px] px-5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-sm font-bold cursor-pointer"
          >
            إعادة تعيين السجل
          </button>
        </section>
      </main>
    );
  }

  if (rapidOver) {
    const safeAttempts = Math.max(1, rapidAttempts);
    const sourceLabel =
      mode === 'survival'
        ? 'تحدي السلسلة (البقاء)'
        : mode === 'ten'
          ? 'تحدي 10 أسئلة متتالية'
          : 'سباق ضد الوقت (60 ثانية)';
    const report = buildIQProfileReport({
      sourceLabel,
      correctCount: rapidSolved,
      totalCount: safeAttempts,
      avgTimeSeconds: mode === 'blitz' ? Math.max(2, Math.round((60 / safeAttempts) * 10) / 10) : 10,
      timeLimitSeconds: mode === 'blitz' ? 12 : 25,
      difficulty,
      score: rapidScore,
      historicalDomains: suiteStats.domainScores,
    });

    return (
      <div className="min-h-screen w-full pt-8 pb-28 px-4 sm:px-6">
        <div className="w-full max-w-4xl mx-auto space-y-6 animate-panel-enter">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#94A3B8]">انتهى {sourceLabel}</div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                تقرير قدراتك بعد التحدي
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (mode === 'survival') startSurvival();
                  else if (mode === 'ten') startTen();
                  else startBlitz();
                }}
                className="min-h-[46px] px-5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>محاولة جديدة</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('hub')}
                className="min-h-[46px] px-4 rounded-xl bg-white/8 border border-white/12 text-white font-semibold cursor-pointer"
              >
                التحديات
              </button>
              <button
                type="button"
                onClick={onHome}
                className="min-h-[46px] px-4 rounded-xl bg-white/6 border border-white/12 text-[#E2E8F0] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4 text-[#A78BFA]" />
                <span>رجوع للرئيسية</span>
              </button>
            </div>
          </div>

          <IQProfileReport
            report={report}
            streak={suiteStats.dailyStreak}
            unlockedBadges={suiteStats.unlockedAchievements}
          />
        </div>
      </div>
    );
  }

  const rapidQ = rapidPool[rapidIdx];
  if (!rapidQ) {
    return <main className="min-h-screen w-full" aria-live="polite" />;
  }
  return (
    <div className="min-h-screen w-full flex flex-col pb-12">
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onHome}
            className="min-h-[40px] px-3 rounded-xl border border-white/12 bg-white/6 text-xs font-semibold text-[#E2E8F0] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-[#A78BFA]" />
            <span>رجوع للرئيسية</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('hub')}
            className="text-xs font-semibold text-[#94A3B8] hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>

        {mode === 'survival' ? (
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1" aria-label={`الأرواح المتبقية ${lives}`}>
              {Array.from({ length: Math.max(3, lives) }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-5 h-5 ${i < lives ? 'fill-[#EF4444] text-[#EF4444]' : 'text-white/20'}`}
                />
              ))}
            </div>
            {suiteStats.inventory.extraLives > 0 && !extraLifeUsedThisRun && lives <= 2 && (
              <button
                type="button"
                onClick={handleUseShopLife}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#DC2626]/20 border border-[#EF4444]/40 text-[11px] font-bold text-[#FCA5A5] hover:bg-[#DC2626]/30 cursor-pointer"
              >
                +1 حياة ({suiteStats.inventory.extraLives})
              </button>
            )}
          </div>
        ) : mode === 'ten' ? (
          <div className="font-display text-lg font-bold text-white tabular-nums">
            {rapidIdx + 1} <span className="text-sm text-[#94A3B8]">من</span> {Math.min(10, rapidPool.length)}
          </div>
        ) : (
          <div className={`font-display text-2xl font-bold tabular-nums ${blitzSeconds <= 10 ? 'text-[#F87171]' : 'text-white'}`}>
            {blitzSeconds} ث
          </div>
        )}

        <div className="text-sm font-semibold text-[#A78BFA] tabular-nums">
          {rapidScore} نقطة{mode === 'blitz' && blitzCombo >= 2 ? ` · ×${blitzCombo}` : ''}
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6">
        {rapidQ && (
          <article className={`glass-panel rounded-2xl p-5 sm:p-8 space-y-5 ${shaking ? 'animate-shake border-[#EF4444]/60' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#A78BFA]">
                {mode === 'survival'
                  ? `السلسلة الحالية: ${rapidSolved}`
                  : mode === 'ten'
                    ? 'تحدي 10 أسئلة متتالية'
                    : 'سباق ضد الوقت'}
              </span>
              <SpeakButton text={rapidQ.prompt} voiceSettings={voiceSettings} label="اسمع السؤال" />
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              {rapidQ.prompt}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {rapidQ.options.map((opt, idx) => {
                const isRight = idx === rapidQ.correctIndex;
                const isSel = rapidSelected === idx;
                let cls = 'bg-white/6 border-white/12 text-[#F1F5F9] hover:border-[#8B5CF6]';
                if (rapidSelected !== null) {
                  if (isRight) cls = 'bg-[#059669]/20 border-[#10B981] text-[#6EE7B7]';
                  else if (isSel) cls = 'bg-[#DC2626]/20 border-[#EF4444] text-[#FCA5A5]';
                  else cls = 'bg-white/4 border-white/8 text-[#64748B]';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={rapidSelected !== null}
                    onClick={() => handleRapidAnswer(idx)}
                    className={`min-h-[58px] px-4 py-3 rounded-xl border-2 text-right font-semibold text-sm sm:text-base transition-all cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {(mode === 'survival' || mode === 'ten') && rapidSelected !== null && (mode === 'ten' || lives > 0) && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/10">
                <p className="text-sm text-[#E2E8F0]">{rapidQ.explanation}</p>
                <button
                  type="button"
                  onClick={() => {
                    if (mode === 'ten') {
                      advanceTen();
                    } else if (rapidIdx + 1 >= rapidPool.length) {
                      setRapidOver(true);
                      onSurvivalComplete(rapidScore, rapidSolved, Math.max(1, rapidAttempts));
                    } else {
                      setRapidIdx((p) => p + 1);
                      setRapidSelected(null);
                    }
                  }}
                  className="min-h-[46px] px-6 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-sm font-semibold shrink-0 cursor-pointer"
                >
                  {mode === 'ten' && rapidIdx + 1 >= Math.min(10, rapidPool.length) ? 'عرض النتيجة' : 'التالي'}
                </button>
              </div>
            )}
          </article>
        )}
      </main>
    </div>
  );
}
