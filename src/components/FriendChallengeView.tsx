import { useState } from 'react';
import { ArrowLeft, Check, Home, RotateCcw, Trophy, Users, X } from 'lucide-react';
import { shuffleArray } from '../game/engine';
import {
  LIBRARY_CATEGORIES,
  LIBRARY_CATEGORY_LABELS,
  type LibraryCategory,
  type LibraryQuestion,
} from '../game/library';
import { soundEngine } from '../game/sound';
import { speakArabic, type VoiceSettings } from '../game/voice';
import { SpeakButton } from './SpeakButton';

interface FriendChallengeViewProps {
  allQuestions: LibraryQuestion[];
  usedIds: string[];
  resetCountdown: string;
  onMarkQuestionsUsed: (ids: string[]) => void;
  onResetQuestionUsage: () => void;
  voiceSettings: VoiceSettings;
  onHome: () => void;
  onConfetti: () => void;
}

export function FriendChallengeView({
  allQuestions,
  usedIds,
  resetCountdown,
  onMarkQuestionsUsed,
  onResetQuestionUsage,
  voiceSettings,
  onHome,
  onConfetti,
}: FriendChallengeViewProps) {
  const [phase, setPhase] = useState<'setup' | 'pass' | 'play' | 'result'>('setup');
  const [p1Name, setP1Name] = useState('اللاعب الأول');
  const [p2Name, setP2Name] = useState('اللاعب الثاني');
  const [category, setCategory] = useState<LibraryCategory | 'all'>('all');
  const [rounds, setRounds] = useState(6);

  const [deck, setDeck] = useState<LibraryQuestion[]>([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [selected, setSelected] = useState<number | null>(null);
  const [shaking, setShaking] = useState(false);
  const [exhausted, setExhausted] = useState(false);

  const activePlayer: 0 | 1 = turnIndex % 2 === 0 ? 0 : 1;
  const activeName = activePlayer === 0 ? p1Name : p2Name;
  const q = deck[turnIndex];

  const startMatch = () => {
    const pool =
      category === 'all'
        ? allQuestions
        : allQuestions.filter((item) => item.category === category);
    const available = pool.filter((item) => !usedIds.includes(item.id));
    const chosen = shuffleArray(available).slice(0, Math.min(rounds, available.length));
    if (chosen.length === 0) {
      setExhausted(true);
      soundEngine.playWrong();
      return;
    }
    setExhausted(false);
    setDeck(chosen);
    setTurnIndex(0);
    setScores([0, 0]);
    setSelected(null);
    setPhase('pass');
    soundEngine.playClick();
  };

  const handleAnswer = (idx: number) => {
    if (selected !== null || !q) return;
    setSelected(idx);
    onMarkQuestionsUsed([q.id]);
    const ok = idx === q.correctIndex;
    if (ok) {
      soundEngine.playCorrect();
      setScores((prev) => {
        const next: [number, number] = [...prev];
        next[activePlayer] += 100;
        return next;
      });
    } else {
      soundEngine.playWrong();
      setShaking(true);
      window.setTimeout(() => setShaking(false), 420);
    }
  };

  const handleNextTurn = () => {
    soundEngine.playClick();
    if (turnIndex + 1 >= deck.length) {
      setPhase('result');
      onConfetti();
      soundEngine.playFinish(true);
      const winner =
        scores[0] === scores[1]
          ? 'انتهت المباراة بالتعادل المثير!'
          : `مبروك الفوز لـ ${scores[0] > scores[1] ? p1Name : p2Name}!`;
      if (!voiceSettings.voiceMuted) {
        speakArabic(`${winner} النتيجة: ${p1Name} ${scores[0]} نقطة، ${p2Name} ${scores[1]} نقطة.`, voiceSettings);
      }
      return;
    }
    setTurnIndex((p) => p + 1);
    setSelected(null);
    setPhase('pass');
  };

  return (
    <div className="min-h-screen w-full pb-28 flex flex-col">
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 flex items-center justify-between gap-3">
        <button
          type="button"
          data-back-home="true"
          onClick={onHome}
          className="min-h-[40px] px-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Home className="w-4 h-4 text-[#A78BFA]" />
          <span>رجوع للرئيسية</span>
        </button>

        <div className="font-display text-lg font-bold text-white inline-flex items-center gap-2">
          <Users className="w-5 h-5 text-[#A78BFA]" />
          <span>تحدي صديق</span>
        </div>

        <div className="text-xs text-[#CBD5E1] tabular-nums">
          {phase === 'play' || phase === 'pass' ? `${turnIndex + 1} من ${deck.length}` : 'لاعبان'}
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6">
        {phase === 'setup' && (
          <section className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5 animate-panel-enter">
            {exhausted && (
              <div className="rounded-xl bg-[#D97706]/15 border border-[#F59E0B]/40 p-4 text-sm text-[#FDE68A] space-y-3">
                <p>أكملت جميع الأسئلة المتاحة اليوم! يتجدد السجل خلال {resetCountdown}.</p>
                <button
                  type="button"
                  onClick={() => {
                    onResetQuestionUsage();
                    setExhausted(false);
                  }}
                  className="min-h-[40px] px-4 rounded-lg bg-[#D97706] text-white text-xs font-bold cursor-pointer"
                >
                  إعادة تعيين السجل
                </button>
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold text-white">تنافس وجهاً لوجه على نفس الجهاز</h1>
              <p className="mt-1 text-sm text-[#CBD5E1]">
                أدخلا اسميكما، اختارا التصنيف وعدد الأسئلة، ثم مررا الجهاز بينكما في كل دور!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-[#A78BFA]">اللاعب الأول</span>
                <input
                  type="text"
                  value={p1Name}
                  onChange={(e) => setP1Name(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white/6 border border-white/12 text-white"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-[#60A5FA]">اللاعب الثاني</span>
                <input
                  type="text"
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white/6 border border-white/12 text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="space-y-1.5">
                <span className="text-xs text-[#94A3B8]">التصنيف</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LibraryCategory | 'all')}
                  className="w-full min-h-[48px] px-3 rounded-xl bg-[#11182B] border border-white/12 text-white"
                >
                  <option value="all">كل التصنيفات (منوّع)</option>
                  {LIBRARY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="text-xs text-[#94A3B8]">إجمالي الأسئلة</span>
                <select
                  value={rounds}
                  onChange={(e) => setRounds(Number(e.target.value))}
                  className="w-full min-h-[48px] px-3 rounded-xl bg-[#11182B] border border-white/12 text-white"
                >
                  <option value={6}>6 أسئلة (3 لكل لاعب)</option>
                  <option value={10}>10 أسئلة (5 لكل لاعب)</option>
                  <option value={14}>14 سؤالاً (7 لكل لاعب)</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              onClick={startMatch}
              className="w-full min-h-[52px] rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white font-bold text-base cursor-pointer"
            >
              ابدأ التحدي الآن
            </button>
          </section>
        )}

        {phase === 'pass' && (
          <section className="glass-panel rounded-2xl p-8 text-center space-y-5 animate-panel-enter">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className={`rounded-xl p-3 border ${activePlayer === 0 ? 'border-[#8B5CF6] bg-[#7C3AED]/15' : 'border-white/10 bg-white/4'}`}>
                <div className="text-xs text-[#CBD5E1]">{p1Name}</div>
                <div className="font-display text-2xl font-bold text-white tabular-nums">{scores[0]}</div>
              </div>
              <div className={`rounded-xl p-3 border ${activePlayer === 1 ? 'border-[#60A5FA] bg-[#2563EB]/15' : 'border-white/10 bg-white/4'}`}>
                <div className="text-xs text-[#CBD5E1]">{p2Name}</div>
                <div className="font-display text-2xl font-bold text-white tabular-nums">{scores[1]}</div>
              </div>
            </div>

            <div>
              <div className="text-sm text-[#94A3B8]">مرّر الجهاز إلى</div>
              <h2 className="mt-1 font-display text-3xl font-bold text-white">{activeName}</h2>
            </div>

            <button
              type="button"
              onClick={() => setPhase('play')}
              className="min-h-[52px] px-10 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white font-bold cursor-pointer"
            >
              أنا جاهز — اعرض سؤالي
            </button>
          </section>
        )}

        {phase === 'play' && q && (
          <article className={`glass-panel rounded-2xl p-5 sm:p-8 space-y-5 animate-panel-enter ${shaking ? 'animate-shake border-[#EF4444]/60' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#A78BFA]">
                دور {activeName} · {LIBRARY_CATEGORY_LABELS[q.category]}
              </span>
              <SpeakButton text={q.prompt} voiceSettings={voiceSettings} />
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              {q.prompt}
            </h2>

            {q.clues && (
              <ul className="glass-subtle rounded-xl divide-y divide-white/10 px-4">
                {q.clues.map((c, ci) => (
                  <li key={ci} className="py-2 text-sm text-[#F1F5F9]">{ci + 1}. {c}</li>
                ))}
              </ul>
            )}

            <div className={`grid gap-3 ${q.options.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {q.options.map((opt, idx) => {
                const ok = idx === q.correctIndex;
                let cls = 'bg-white/6 border-white/12 text-[#F1F5F9] hover:border-[#8B5CF6]';
                if (selected !== null) {
                  if (ok) cls = 'bg-[#059669]/20 border-[#10B981] text-[#6EE7B7]';
                  else if (selected === idx) cls = 'bg-[#DC2626]/20 border-[#EF4444] text-[#FCA5A5]';
                  else cls = 'bg-white/4 border-white/8 text-[#64748B]';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => handleAnswer(idx)}
                    className={`min-h-[58px] px-4 py-3 rounded-xl border-2 font-semibold text-right flex items-center justify-between cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span>{opt}</span>
                    {selected !== null && ok && <Check className="w-5 h-5 text-[#34D399]" />}
                    {selected !== null && selected === idx && !ok && <X className="w-5 h-5 text-[#F87171]" />}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#E2E8F0]">{q.explanation}</p>
                <button
                  type="button"
                  onClick={handleNextTurn}
                  className="min-h-[46px] px-6 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <span>{turnIndex + 1 >= deck.length ? 'إعلان الفائز' : 'الدور التالي'}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </article>
        )}

        {phase === 'result' && (
          <section className="glass-panel rounded-2xl p-8 text-center space-y-6 animate-panel-enter">
            <Trophy className="w-12 h-12 text-[#FBBF24] mx-auto" />
            <div>
              <div className="text-sm text-[#94A3B8]">انتهت المباراة</div>
              <h2 className="mt-1 font-display text-3xl font-bold text-white">
                {scores[0] === scores[1]
                  ? 'تعادل رائع بين البطلين!'
                  : `الفائز: ${scores[0] > scores[1] ? p1Name : p2Name}!`}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="glass-subtle rounded-xl p-4">
                <div className="text-xs text-[#CBD5E1]">{p1Name}</div>
                <div className="mt-1 font-display text-3xl font-bold text-[#A78BFA] tabular-nums">{scores[0]}</div>
              </div>
              <div className="glass-subtle rounded-xl p-4">
                <div className="text-xs text-[#CBD5E1]">{p2Name}</div>
                <div className="mt-1 font-display text-3xl font-bold text-[#60A5FA] tabular-nums">{scores[1]}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startMatch}
                className="min-h-[48px] px-7 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>جولة جديدة</span>
              </button>
              <button
                type="button"
                onClick={onHome}
                className="min-h-[48px] px-6 rounded-xl bg-white/10 border border-white/15 text-white font-semibold cursor-pointer"
              >
                الرئيسية
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
