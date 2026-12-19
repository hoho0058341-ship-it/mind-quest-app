import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  HelpCircle,
  Home,
  Lightbulb,
  RotateCcw,
  Scissors,
  Sparkles,
  X,
} from 'lucide-react';
import { shuffleArray } from '../game/engine';
import { pickCoachMessage, type CoachMood } from '../game/gamification';
import { buildIQProfileReport, type DomainScores } from '../game/iqProfile';
import {
  BUNDLED_LIBRARY,
  WHOAMI_SUBCATEGORIES,
  WHOAMI_SUBCATEGORY_LABELS,
  pickWhoAmIDiverseQuestions,
  type LibraryQuestion,
  type WhoAmISubCategory,
} from '../game/library';
import { DIFFICULTY_LABELS } from '../game/questions';
import { soundEngine } from '../game/sound';
import {
  getWhoAmICluePoints,
  getWhoAmIFirstLetterHint,
  isWhoAmIGuessCorrect,
} from '../game/suite';
import type { Difficulty } from '../game/types';
import { buildResultSpeechText, speakArabic, type VoiceSettings } from '../game/voice';
import type { WhoAmIItem } from '../game/whoami';
import { CoachBanner } from './CoachBanner';
import { IQProfileReport } from './IQProfileReport';
import { SpeakButton } from './SpeakButton';

interface WhoAmIGameProps {
  difficulty: Difficulty;
  dailyStreak: number;
  unlockedBadges: string[];
  domainScores: DomainScores;
  voiceSettings: VoiceSettings;
  coachEnabled: boolean;
  historicalItems?: LibraryQuestion[];
  usedIds: string[];
  resetCountdown: string;
  onMarkQuestionsUsed: (ids: string[]) => void;
  onResetQuestionUsage: () => void;
  onChangeDifficulty: (d: Difficulty) => void;
  onHome: () => void;
  onConfetti: () => void;
  onFinishRound: (result: {
    score: number;
    correct: number;
    firstClueWins: number;
    total: number;
    avgTimeSeconds: number;
  }) => void;
}

const SHORT_SUBCATEGORY_LABELS: Record<WhoAmISubCategory, string> = {
  historical: 'شخصيات تاريخية',
  professions: 'مهن',
  animals: 'حيوانات',
  places: 'أماكن',
  objects: 'أشياء',
};

function convertLibraryItemToWhoAmI(q: LibraryQuestion): WhoAmIItem {
  const answer = (q.answerText ?? q.options[q.correctIndex] ?? '').trim();
  const baseOptions =
    q.options.length >= 4 ? q.options.slice(0, 4) : [...q.options];
  while (baseOptions.length < 4) {
    baseOptions.push(answer);
  }
  const indexed = baseOptions.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  const shuffled = shuffleArray(indexed);
  const nextCorrectIndex = Math.max(
    0,
    shuffled.findIndex((o) => o.isCorrect),
  );

  const subLabel = q.subCategory
    ? WHOAMI_SUBCATEGORY_LABELS[q.subCategory]
    : 'متنوع';

  return {
    id: q.id,
    difficulty: q.difficulty,
    category: subLabel,
    clues: [
      q.clues?.[0] ?? q.prompt,
      q.clues?.[1] ?? q.hint,
      q.clues?.[2] ?? 'تأمل التلميحات السابقة للوصول إلى الإجابة الدقيقة.',
      q.hint,
    ],
    answer,
    aliases: [answer],
    options: [
      shuffled[0]?.text ?? '',
      shuffled[1]?.text ?? '',
      shuffled[2]?.text ?? '',
      shuffled[3]?.text ?? '',
    ] as [string, string, string, string],
    correctIndex: nextCorrectIndex,
    fact: q.explanation,
  };
}

function buildWhoAmIRoundDeck(
  pool: readonly LibraryQuestion[],
  difficulty: Difficulty,
  subFilter: WhoAmISubCategory | 'all',
  excludeIds: readonly string[],
): WhoAmIItem[] {
  const picked = pickWhoAmIDiverseQuestions(pool, {
    count: 5,
    difficulty,
    subCategory: subFilter,
    excludeIds,
  });
  return picked.map(convertLibraryItemToWhoAmI);
}

