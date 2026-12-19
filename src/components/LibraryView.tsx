import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Home,
  Lightbulb,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { pickCoachMessage } from '../game/gamification';
import { buildIQProfileReport, type DomainScores } from '../game/iqProfile';
import {
  LIBRARY_CATEGORIES,
  LIBRARY_CATEGORY_LABELS,
  LIBRARY_TYPE_LABELS,
  createCustomQuestion,
  drawNonRepeatingDeck,
  filterLibraryQuestions,
  getCategoryCounts,
  loadQuestionBatch,
  type LibraryCategory,
  type LibraryQuestion,
  type LibraryQuestionType,
} from '../game/library';
import { DIFFICULTY_LABELS } from '../game/questions';
import { soundEngine } from '../game/sound';
import { buildResultSpeechText, speakArabic, type VoiceSettings } from '../game/voice';
import type { Difficulty } from '../game/types';
import { CoachBanner } from './CoachBanner';
import { IQProfileReport } from './IQProfileReport';
import { SpeakButton } from './SpeakButton';

interface LibraryViewProps {
  allQuestions: LibraryQuestion[];
  usedIds: string[];
  resetCountdown: string;
  difficulty: Difficulty;
  voiceSettings: VoiceSettings;
  coachEnabled: boolean;
  dailyStreak: number;
  unlockedBadges: string[];
  domainScores: DomainScores;
  onHome: () => void;
  onAddCustomQuestion: (q: LibraryQuestion) => void;
  onDeleteCustomQuestion: (id: string) => void;
  onMarkQuestionsUsed: (ids: string[]) => void;
  onResetUsedIds: (idsToClear?: string[]) => void;
  onAnswerReward: (isCorrect: boolean, category: LibraryCategory, question: LibraryQuestion) => void;
  onConfetti: () => void;
}

const BATCH_SIZE = 16;

