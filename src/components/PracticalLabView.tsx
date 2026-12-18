import { useState } from 'react';
import { ArrowLeft, BarChart3, Check, Home, Lightbulb, X } from 'lucide-react';
import {
  INTERACTIVE_PUZZLES,
  PRACTICAL_THEORETICAL_BANK,
  type PracticalTheoreticalQuestion,
} from '../game/interactive';
import { buildIQProfileReport, type DomainScores } from '../game/iqProfile';
import { DIFFICULTY_LABELS } from '../game/questions';
import { soundEngine } from '../game/sound';
import { pickInteractiveDeck, pickPracticalDeck } from '../game/suite';
import type { Difficulty } from '../game/types';
import type { VoiceSettings } from '../game/voice';
import { InteractivePuzzleView } from './InteractivePuzzleView';
import { IQProfileReport } from './IQProfileReport';
import { MemoryChallengeView } from './MemoryChallengeView';
import { SpeakButton } from './SpeakButton';

type LabTab = 'interactive' | 'practical' | 'theoretical' | 'memory';

interface PracticalLabViewProps {
  difficulty: Difficulty;
  bestMemoryLevel: number;
  dailyStreak: number;
  unlockedBadges: string[];
  domainScores: DomainScores;
  voiceSettings: VoiceSettings;
  onChangeDifficulty: (d: Difficulty) => void;
  onHome: () => void;
  onConfetti: () => void;
  onMemoryLevelComplete: (reachedLength: number, scoreEarned: number) => void;
  onSolved: (
    kind: 'interactive' | 'practical',
    isCorrect: boolean,
    points: number,
    mistakeInfo?: {
      id: string;
      prompt: string;
      correctAnswer: string;
      explanation: string;
    },
  ) => void;
}