export function WhoAmIGame({
  difficulty,
  dailyStreak,
  unlockedBadges,
  domainScores,
  voiceSettings,
  coachEnabled,
  historicalItems = [],
  usedIds,
  resetCountdown,
  onMarkQuestionsUsed,
  onResetQuestionUsage,
  onChangeDifficulty,
  onHome,
  onConfetti,
  onFinishRound,
}: WhoAmIGameProps) {
  const sourcePool = useMemo(() => {
    const passed = historicalItems.filter(
      (q) => q.category === 'whoami' && (q.clues?.length ?? 0) >= 3,
    );
    if (passed.length >= 50) return passed;
    return BUNDLED_LIBRARY.filter(
      (q) => q.category === 'whoami' && (q.clues?.length ?? 0) >= 3,
    );
  }, [historicalItems]);

  const subCategoryCounts = useMemo(() => {
    const counts: Record<WhoAmISubCategory, number> = {
      historical: 0,
      professions: 0,
      animals: 0,
      places: 0,
      objects: 0,
    };
    for (const q of sourcePool) {
      if (q.subCategory && q.subCategory in counts) {
        counts[q.subCategory] += 1;
      }
    }
    return counts;
  }, [sourcePool]);

  const [subFilter, setSubFilter] = useState<WhoAmISubCategory | 'all'>('all');
  const [deck, setDeck] = useState<WhoAmIItem[]>(() =>
    buildWhoAmIRoundDeck(sourcePool, difficulty, 'all', usedIds),
  );
  const [seenIds, setSeenIds] = useState<string[]>(() =>
    [...usedIds, ...deck.map((item) => item.id)],
  );
  const [coachState, setCoachState] = useState<{ mood: CoachMood; text: string }>({
    mood: 'welcome',
    text: pickCoachMessage('welcome', 0.2),
  });
  const [index, setIndex] = useState(0);
  // 3 progressive stages (clues[0..2]); clues[3] serves as Smart Hint extra info!
  const [cluesShown, setCluesShown] = useState(1);
  const [guessText, setGuessText] = useState('');
  const [useChoices, setUseChoices] = useState(true);
  const [smartHintOpen, setSmartHintOpen] = useState(false);
  const [smartHintLetter, setSmartHintLetter] = useState(false);
  const [smartHintExtra, setSmartHintExtra] = useState(false);
  const [eliminated, setEliminated] = useState<number[]>([]);
  const [roundState, setRoundState] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [shaking, setShaking] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [firstClueWins, setFirstClueWins] = useState(0);
  const [finished, setFinished] = useState(false);
  const [lastPoints, setLastPoints] = useState(0);
  const [roundStartMs, setRoundStartMs] = useState(() => Date.now());
  const [finalAvgTime, setFinalAvgTime] = useState(12);

  const resetDeck = (
    diff: Difficulty,
    nextSub: WhoAmISubCategory | 'all' = subFilter,
    ignoreUsed = false,
  ) => {
    setSubFilter(nextSub);
    const prevSeen = nextSub === subFilter ? seenIds : usedIds;
    const excludedIds = ignoreUsed ? [] : [...usedIds, ...prevSeen];
    const finalDeck = buildWhoAmIRoundDeck(sourcePool, diff, nextSub, excludedIds);
    const nextIds = finalDeck.map((d) => d.id);
    const mergedSeen = Array.from(new Set([...excludedIds, ...nextIds]));
    setSeenIds(mergedSeen);
    setDeck(finalDeck);
    setIndex(0);
    setCluesShown(1);
    setGuessText('');
    setSmartHintOpen(false);
    setSmartHintLetter(false);
    setSmartHintExtra(false);
    setEliminated([]);
    setRoundState('playing');
    setFeedbackMsg('');
    setShaking(false);
    setScore(0);
    setCorrectCount(0);
    setFirstClueWins(0);
    setFinished(false);
    setLastPoints(0);
    setRoundStartMs(Date.now());
    setCoachState({ mood: 'welcome', text: pickCoachMessage('welcome') });
  };

  const item = deck[index];
  if (!item) {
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
              resetDeck(difficulty, 'all', true);
            }}
            className="min-h-[46px] px-5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            إعادة تعيين السجل
          </button>
        </section>
      </main>
    );
  }
  const smartDeduction = (smartHintLetter ? 45 : 0) + (smartHintExtra ? 45 : 0);
  const potentialPts = Math.max(
    50,
    getWhoAmICluePoints(cluesShown) - smartDeduction - (eliminated.length > 0 ? 40 : 0),
  );

  const triggerShake = () => {
    setShaking(false);
    window.requestAnimationFrame(() => {
      setShaking(true);
      window.setTimeout(() => setShaking(false), 420);
    });
  };

  const handleCorrect = () => {
    onMarkQuestionsUsed([item.id]);
    setRoundState('correct');
    setLastPoints(potentialPts);
    setScore((prev) => prev + potentialPts);
    setCorrectCount((prev) => prev + 1);
    if (cluesShown === 1 && !smartHintLetter && !smartHintExtra) {
      setFirstClueWins((prev) => prev + 1);
    }
    setCoachState({ mood: 'correct', text: pickCoachMessage('correct') });
    soundEngine.playCorrect();
    onConfetti();
  };

  const handleWrongText = () => {
    onMarkQuestionsUsed([item.id]);
    setFeedbackMsg('إجابة غير مطابقة — جرّب كشف مرحلة تلميح أخرى أو استخدام «تلميح ذكي».');
    setCoachState({ mood: 'wrong', text: pickCoachMessage('wrong') });
    soundEngine.playWrong();
    triggerShake();
  };

  const handleTextGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (roundState !== 'playing' || !guessText.trim()) return;
    if (isWhoAmIGuessCorrect(item, guessText)) {
      handleCorrect();
    } else {
      handleWrongText();
    }
  };

  const handleChoiceClick = (idx: number) => {
    if (roundState !== 'playing' || eliminated.includes(idx)) return;
    onMarkQuestionsUsed([item.id]);
    if (idx === item.correctIndex) {
      handleCorrect();
    } else {
      setRoundState('wrong');
      setLastPoints(0);
      setCoachState({ mood: 'wrong', text: pickCoachMessage('wrong') });
      soundEngine.playWrong();
      triggerShake();
    }
  };

  const handleEliminateTwo = () => {
    if (roundState !== 'playing' || eliminated.length > 0) return;
    setUseChoices(true);
    const wrong = [0, 1, 2, 3].filter((i) => i !== item.correctIndex);
    setEliminated(wrong.slice(0, 2));
    soundEngine.playClick();
  };

  const handleRevealStageClue = () => {
    if (roundState !== 'playing' || cluesShown >= 3) return;
    setCluesShown((prev) => prev + 1);
    setFeedbackMsg('');
    soundEngine.playHint();
  };

  const handleNext = () => {
    soundEngine.playClick();
    if (index + 1 >= deck.length) {
      const elapsedSec = Math.max(8, (Date.now() - roundStartMs) / 1000);
      const avgTime = Math.round((elapsedSec / deck.length) * 10) / 10;
      setFinalAvgTime(avgTime);
      setFinished(true);
      onFinishRound({
        score,
        correct: correctCount,
        firstClueWins,
        total: deck.length,
        avgTimeSeconds: avgTime,
      });
      if (correctCount >= Math.ceil(deck.length * 0.6)) {
        onConfetti();
      }
      soundEngine.playFinish(correctCount >= 4);
      if (!voiceSettings.voiceMuted) {
        speakArabic(
          buildResultSpeechText({
            sourceLabel: 'لعبة من أنا؟',
            correct: correctCount,
            total: deck.length,
            score,
          }),
          voiceSettings,
        );
      }
      return;
    }
    setIndex((prev) => prev + 1);
    setCluesShown(1);
    setGuessText('');
    setSmartHintOpen(false);
    setSmartHintLetter(false);
    setSmartHintExtra(false);
    setEliminated([]);
    setRoundState('playing');
    setFeedbackMsg('');
    setLastPoints(0);
  };

  if (finished) {
    const knowledgeScore = Math.round((correctCount / Math.max(1, deck.length)) * 100);
    const report = buildIQProfileReport({
      sourceLabel: 'لعبة من أكون؟',
      correctCount,
      totalCount: deck.length,
      avgTimeSeconds: finalAvgTime,
      timeLimitSeconds: 30,
      difficulty,
      score,
      domainOverrides: {
        knowledge: Math.min(100, Math.max(30, knowledgeScore)),
      },
      historicalDomains: domainScores,
    });

    return (
      <div className="min-h-screen w-full py-8 sm:py-12 px-4 sm:px-6">
        <div className="w-full max-w-4xl mx-auto space-y-6 animate-panel-enter">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs sm:text-sm text-[#94A3B8]">
                انتهت الجولة · مستوى {DIFFICULTY_LABELS[difficulty]} · من أول تلميح: {firstClueWins}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                تقرير أدائك في «من أكون؟»
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => resetDeck(difficulty)}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>جولة جديدة</span>
              </button>
              <button
                type="button"
                onClick={onHome}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-white font-semibold cursor-pointer"
              >
                الرئيسية
              </button>
            </div>
          </div>

          <IQProfileReport
            report={report}
            streak={dailyStreak}
            unlockedBadges={unlockedBadges}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col">
      {/* Compact Header */}
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-back-home="true"
            onClick={onHome}
            className="min-h-[42px] px-3 rounded-xl border border-white/12 bg-white/6 text-[#E2E8F0] hover:text-white hover:bg-white/12 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap"
            aria-label="رجوع للرئيسية"
          >
            <Home className="w-4 h-4 text-[#A78BFA]" />
            <span className="hidden sm:inline">رجوع للرئيسية</span>
            <span className="sm:hidden">الرئيسية</span>
          </button>
          <div>
            <div className="text-xs text-[#94A3B8] flex flex-wrap items-center gap-1.5">
              <span>من أنا؟ · {item.category}</span>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span
                data-whoami-id={item.id}
                className="font-mono text-[11px] text-[#6EE7B7] bg-[#059669]/15 border border-[#34D399]/30 px-1.5 py-0.5 rounded-md tabular-nums"
              >
                {item.id}
              </span>
            </div>
            <div className="font-display text-lg sm:text-xl font-bold text-white tabular-nums">
              لغز {index + 1} من {deck.length} · <span className="text-[#A78BFA]">{score} نقطة</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Difficulty segmented switch */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  onChangeDifficulty(d);
                  resetDeck(d, subFilter);
                }}
                className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  difficulty === d
                    ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                {DIFFICULTY_LABELS[d]}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-12 space-y-4">
        {/* Subcategory Selector Bar — default randomly picks subcategories first */}
        <section
          aria-label="تصنيفات من أنا الفرعية"
          className="glass-subtle rounded-2xl p-3 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#CBD5E1]">
            <span className="font-semibold text-white">اختر التصنيف الفرعي</span>
            <span className="text-[#94A3B8]">
              {subFilter === 'all'
                ? 'يختار عشوائياً من التصنيفات الفرعية أولاً لضمان التنوع'
                : `تصفية حسب: ${WHOAMI_SUBCATEGORY_LABELS[subFilter]}`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="التصنيفات الفرعية">
            <button
              type="button"
              role="tab"
              aria-selected={subFilter === 'all'}
              data-whoami-sub="all"
              onClick={() => resetDeck(difficulty, 'all')}
              className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                subFilter === 'all'
                  ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] border-transparent text-white'
                  : 'bg-white/5 border-white/10 text-[#CBD5E1] hover:text-white hover:border-white/25'
              }`}
            >
              متنوع تلقائياً ({sourcePool.length})
            </button>
            {WHOAMI_SUBCATEGORIES.map((sub) => {
              const active = subFilter === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-whoami-sub={sub.id}
                  onClick={() => resetDeck(difficulty, sub.id)}
                  className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    active
                      ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] border-transparent text-white'
                      : 'bg-white/5 border-white/10 text-[#CBD5E1] hover:text-white hover:border-white/25'
                  }`}
                >
                  {SHORT_SUBCATEGORY_LABELS[sub.id]} ({subCategoryCounts[sub.id]})
                </button>
              );
            })}
          </div>
        </section>

        {coachEnabled && (
          <CoachBanner message={coachState.text} mood={coachState.mood} compact />
        )}

        <article
          key={item.id}
          className={`glass-panel rounded-2xl p-5 sm:p-8 animate-panel-enter ${
            shaking ? 'animate-shake border-[#EF4444]/60' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <HelpCircle className="w-5 h-5 text-[#A78BFA]" />
              <h1 className="font-display text-2xl font-bold text-white">خمّن من أنا؟</h1>
              <span className="text-xs font-semibold text-[#6EE7B7] bg-[#059669]/15 border border-[#34D399]/30 px-2.5 py-1 rounded-lg">
                {item.category}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <SpeakButton
                text={`من أنا؟ ${item.clues.slice(0, cluesShown).join('. ')}`}
                voiceSettings={voiceSettings}
                label="اسمع السؤال"
              />
              <div className="text-xs sm:text-sm text-[#CBD5E1] tabular-nums">
                قيمة الإجابة: <strong className="text-[#60A5FA]">{potentialPts} نقطة</strong>
              </div>
            </div>
          </div>

          {/* 3-Stage Progress Indicator */}
          <div className="mt-5 flex items-center gap-2" aria-label={`المرحلة ${cluesShown} من 3`}>
            {[1, 2, 3].map((stage) => (
              <div
                key={stage}
                className={`h-2 flex-1 rounded-full transition-colors duration-300 ${
                  stage <= cluesShown
                    ? 'bg-gradient-to-l from-[#8B5CF6] to-[#3B82F6]'
                    : 'bg-white/10'
                }`}
              />
            ))}
          </div>

          {/* 3-Stage Progressive Clues */}
          <div className="mt-4 space-y-3">
            {item.clues.slice(0, cluesShown).map((clue, idx) => (
              <div
                key={idx}
                className="glass-subtle rounded-xl px-4 py-3.5 flex items-start gap-3 animate-panel-enter"
              >
                <span className="text-xs font-bold text-[#A78BFA] tabular-nums mt-0.5 shrink-0">
                  مرحلة {idx + 1}:
                </span>
                <p className="text-sm sm:text-base text-[#F1F5F9] leading-relaxed">{clue}</p>
              </div>
            ))}
          </div>

          {/* Smart Hint Result Banners */}
          {(smartHintLetter || smartHintExtra) && (
            <div className="mt-4 space-y-2.5">
              {smartHintLetter && (
                <div className="rounded-xl bg-[#D97706]/15 border border-[#F59E0B]/40 px-4 py-2.5 text-sm text-[#FDE68A] flex items-center gap-2 animate-panel-enter">
                  <Sparkles className="w-4 h-4 text-[#FBBF24] shrink-0" />
                  <span>أول حرف من الإجابة: <strong className="text-white">{getWhoAmIFirstLetterHint(item.answer)}</strong></span>
                </div>
              )}
              {smartHintExtra && item.clues[3] && (
                <div className="rounded-xl bg-[#2563EB]/15 border border-[#60A5FA]/40 px-4 py-2.5 text-sm text-[#BFDBFE] flex items-start gap-2 animate-panel-enter">
                  <Lightbulb className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                  <span>معلومة إضافية: <strong className="text-white">{item.clues[3]}</strong></span>
                </div>
              )}
            </div>
          )}

          {/* Aids & Smart Hint Row */}
          {roundState === 'playing' && (
            <div className="mt-5 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={cluesShown >= 3}
                  onClick={handleRevealStageClue}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-white/12 bg-white/6 text-xs sm:text-sm font-semibold text-[#E2E8F0] hover:border-[#8B5CF6] hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[#A78BFA]" />
                  <span>كشف التلميح ({cluesShown} من 3)</span>
                </button>

                <button
                  type="button"
                  data-smart-hint="true"
                  onClick={() => {
                    setSmartHintOpen((prev) => !prev);
                    soundEngine.playClick();
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#F59E0B]/40 bg-[#D97706]/15 hover:bg-[#D97706]/25 text-xs sm:text-sm font-semibold text-[#FDE68A] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#FBBF24]" />
                  <span>تلميح ذكي</span>
                </button>

                <button
                  type="button"
                  disabled={eliminated.length > 0}
                  onClick={handleEliminateTwo}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-white/12 bg-white/6 text-xs sm:text-sm font-semibold text-[#E2E8F0] hover:border-[#60A5FA] hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Scissors className="w-4 h-4 text-[#60A5FA]" />
                  <span>حذف خيارين (−40)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUseChoices((prev) => !prev)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-white/10 bg-transparent text-xs sm:text-sm font-semibold text-[#A78BFA] hover:text-white cursor-pointer mr-auto"
                >
                  {useChoices ? 'كتابة الإجابة بنفسي' : 'إظهار الخيارات'}
                </button>
              </div>

              {/* Expandable Smart Hint Options */}
              {smartHintOpen && (
                <div className="glass-subtle rounded-xl p-3.5 flex flex-wrap items-center gap-2.5 animate-panel-enter">
                  <span className="text-xs text-[#CBD5E1] ml-1">اختر المساعدة (خصم بسيط من النقاط):</span>
                  <button
                    type="button"
                    disabled={smartHintLetter}
                    onClick={() => {
                      setSmartHintLetter(true);
                      soundEngine.playHint();
                    }}
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#D97706]/25 hover:bg-[#D97706]/35 border border-[#F59E0B]/40 text-xs font-semibold text-[#FDE68A] disabled:opacity-40 cursor-pointer"
                  >
                    كشف أول حرف (−45 نقطة)
                  </button>
                  {item.clues[3] && (
                    <button
                      type="button"
                      disabled={smartHintExtra}
                      onClick={() => {
                        setSmartHintExtra(true);
                        soundEngine.playHint();
                      }}
                      className="min-h-[40px] px-3.5 rounded-lg bg-[#2563EB]/25 hover:bg-[#2563EB]/35 border border-[#60A5FA]/40 text-xs font-semibold text-[#BFDBFE] disabled:opacity-40 cursor-pointer"
                    >
                      كشف معلومة إضافية (−45 نقطة)
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Answer Input or Multiple Choice */}
          {!useChoices ? (
            <form onSubmit={handleTextGuess} className="mt-6">
              <label htmlFor="whoami-input" className="block text-xs font-medium text-[#CBD5E1] mb-2">
                اكتب تخمينك (تُقبل الصيغ المختلفة مثل «ال» أو الهمزات):
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="whoami-input"
                  type="text"
                  value={guessText}
                  disabled={roundState !== 'playing'}
                  onChange={(e) => {
                    setGuessText(e.target.value);
                    if (feedbackMsg) setFeedbackMsg('');
                  }}
                  placeholder="مثال: البوصلة، الدلة، النخلة..."
                  className="flex-1 min-h-[52px] px-4 rounded-xl border border-white/15 bg-white/8 text-white placeholder-[#94A3B8] text-base focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                />
                <button
                  type="submit"
                  disabled={roundState !== 'playing' || !guessText.trim()}
                  className="min-h-[52px] px-8 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap"
                >
                  تحقق
                </button>
              </div>
              {feedbackMsg && (
                <p className="mt-2.5 text-sm text-[#FCA5A5] font-medium">{feedbackMsg}</p>
              )}
            </form>
          ) : (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="خيارات الإجابة">
              {item.options.map((opt, idx) => {
                const isElim = eliminated.includes(idx);
                const isRight = idx === item.correctIndex;
                let cls =
                  'bg-white/6 border-white/12 text-[#F1F5F9] hover:border-[#8B5CF6] hover:bg-white/10';
                if (roundState !== 'playing') {
                  cls = isRight
                    ? 'bg-[#059669]/20 border-[#10B981] text-[#6EE7B7]'
                    : 'bg-white/4 border-white/8 text-[#64748B]';
                } else if (isElim) {
                  cls = 'bg-white/4 border-white/8 text-[#64748B] opacity-40 line-through';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    data-whoami-opt={idx}
                    disabled={roundState !== 'playing' || isElim}
                    onClick={() => handleChoiceClick(idx)}
                    className={`min-h-[58px] px-4 py-3 rounded-xl border-2 font-semibold text-base text-right transition-all flex items-center justify-between cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span>{opt}</span>
                    {roundState !== 'playing' && isRight && <Check className="w-5 h-5 text-[#34D399]" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Round Result & Did You Know Fact */}
          {roundState !== 'playing' && (
            <div
              className={`mt-6 rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-panel-enter ${
                roundState === 'correct'
                  ? 'bg-[#059669]/15 border-[#10B981]/40'
                  : 'bg-[#DC2626]/15 border-[#EF4444]/40'
              }`}
            >
              <div>
                <div
                  className={`flex items-center gap-2 font-bold ${
                    roundState === 'correct' ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                  }`}
                >
                  {roundState === 'correct' ? (
                    <>
                      <Check className="w-5 h-5" />
                      <span className="tabular-nums">إجابة صحيحة: {item.answer} (+{lastPoints} نقطة)</span>
                    </>
                  ) : (
                    <>
                      <X className="w-5 h-5" />
                      <span>الإجابة الصحيحة هي: {item.answer}</span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-[#E2E8F0] leading-relaxed">
                  <strong className="font-semibold text-white">معلومة إثرائية: </strong>
                  {item.fact}
                </p>
              </div>
              <button
                type="button"
                data-next="true"
                onClick={handleNext}
                className="min-h-[48px] px-6 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <span>{index + 1 >= deck.length ? 'عرض التقرير' : 'اللغز التالي'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </article>
      </main>
    </div>
  );
}
