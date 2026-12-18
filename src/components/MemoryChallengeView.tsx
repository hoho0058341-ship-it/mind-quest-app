import { useCallback, useEffect, useRef, useState } from 'react';
import { Brain, Play, RotateCcw } from 'lucide-react';
import { soundEngine } from '../game/sound';

type MemoryMode = 'colors' | 'numbers';

const COLOR_PADS = [
  { id: 0, label: 'بنفسجي', base: 'bg-[#7C3AED]/30 border-[#8B5CF6]/50', active: 'bg-[#8B5CF6] border-white shadow-[0_0_28px_rgba(139,92,246,0.75)] scale-[1.03]' },
  { id: 1, label: 'أزرق', base: 'bg-[#2563EB]/30 border-[#3B82F6]/50', active: 'bg-[#3B82F6] border-white shadow-[0_0_28px_rgba(59,130,246,0.75)] scale-[1.03]' },
  { id: 2, label: 'زمردي', base: 'bg-[#059669]/30 border-[#10B981]/50', active: 'bg-[#10B981] border-white shadow-[0_0_28px_rgba(16,185,129,0.75)] scale-[1.03]' },
  { id: 3, label: 'كهرماني', base: 'bg-[#D97706]/30 border-[#F59E0B]/50', active: 'bg-[#F59E0B] border-white shadow-[0_0_28px_rgba(245,158,11,0.75)] scale-[1.03]' },
];

interface MemoryChallengeViewProps {
  bestLevel: number;
  onLevelComplete: (reachedLength: number, scoreEarned: number) => void;
}

export function MemoryChallengeView({
  bestLevel,
  onLevelComplete,
}: MemoryChallengeViewProps) {
  const [memMode, setMemMode] = useState<MemoryMode>('colors');
  const [status, setStatus] = useState<'idle' | 'showing' | 'input' | 'wrong' | 'win'>('idle');
  const [sequence, setSequence] = useState<number[]>([]);
  const [userIndex, setUserIndex] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [level, setLevel] = useState(1);
  const [shaking, setShaking] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const playSequence = useCallback((seq: number[]) => {
    clearTimers();
    setStatus('showing');
    setActivePad(null);
    setUserIndex(0);

    seq.forEach((val, idx) => {
      const tOn = window.setTimeout(() => {
        setActivePad(val);
        soundEngine.playHint();
      }, 450 + idx * 650);
      const tOff = window.setTimeout(() => {
        setActivePad(null);
      }, 450 + idx * 650 + 380);
      timersRef.current.push(tOn, tOff);
    });

    const tEnd = window.setTimeout(() => {
      setActivePad(null);
      setStatus('input');
    }, 500 + seq.length * 650);
    timersRef.current.push(tEnd);
  }, []);

  const startNewGame = (modeOverride?: MemoryMode) => {
    const activeM = modeOverride ?? memMode;
    const maxVal = activeM === 'colors' ? 4 : 9;
    const len = 3;
    const seq = Array.from({ length: len }, () => Math.floor(Math.random() * maxVal));
    setLevel(1);
    setSequence(seq);
    setShaking(false);
    playSequence(seq);
  };

  const handlePadTap = (val: number) => {
    if (status !== 'input') return;
    setActivePad(val);
    window.setTimeout(() => setActivePad(null), 180);

    if (val !== sequence[userIndex]) {
      setStatus('wrong');
      setShaking(true);
      soundEngine.playWrong();
      window.setTimeout(() => setShaking(false), 420);
      return;
    }

    soundEngine.playClick();
    const nextIdx = userIndex + 1;
    if (nextIdx >= sequence.length) {
      soundEngine.playCorrect();
      const reachedLen = sequence.length;
      onLevelComplete(reachedLen, reachedLen * 40);

      if (reachedLen >= 8) {
        setStatus('win');
        return;
      }

      const maxVal = memMode === 'colors' ? 4 : 9;
      const extended = [...sequence, Math.floor(Math.random() * maxVal)];
      setLevel((l) => l + 1);
      setSequence(extended);
      const t = window.setTimeout(() => playSequence(extended), 650);
      timersRef.current.push(t);
    } else {
      setUserIndex(nextIdx);
    }
  };

  return (
    <div className={`space-y-5 ${shaking ? 'animate-shake' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
          {(
            [
              { id: 'colors', label: 'تسلسل الألوان' },
              { id: 'numbers', label: 'تسلسل الأرقام' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                clearTimers();
                setMemMode(m.id);
                setStatus('idle');
                setSequence([]);
              }}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                memMode === m.id
                  ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="text-xs sm:text-sm text-[#CBD5E1] tabular-nums">
          أعلى طول محفوظ: <strong className="text-[#A78BFA]">{bestLevel}</strong>
        </div>
      </div>

      <div className="text-center py-2">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#C4B5FD]">
          <Brain className="w-4 h-4" />
          <span>
            {status === 'idle' && 'اضغط ابدأ وراقب التسلسل بدقة'}
            {status === 'showing' && `راقب التسلسل (${sequence.length} عناصر)...`}
            {status === 'input' && `دورك الآن! (${userIndex} من ${sequence.length})`}
            {status === 'wrong' && `انتهت المحاولة عند تسلسل بطول ${sequence.length} عناصر`}
            {status === 'win' && 'إنجاز مذهل! أتممت أقصى طول (8 عناصر)'}
          </span>
        </div>
      </div>

      {/* Pad Grid */}
      {memMode === 'colors' ? (
        <div className="grid grid-cols-2 gap-3.5 max-w-sm mx-auto">
          {COLOR_PADS.map((pad) => {
            const isActive = activePad === pad.id;
            return (
              <button
                key={pad.id}
                type="button"
                disabled={status !== 'input'}
                onClick={() => handlePadTap(pad.id)}
                aria-label={pad.label}
                className={`h-28 sm:h-32 rounded-2xl border-2 font-display text-lg font-bold text-white transition-all duration-150 cursor-pointer disabled:cursor-default ${
                  isActive ? pad.active : pad.base
                }`}
              >
                {pad.label}
              </button>
            );
          })}
        </div>
      ) : (
        <div dir="ltr" className="grid grid-cols-3 gap-3 max-w-xs mx-auto">
          {Array.from({ length: 9 }).map((_, idx) => {
            const isActive = activePad === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={status !== 'input'}
                onClick={() => handlePadTap(idx)}
                className={`h-20 sm:h-24 rounded-2xl border-2 font-display text-3xl font-bold tabular-nums transition-all duration-150 cursor-pointer disabled:cursor-default ${
                  isActive
                    ? 'bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] border-white text-white shadow-[0_0_24px_rgba(139,92,246,0.75)] scale-[1.04]'
                    : 'bg-white/6 border-white/15 text-[#E2E8F0] hover:border-[#8B5CF6]'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      )}

      <div className="pt-2 flex items-center justify-center gap-3">
        {(status === 'idle' || status === 'wrong' || status === 'win') && (
          <button
            type="button"
            onClick={() => startNewGame()}
            className="min-h-[50px] px-8 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-semibold inline-flex items-center gap-2 transition-opacity cursor-pointer"
          >
            {status === 'idle' ? <Play className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
            <span>{status === 'idle' ? 'ابدأ تحدي الذاكرة' : 'حاول مجدداً'}</span>
          </button>
        )}
        {status === 'input' && (
          <span className="text-xs text-[#94A3B8] tabular-nums">المستوى الحالي: {level}</span>
        )}
      </div>
    </div>
  );
}