export function PracticalLabView({
  difficulty,
  bestMemoryLevel,
  dailyStreak,
  unlockedBadges,
  domainScores,
  voiceSettings,
  onChangeDifficulty,
  onHome,
  onConfetti,
  onMemoryLevelComplete,
  onSolved,
}: PracticalLabViewProps) {
  const [tab, setTab] = useState<LabTab>('interactive');
  const [intDeck, setIntDeck] = useState(() => pickInteractiveDeck(difficulty));
  const [intIndex, setIntIndex] = useState(0);
  const [prDeck, setPrDeck] = useState<PracticalTheoreticalQuestion[]>(() =>
    pickPracticalDeck(difficulty, 'practical'),
  );
  const [thDeck, setThDeck] = useState<PracticalTheoreticalQuestion[]>(() =>
    pickPracticalDeck(difficulty, 'theoretical'),
  );
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [hintShown, setHintShown] = useState(false);
  const [sessionSolved, setSessionSolved] = useState(0);
  const [sessionAttempts, setSessionAttempts] = useState(0);
  const [sessionPoints, setSessionPoints] = useState(0);
  const [showSummaryReport, setShowSummaryReport] = useState(false);
  const [shaking, setShaking] = useState(false);

  const rebuildDecks = (diff: Difficulty) => {
    setIntDeck(pickInteractiveDeck(diff));
    setPrDeck(pickPracticalDeck(diff, 'practical'));
    setThDeck(pickPracticalDeck(diff, 'theoretical'));
    setIntIndex(0);
    setQIndex(0);
    setSelectedOpt(null);
    setHintShown(false);
  };

  const activeList = tab === 'practical' ? prDeck : thDeck;
  const activeQ = activeList[qIndex % activeList.length];
  const activeInteractive = intDeck[intIndex % intDeck.length];

  const handleSelectPractical = (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    const isCorrect = idx === activeQ.correctIndex;
    const base = activeQ.difficulty === 'hard' ? 220 : activeQ.difficulty === 'medium' ? 160 : 110;
    const pts = isCorrect ? Math.max(50, base - (hintShown ? 30 : 0)) : 0;
    setSessionAttempts((p) => p + 1);
    if (isCorrect) {
      soundEngine.playCorrect();
      onConfetti();
      setSessionSolved((p) => p + 1);
      setSessionPoints((p) => p + pts);
    } else {
      soundEngine.playWrong();
      setShaking(true);
      window.setTimeout(() => setShaking(false), 420);
    }
    onSolved(
      'practical',
      isCorrect,
      pts,
      isCorrect
        ? undefined
        : {
            id: activeQ.id,
            prompt: activeQ.prompt,
            correctAnswer: activeQ.options[activeQ.correctIndex],
            explanation: activeQ.explanation,
          },
    );
  };

  const handleNextPractical = () => {
    soundEngine.playClick();
    setQIndex((prev) => (prev + 1) % activeList.length);
    setSelectedOpt(null);
    setHintShown(false);
  };

  if (showSummaryReport) {
    const report = buildIQProfileReport({
      sourceLabel: 'مختبر الألغاز والذاكرة',
      correctCount: Math.max(1, sessionSolved),
      totalCount: Math.max(1, sessionAttempts),
      avgTimeSeconds: 12,
      timeLimitSeconds: 30,
      difficulty,
      score: sessionPoints,
      historicalDomains: domainScores,
    });
    return (
      <div className="min-h-screen w-full py-8 sm:py-12 px-4 sm:px-6">
        <div className="w-full max-w-4xl mx-auto space-y-6 animate-panel-enter">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              تقرير جلستك في المختبر
            </h1>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowSummaryReport(false)}
                className="min-h-[46px] px-5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white font-semibold cursor-pointer"
              >
                متابعة الحل
              </button>
              <button
                type="button"
                onClick={onHome}
                className="min-h-[46px] px-5 rounded-xl bg-white/8 border border-white/12 text-white font-semibold cursor-pointer"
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
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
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
            <div className="text-xs text-[#94A3B8]">مختبر الألغاز والذاكرة</div>
            <div className="font-display text-lg sm:text-xl font-bold text-white tabular-nums">
              محلول: {sessionSolved} · <span className="text-[#A78BFA]">{sessionPoints} نقطة</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sessionAttempts > 0 && (
            <button
              type="button"
              onClick={() => setShowSummaryReport(true)}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-[#C4B5FD] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>تقرير القدرات</span>
            </button>
          )}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10" role="radiogroup" aria-label="مستوى الصعوبة">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={difficulty === d}
                onClick={() => {
                  onChangeDifficulty(d);
                  rebuildDecks(d);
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

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-5">
        {/* Sub-category Segmented Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
            {(
              [
                { id: 'interactive', label: `تفاعلية (${INTERACTIVE_PUZZLES.length})` },
                { id: 'memory', label: 'تحدي الذاكرة' },
                {
                  id: 'practical',
                  label: `عملية (${PRACTICAL_THEORETICAL_BANK.filter((q) => q.subType === 'practical').length})`,
                },
                {
                  id: 'theoretical',
                  label: `نظرية (${PRACTICAL_THEORETICAL_BANK.filter((q) => q.subType === 'theoretical').length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                data-lab-tab={t.id}
                onClick={() => {
                  setTab(t.id);
                  setSelectedOpt(null);
                  setHintShown(false);
                  setQIndex(0);
                  soundEngine.playClick();
                }}
                className={`min-h-[42px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  tab === t.id
                    ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab !== 'memory' && (
            <span className="text-xs text-[#94A3B8] tabular-nums">
              {tab === 'interactive'
                ? `لغز ${intIndex + 1} من ${intDeck.length}`
                : `سؤال ${qIndex + 1} من ${activeList.length}`}
            </span>
          )}
        </div>

        <article
          className={`glass-panel rounded-2xl p-5 sm:p-8 animate-panel-enter ${
            shaking ? 'animate-shake border-[#EF4444]/60' : ''
          }`}
        >
          {tab === 'memory' ? (
            <MemoryChallengeView
              bestLevel={bestMemoryLevel}
              onLevelComplete={(reachedLen, pts) => {
                setSessionSolved((p) => p + 1);
                setSessionAttempts((p) => p + 1);
                setSessionPoints((p) => p + pts);
                onMemoryLevelComplete(reachedLen, pts);
              }}
            />
          ) : tab === 'interactive' ? (
            <InteractivePuzzleView
              puzzle={activeInteractive}
              onComplete={(isCorrect, _usedHint, pts) => {
                setSessionAttempts((p) => p + 1);
                if (isCorrect) {
                  setSessionSolved((p) => p + 1);
                  setSessionPoints((p) => p + pts);
                }
                onSolved(
                  'interactive',
                  isCorrect,
                  pts,
                  isCorrect
                    ? undefined
                    : {
                        id: activeInteractive.id,
                        prompt: activeInteractive.prompt,
                        correctAnswer: activeInteractive.title,
                        explanation: activeInteractive.explanation,
                      },
                );
              }}
              onNext={() => setIntIndex((prev) => (prev + 1) % intDeck.length)}
            />
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-[#CBD5E1]">
                  <span className="font-semibold text-[#A78BFA]">
                    {tab === 'practical' ? 'ألغاز عملية' : 'ألغاز نظرية'}
                  </span>
                  <span className="mx-2 text-white/25" aria-hidden="true">·</span>
                  <span>مستوى {DIFFICULTY_LABELS[activeQ.difficulty]}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SpeakButton
                    text={activeQ.prompt}
                    voiceSettings={voiceSettings}
                    label="اسمع السؤال"
                  />
                  <button
                    type="button"
                    disabled={hintShown || selectedOpt !== null}
                    onClick={() => {
                      setHintShown(true);
                      soundEngine.playHint();
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-white/12 bg-white/6 text-xs font-semibold text-[#E2E8F0] hover:bg-white/12 disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-[#FBBF24]" />
                    <span>تلميح</span>
                  </button>
                </div>
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                {activeQ.prompt}
              </h2>

              {hintShown && (
                <div className="rounded-xl bg-[#D97706]/15 border border-[#F59E0B]/40 px-4 py-3 text-sm text-[#FDE68A] flex items-start gap-2.5">
                  <Lightbulb className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
                  <span>{activeQ.hint}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3">
                {activeQ.options.map((opt, idx) => {
                  const isRight = idx === activeQ.correctIndex;
                  const isSelected = selectedOpt === idx;
                  let cls =
                    'bg-white/6 border-white/12 text-[#F1F5F9] hover:border-[#8B5CF6] hover:bg-white/10';
                  if (selectedOpt !== null) {
                    if (isRight) cls = 'bg-[#059669]/20 border-[#10B981] text-[#6EE7B7]';
                    else if (isSelected) cls = 'bg-[#DC2626]/20 border-[#EF4444] text-[#FCA5A5]';
                    else cls = 'bg-white/4 border-white/8 text-[#64748B]';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={selectedOpt !== null}
                      onClick={() => handleSelectPractical(idx)}
                      className={`min-h-[58px] px-4 py-3 rounded-xl border-2 text-right font-medium text-sm sm:text-base transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span className="leading-relaxed">{opt}</span>
                      {selectedOpt !== null && isRight && <Check className="w-5 h-5 text-[#34D399] shrink-0" />}
                      {selectedOpt !== null && isSelected && !isRight && <X className="w-5 h-5 text-[#F87171] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div
                  className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-panel-enter ${
                    selectedOpt === activeQ.correctIndex
                      ? 'bg-[#059669]/15 border-[#10B981]/40'
                      : 'bg-[#DC2626]/15 border-[#EF4444]/40'
                  }`}
                >
                  <div>
                    <div
                      className={`flex items-center gap-2 font-bold ${
                        selectedOpt === activeQ.correctIndex ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {selectedOpt === activeQ.correctIndex ? (
                        <>
                          <Check className="w-5 h-5" />
                          <span>إجابة صحيحة!</span>
                        </>
                      ) : (
                        <>
                          <X className="w-5 h-5" />
                          <span>إجابة غير صحيحة</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-[#E2E8F0] leading-relaxed">
                      <strong className="font-semibold text-white">التفسير: </strong>
                      {activeQ.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-next="true"
                    onClick={handleNextPractical}
                    className="min-h-[46px] px-6 py-2 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <span>السؤال التالي</span>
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