export function LibraryView({
  allQuestions,
  usedIds,
  resetCountdown,
  difficulty,
  voiceSettings,
  coachEnabled,
  dailyStreak,
  unlockedBadges,
  domainScores,
  onHome,
  onAddCustomQuestion,
  onDeleteCustomQuestion,
  onMarkQuestionsUsed,
  onResetUsedIds,
  onAnswerReward,
  onConfetti,
}: LibraryViewProps) {
  const [catFilter, setCatFilter] = useState<LibraryCategory | 'all'>('all');
  const [diffFilter, setDiffFilter] = useState<Difficulty | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<LibraryQuestionType | 'all'>('all');
  const [search, setSearch] = useState('');
  const [batchLimit, setBatchLimit] = useState(BATCH_SIZE);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add custom question form state
  const [newCat, setNewCat] = useState<LibraryCategory>('history');
  const [newDiff, setNewDiff] = useState<Difficulty>('medium');
  const [newType, setNewType] = useState<LibraryQuestionType>('mcq');
  const [newPrompt, setNewPrompt] = useState('');
  const [newOpts, setNewOpts] = useState(['', '', '', '']);
  const [newCorrect, setNewCorrect] = useState(0);
  const [newHint, setNewHint] = useState('');
  const [newExp, setNewExp] = useState('');
  const [formErr, setFormErr] = useState('');

  // Playable Library Quiz Session state
  const [sessionDeck, setSessionDeck] = useState<LibraryQuestion[] | null>(null);
  const [sessionIdx, setSessionIdx] = useState(0);
  const [sessionSelected, setSessionSelected] = useState<number | null>(null);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [sessionHint, setSessionHint] = useState(false);
  const [sessionElim, setSessionElim] = useState<number[]>([]);
  const [sessionDone, setSessionDone] = useState(false);
  const [exhaustedMsg, setExhaustedMsg] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [coachMsg, setCoachMsg] = useState(() => pickCoachMessage('welcome'));
  const [coachMood, setCoachMood] = useState<'welcome' | 'correct' | 'streak' | 'wrong'>('welcome');
  const [streak, setStreak] = useState(0);

  const counts = useMemo(() => getCategoryCounts(allQuestions), [allQuestions]);

  const filtered = useMemo(
    () =>
      filterLibraryQuestions(allQuestions, {
        category: catFilter,
        difficulty: diffFilter,
        type: typeFilter,
        search,
      }),
    [allQuestions, catFilter, diffFilter, typeFilter, search],
  );

  const usedSet = useMemo(() => new Set(usedIds), [usedIds]);
  const unusedCount = useMemo(
    () => filtered.filter((q) => !usedSet.has(q.id)).length,
    [filtered, usedSet],
  );

  const batch = useMemo(
    () => loadQuestionBatch(filtered, 0, batchLimit),
    [filtered, batchLimit],
  );

  const startLibraryQuiz = (count = 10) => {
    const draw = drawNonRepeatingDeck(filtered, usedIds, count);
    if (draw.exhausted || draw.deck.length === 0) {
      setExhaustedMsg(true);
      soundEngine.playWrong();
      return;
    }
    setExhaustedMsg(false);
    setSessionDeck(draw.deck);
    setSessionIdx(0);
    setSessionSelected(null);
    setSessionCorrect(0);
    setSessionScore(0);
    setSessionHint(false);
    setSessionElim([]);
    setSessionDone(false);
    setStreak(0);
    setCoachMood('welcome');
    setCoachMsg(pickCoachMessage('welcome'));
    soundEngine.playClick();
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrompt.trim()) {
      setFormErr('يرجى كتابة نص السؤال.');
      return;
    }
    if (newType !== 'true_false') {
      const filled = newOpts.filter((o) => o.trim().length > 0);
      if (filled.length < 2) {
        setFormErr('أدخل خيارين على الأقل.');
        return;
      }
    }
    const created = createCustomQuestion({
      category: newCat,
      difficulty: newDiff,
      type: newType,
      prompt: newPrompt,
      options: newOpts,
      correctIndex: newCorrect,
      hint: newHint,
      explanation: newExp,
    });
    onAddCustomQuestion(created);
    setNewPrompt('');
    setNewOpts(['', '', '', '']);
    setNewCorrect(0);
    setNewHint('');
    setNewExp('');
    setFormErr('');
    setShowAddModal(false);
    soundEngine.playCorrect();
    onConfetti();
  };

  // ======================== ACTIVE QUIZ SESSION ========================
  if (sessionDeck) {
    if (sessionDone) {
      const report = buildIQProfileReport({
        sourceLabel:
          catFilter === 'all'
            ? 'جلسة المكتبة الشاملة'
            : `مكتبة ${LIBRARY_CATEGORY_LABELS[catFilter]}`,
        correctCount: sessionCorrect,
        totalCount: sessionDeck.length,
        avgTimeSeconds: 11,
        timeLimitSeconds: 25,
        difficulty: diffFilter === 'all' ? difficulty : diffFilter,
        score: sessionScore,
        historicalDomains: domainScores,
      });

      return (
        <div className="min-h-screen w-full py-6 pb-28 px-4 sm:px-6">
          <div className="w-full max-w-4xl mx-auto space-y-5 animate-panel-enter">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">تقرير جلسة المكتبة</h1>
                <p className="text-xs text-[#94A3B8] tabular-nums">
                  {sessionCorrect} من {sessionDeck.length} إجابة صحيحة · {sessionScore} نقطة
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SpeakButton
                  label="اسمع النتيجة"
                  voiceSettings={voiceSettings}
                  text={buildResultSpeechText({
                    sourceLabel: 'جلسة المكتبة',
                    correct: sessionCorrect,
                    total: sessionDeck.length,
                    score: sessionScore,
                  })}
                />
                <button
                  type="button"
                  onClick={() => setSessionDeck(null)}
                  className="min-h-[44px] px-5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-sm font-semibold cursor-pointer"
                >
                  العودة للمكتبة
                </button>
                <button
                  type="button"
                  onClick={onHome}
                  className="min-h-[44px] px-4 rounded-xl bg-white/8 border border-white/12 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>رجوع للرئيسية</span>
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

    const q = sessionDeck[sessionIdx];
    const isAnswered = sessionSelected !== null;
    const isRight = sessionSelected === q.correctIndex;
    const spokenText = q.clues?.length
      ? `${q.prompt}. ${q.clues.join('. ')}`
      : q.prompt;

    const handlePick = (idx: number) => {
      if (isAnswered || sessionElim.includes(idx)) return;
      setSessionSelected(idx);
      onMarkQuestionsUsed([q.id]);
      const ok = idx === q.correctIndex;
      onAnswerReward(ok, q.category, q);

      if (ok) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setSessionCorrect((p) => p + 1);
        setSessionScore((p) => p + (q.difficulty === 'hard' ? 180 : q.difficulty === 'medium' ? 130 : 90));
        soundEngine.playCorrect();
        setCoachMood(nextStreak >= 3 ? 'streak' : 'correct');
        setCoachMsg(pickCoachMessage(nextStreak >= 3 ? 'streak' : 'correct'));
        if (nextStreak % 3 === 0) onConfetti();
      } else {
        setStreak(0);
        soundEngine.playWrong();
        setShaking(false);
        window.requestAnimationFrame(() => {
          setShaking(true);
          window.setTimeout(() => setShaking(false), 420);
        });
        setCoachMood('wrong');
        setCoachMsg(pickCoachMessage('wrong'));
      }
    };

    const handleNext = () => {
      soundEngine.playClick();
      if (sessionIdx + 1 >= sessionDeck.length) {
        setSessionDone(true);
        const passed = sessionCorrect >= Math.ceil(sessionDeck.length * 0.6);
        soundEngine.playFinish(passed);
        if (passed) onConfetti();
        if (!voiceSettings.voiceMuted) {
          speakArabic(
            buildResultSpeechText({
              sourceLabel: 'جلسة المكتبة',
              correct: sessionCorrect,
              total: sessionDeck.length,
              score: sessionScore,
            }),
            voiceSettings,
          );
        }
        return;
      }
      setSessionIdx((p) => p + 1);
      setSessionSelected(null);
      setSessionHint(false);
      setSessionElim([]);
    };

    return (
      <div className="min-h-screen w-full pb-28 flex flex-col">
        <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onHome}
              className="min-h-[40px] px-3 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>رجوع للرئيسية</span>
            </button>
            <button
              type="button"
              onClick={() => setSessionDeck(null)}
              className="min-h-[40px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>المكتبة</span>
            </button>
          </div>
          <div className="text-sm font-bold text-white tabular-nums">
            {sessionIdx + 1} من {sessionDeck.length} · <span className="text-[#A78BFA]">{sessionScore} نقطة</span>
          </div>
        </header>

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-5 space-y-4">
          {coachEnabled && <CoachBanner message={coachMsg} mood={coachMood} compact />}

          <article
            key={q.id}
            className={`glass-panel rounded-2xl p-5 sm:p-8 animate-panel-enter ${
              shaking ? 'animate-shake border-[#EF4444]/60' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#CBD5E1]">
                <span className="font-bold text-[#A78BFA]">{LIBRARY_CATEGORY_LABELS[q.category]}</span>
                <span className="mx-1.5 text-white/25">·</span>
                <span>{LIBRARY_TYPE_LABELS[q.type]}</span>
                <span className="mx-1.5 text-white/25">·</span>
                <span>{DIFFICULTY_LABELS[q.difficulty]}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <SpeakButton text={spokenText} voiceSettings={voiceSettings} />
                <button
                  type="button"
                  disabled={sessionHint || isAnswered}
                  onClick={() => {
                    setSessionHint(true);
                    soundEngine.playHint();
                  }}
                  className="min-h-[38px] px-3 rounded-xl border border-white/12 bg-white/6 text-xs font-semibold text-[#FDE68A] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>تلميح</span>
                </button>
                {q.options.length === 4 && (
                  <button
                    type="button"
                    disabled={sessionElim.length > 0 || isAnswered}
                    onClick={() => {
                      const wrong = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
                      setSessionElim(wrong.slice(0, 2));
                      soundEngine.playClick();
                    }}
                    className="min-h-[38px] px-3 rounded-xl border border-white/12 bg-white/6 text-xs font-semibold text-[#93C5FD] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>حذف خيارين</span>
                  </button>
                )}
              </div>
            </div>

            <h2 className="mt-4 font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              {q.prompt}
            </h2>

            {q.clues && q.clues.length > 0 && (
              <ul className="mt-4 glass-subtle rounded-xl divide-y divide-white/10 px-4">
                {q.clues.map((c, ci) => (
                  <li key={ci} className="py-2.5 text-sm sm:text-base text-[#F1F5F9]">
                    <span className="text-[#A78BFA] font-bold ml-1.5">تلميح {ci + 1}:</span>
                    {c}
                  </li>
                ))}
              </ul>
            )}

            {sessionHint && (
              <div className="mt-4 rounded-xl bg-[#D97706]/15 border border-[#F59E0B]/40 px-4 py-3 text-sm text-[#FDE68A] flex items-center justify-between gap-2">
                <span><strong className="text-white">تلميح: </strong>{q.hint}</span>
                <SpeakButton label="اسمع التلميح" text={q.hint} voiceSettings={voiceSettings} />
              </div>
            )}

            <div className={`mt-6 grid gap-3 ${q.options.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {q.options.map((opt, idx) => {
                const elim = sessionElim.includes(idx);
                const optRight = idx === q.correctIndex;
                let cls = 'bg-white/6 border-white/12 text-[#F1F5F9] hover:border-[#8B5CF6]';
                if (isAnswered) {
                  if (optRight) cls = 'bg-[#059669]/20 border-[#10B981] text-[#6EE7B7]';
                  else if (sessionSelected === idx) cls = 'bg-[#DC2626]/20 border-[#EF4444] text-[#FCA5A5]';
                  else cls = 'bg-white/4 border-white/8 text-[#64748B]';
                } else if (elim) {
                  cls = 'bg-white/4 border-white/8 text-[#64748B] opacity-40 line-through';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered || elim}
                    onClick={() => handlePick(idx)}
                    className={`min-h-[58px] px-4 py-3 rounded-xl border-2 font-semibold text-base text-right flex items-center justify-between cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span>{opt}</span>
                    {isAnswered && optRight && <Check className="w-5 h-5 text-[#34D399]" />}
                    {isAnswered && sessionSelected === idx && !optRight && <X className="w-5 h-5 text-[#F87171]" />}
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <div className="mt-6 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className={`text-sm ${isRight ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'}`}>
                  <strong className="text-white">{isRight ? 'إجابة صحيحة! ' : 'إجابة خاطئة — '}</strong>
                  {q.explanation}
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="min-h-[46px] px-6 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <span>{sessionIdx + 1 >= sessionDeck.length ? 'عرض التقرير' : 'التالي'}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </article>
        </main>
      </div>
    );
  }

  // ======================== LIBRARY BROWSER ========================
  return (
    <div className="min-h-screen w-full pb-28">
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onHome}
            className="min-h-[42px] px-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>الرئيسية</span>
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white inline-flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#A78BFA]" />
              <span>مكتبة الأسئلة والألغاز</span>
            </h1>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              {allQuestions.length} سؤالاً متاحاً (قابلة للتوسع إلى 10,000+) · غير مستخدم في الفلتر: {unusedCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-add-question="true"
            onClick={() => setShowAddModal(true)}
            className="min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#34D399]" />
            <span>أضف سؤالك الخاص</span>
          </button>
          <button
            type="button"
            data-start-lib-quiz="true"
            onClick={() => startLibraryQuiz(10)}
            className="min-h-[42px] px-5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>ابدأ اختبار (10)</span>
          </button>
        </div>
      </header>

      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Exhausted non-repeating alert */}
        {exhaustedMsg && (
          <div className="rounded-2xl bg-[#D97706]/15 border border-[#F59E0B]/40 p-4 flex flex-wrap items-center justify-between gap-3 animate-panel-enter">
            <p className="text-sm text-[#FDE68A]">
              {catFilter === 'all' && !search.trim()
                ? `أكملت جميع الأسئلة المتاحة اليوم! يتجدد السجل خلال ${resetCountdown}.`
                : 'انتهت الأسئلة غير المستخدمة في هذا التصنيف حالياً.'}
            </p>
            <button
              type="button"
              onClick={() => {
                onResetUsedIds(catFilter === 'all' && !search.trim() ? undefined : filtered.map((q) => q.id));
                setExhaustedMsg(false);
                soundEngine.playClick();
              }}
              className="min-h-[40px] px-4 rounded-xl bg-[#D97706] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة تعيين السجل</span>
            </button>
          </div>
        )}

        {/* Search & Filters */}
        <section className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="w-4 h-4 text-[#94A3B8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setBatchLimit(BATCH_SIZE);
                }}
                placeholder="ابحث داخل الأسئلة أو التفسيرات..."
                className="w-full min-h-[44px] pr-10 pl-3 rounded-xl bg-white/6 border border-white/12 text-sm text-white placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              />
            </div>

            <select
              value={diffFilter}
              onChange={(e) => {
                setDiffFilter(e.target.value as Difficulty | 'all');
                setBatchLimit(BATCH_SIZE);
              }}
              aria-label="فلتر الصعوبة"
              className="min-h-[44px] px-3 rounded-xl bg-[#11182B] border border-white/12 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
            >
              <option value="all">كل المستويات</option>
              <option value="easy">سهل</option>
              <option value="medium">متوسط</option>
              <option value="hard">صعب</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as LibraryQuestionType | 'all');
                setBatchLimit(BATCH_SIZE);
              }}
              aria-label="فلتر نوع السؤال"
              className="min-h-[44px] px-3 rounded-xl bg-[#11182B] border border-white/12 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
            >
              <option value="all">كل الصيغ</option>
              <option value="mcq">اختيار من متعدد</option>
              <option value="true_false">صح أو خطأ</option>
              <option value="fill_blank">أكمل الفراغ</option>
              <option value="whoami">من أنا؟</option>
            </select>
          </div>

          {/* 9 Category Filter Bar */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCatFilter('all');
                setBatchLimit(BATCH_SIZE);
                setExhaustedMsg(false);
              }}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                catFilter === 'all'
                  ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
                  : 'bg-white/6 border border-white/10 text-[#CBD5E1] hover:text-white'
              }`}
            >
              الكل ({allQuestions.length})
            </button>
            {LIBRARY_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCatFilter(c.id);
                  setBatchLimit(BATCH_SIZE);
                  setExhaustedMsg(false);
                }}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                  catFilter === c.id
                    ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
                    : 'bg-white/6 border border-white/10 text-[#CBD5E1] hover:text-white'
                }`}
              >
                {c.label} ({counts[c.id]})
              </button>
            ))}
          </div>

          {unusedCount === 0 && filtered.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs text-[#FDE68A]">
              <span>تم حل جميع أسئلة هذا الفلتر دون تكرار.</span>
              <button
                type="button"
                onClick={() => onResetUsedIds(filtered.map((q) => q.id))}
                className="underline font-bold cursor-pointer"
              >
                إعادة تعيين
              </button>
            </div>
          )}
        </section>

        {/* Batch List */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {batch.items.map((q) => {
            const isUsed = usedSet.has(q.id);
            return (
              <article key={q.id} className="glass-panel rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                    <span>
                      <strong className="text-[#A78BFA]">{LIBRARY_CATEGORY_LABELS[q.category]}</strong>
                      {' · '}
                      {LIBRARY_TYPE_LABELS[q.type]}
                      {' · '}
                      {DIFFICULTY_LABELS[q.difficulty]}
                      {q.isCustom && <span className="text-[#34D399] mr-1.5">· مضاف منك</span>}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isUsed && <span className="text-[#FBBF24]">مستخدم</span>}
                      {q.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomQuestion(q.id)}
                          aria-label="حذف السؤال"
                          className="text-[#F87171] hover:text-white cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-white leading-snug">
                    {q.prompt}
                  </h3>
                  {q.clues && (
                    <p className="mt-1 text-xs text-[#CBD5E1] line-clamp-2">{q.clues[0]}</p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <SpeakButton
                    text={q.clues?.length ? `${q.prompt}. ${q.clues.join('. ')}` : q.prompt}
                    voiceSettings={voiceSettings}
                    label="اسمع"
                    className="min-h-[34px] text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSessionDeck([q]);
                      setSessionIdx(0);
                      setSessionSelected(null);
                      setSessionCorrect(0);
                      setSessionScore(0);
                      setSessionHint(false);
                      setSessionElim([]);
                      setSessionDone(false);
                    }}
                    className="min-h-[34px] px-3.5 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-semibold text-white cursor-pointer"
                  >
                    حل السؤال
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {batch.hasMore && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setBatchLimit((prev) => prev + BATCH_SIZE)}
              className="min-h-[46px] px-7 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-sm font-bold text-white cursor-pointer tabular-nums"
            >
              عرض دفعة إضافية ({batch.total - batch.nextOffset} متبقٍ)
            </button>
          </div>
        )}
      </main>

      {/* Add Custom Question Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-q-title"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-lg glass-panel rounded-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4 animate-panel-enter"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <h2 id="add-q-title" className="font-display text-xl font-bold text-white">
                أضف سؤالك الخاص
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-9 h-9 rounded-xl bg-white/8 text-[#CBD5E1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formErr && (
              <p className="text-xs text-[#FCA5A5] bg-[#DC2626]/15 border border-[#EF4444]/35 rounded-xl px-3 py-2">
                {formErr}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as LibraryCategory)}
                className="min-h-[42px] px-2 rounded-xl bg-[#11182B] border border-white/12 text-xs text-white"
              >
                {LIBRARY_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <select
                value={newDiff}
                onChange={(e) => setNewDiff(e.target.value as Difficulty)}
                className="min-h-[42px] px-2 rounded-xl bg-[#11182B] border border-white/12 text-xs text-white"
              >
                <option value="easy">سهل</option>
                <option value="medium">متوسط</option>
                <option value="hard">صعب</option>
              </select>
              <select
                value={newType}
                onChange={(e) => {
                  setNewType(e.target.value as LibraryQuestionType);
                  setNewCorrect(0);
                }}
                className="min-h-[42px] px-2 rounded-xl bg-[#11182B] border border-white/12 text-xs text-white"
              >
                <option value="mcq">اختيار متعدد</option>
                <option value="true_false">صح / خطأ</option>
                <option value="fill_blank">أكمل الفراغ</option>
              </select>
            </div>

            <textarea
              value={newPrompt}
              onChange={(e) => setNewPrompt(e.target.value)}
              rows={2}
              placeholder="اكتب نص السؤال هنا..."
              className="w-full p-3 rounded-xl bg-white/6 border border-white/12 text-sm text-white placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
            />

            {newType === 'true_false' ? (
              <div className="flex gap-2.5">
                {['صح', 'خطأ'].map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setNewCorrect(idx)}
                    className={`flex-1 min-h-[44px] rounded-xl border-2 text-sm font-bold cursor-pointer ${
                      newCorrect === idx
                        ? 'bg-[#059669]/25 border-[#10B981] text-[#6EE7B7]'
                        : 'bg-white/6 border-white/12 text-[#CBD5E1]'
                    }`}
                  >
                    {lbl} (الإجابة الصحيحة)
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {newOpts.map((val, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="newCorrect"
                      checked={newCorrect === idx}
                      onChange={() => setNewCorrect(idx)}
                      aria-label={`الخيار ${idx + 1} هو الصحيح`}
                      className="w-4 h-4 accent-[#8B5CF6]"
                    />
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => {
                        const copy = [...newOpts];
                        copy[idx] = e.target.value;
                        setNewOpts(copy);
                      }}
                      placeholder={`خيار ${idx + 1}`}
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/6 border border-white/12 text-sm text-white placeholder-[#94A3B8]"
                    />
                  </div>
                ))}
              </div>
            )}

            <input
              type="text"
              value={newHint}
              onChange={(e) => setNewHint(e.target.value)}
              placeholder="تلميح اختياري..."
              className="w-full min-h-[40px] px-3 rounded-xl bg-white/6 border border-white/12 text-sm text-white placeholder-[#94A3B8]"
            />

            <input
              type="text"
              value={newExp}
              onChange={(e) => setNewExp(e.target.value)}
              placeholder="تفسير الإجابة (اختياري)..."
              className="w-full min-h-[40px] px-3 rounded-xl bg-white/6 border border-white/12 text-sm text-white placeholder-[#94A3B8]"
            />

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white font-bold cursor-pointer"
            >
              حفظ السؤال في المكتبة
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
