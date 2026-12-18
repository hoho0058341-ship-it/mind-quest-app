import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Lightbulb,
  Lock,
  LockOpen,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import {
  checkBalancePuzzle,
  checkCodeLockPuzzle,
  checkSymmetryGrid,
  getGearTargetDirection,
} from '../game/suite';
import type {
  BalancePuzzle,
  CodeLockPuzzle,
  GearsPuzzle,
  InteractivePuzzle,
  SymmetryPuzzle,
} from '../game/interactive';
import { soundEngine } from '../game/sound';

interface InteractivePuzzleViewProps {
  puzzle: InteractivePuzzle;
  onComplete: (isCorrect: boolean, usedHint: boolean, pointsEarned: number) => void;
  onNext: () => void;
  nextLabel?: string;
}

function buildGearPath(teeth: number, outerR: number, innerR: number): string {
  const step = (Math.PI * 2) / (teeth * 2);
  const parts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a1 = i * step;
    const a2 = a1 + step * 0.65;
    const x1 = 50 + Math.cos(a1) * r;
    const y1 = 50 + Math.sin(a1) * r;
    const x2 = 50 + Math.cos(a2) * r;
    const y2 = 50 + Math.sin(a2) * r;
    parts.push(`${i === 0 ? 'M' : 'L'} ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  }
  return `${parts.join(' ')} Z`;
}

function BalanceInteractive({
  puzzle,
  hintShown,
  locked,
  onSubmit,
}: {
  puzzle: BalancePuzzle;
  hintShown: boolean;
  locked: boolean;
  onSubmit: (isCorrect: boolean) => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);

  useEffect(() => {
    setSelected([]);
  }, [puzzle.id]);

  const status = checkBalancePuzzle(puzzle, selected);
  const angle = Math.max(-14, Math.min(14, (status.rightSum - status.leftSum) * 1.4));

  const toggleWeight = (idx: number) => {
    if (locked) return;
    soundEngine.playClick();
    setSelected((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  };

  return (
    <div className="space-y-6">
      <div className="glass-subtle rounded-xl px-4 py-6 flex flex-col items-center">
        <svg viewBox="0 0 360 175" className="w-full max-w-md h-auto block" role="img" aria-label="ميزان ذو كفتين تفاعلي">
          <path d="M 150 162 L 210 162 L 190 148 L 170 148 Z" fill="#475569" />
          <rect x="175" y="54" width="10" height="96" rx="2" fill="#94A3B8" />
          <circle cx="180" cy="54" r="9" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" />

          <g
            style={{
              transformOrigin: '180px 54px',
              transform: `rotate(${angle}deg)`,
              transition: 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <rect x="52" y="49" width="256" height="10" rx="5" fill="#CBD5E1" />

            <g transform="translate(76, 54)">
              <line x1="0" y1="0" x2="-26" y2="54" stroke="#94A3B8" strokeWidth="2" />
              <line x1="0" y1="0" x2="26" y2="54" stroke="#94A3B8" strokeWidth="2" />
              <path d="M -38 54 L 38 54 Q 32 70 0 70 Q -32 70 -38 54 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
              <text x="0" y="44" textAnchor="middle" className="fill-[#F1F5F9] text-[17px] font-bold tabular-nums">
                {status.leftSum} كجم
              </text>
            </g>

            <g transform="translate(284, 54)">
              <line x1="0" y1="0" x2="-26" y2="54" stroke="#94A3B8" strokeWidth="2" />
              <line x1="0" y1="0" x2="26" y2="54" stroke="#94A3B8" strokeWidth="2" />
              <path
                d="M -38 54 L 38 54 Q 32 70 0 70 Q -32 70 -38 54 Z"
                fill={status.isBalanced ? 'rgba(16,185,129,0.25)' : 'rgba(99,102,241,0.25)'}
                stroke={status.isBalanced ? '#34D399' : '#818CF8'}
                strokeWidth="2"
              />
              <text
                x="0"
                y="44"
                textAnchor="middle"
                className={`${status.isBalanced ? 'fill-[#6EE7B7]' : 'fill-[#C4B5FD]'} text-[17px] font-bold tabular-nums`}
              >
                {status.rightSum} كجم
              </text>
            </g>
          </g>
        </svg>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[#CBD5E1] tabular-nums">
          <span>الأوزان الثابتة يساراً: {puzzle.leftWeights.join(' + ')} كجم</span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span>الثابت يميناً: {puzzle.rightFixed.join(' + ')} كجم</span>
        </div>
      </div>

      <div>
        <div className="text-xs font-medium text-[#CBD5E1] mb-2.5">
          انقر على الأوزان لإضافتها أو إزالتها من الكفة اليمنى:
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {puzzle.availableWeights.map((w, idx) => {
            const active = selected.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={locked}
                onClick={() => toggleWeight(idx)}
                className={`min-w-[76px] min-h-[54px] px-4 py-2 rounded-xl border-2 font-display text-lg font-bold tabular-nums transition-all cursor-pointer disabled:cursor-default ${
                  active
                    ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] border-[#C4B5FD] text-white shadow-sm'
                    : 'bg-white/6 border-white/15 text-[#F1F5F9] hover:border-[#8B5CF6] hover:bg-white/10'
                }`}
              >
                {w} كجم
              </button>
            );
          })}
        </div>
      </div>

      {hintShown && (
        <div className="rounded-xl bg-[#D97706]/15 border border-[#F59E0B]/40 px-4 py-3 text-sm text-[#FDE68A] flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
          <span>{puzzle.hint}</span>
        </div>
      )}

      {!locked && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => setSelected([])}
            className="min-h-[44px] px-4 py-2 text-sm text-[#CBD5E1] hover:text-white cursor-pointer"
          >
            إزالة الأوزان المضافة
          </button>
          <button
            type="button"
            data-check-interactive="true"
            onClick={() => onSubmit(status.isBalanced)}
            className="min-h-[48px] px-7 py-2.5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-semibold transition-opacity cursor-pointer whitespace-nowrap"
          >
            تحقق من التوازن
          </button>
        </div>
      )}
    </div>
  );
}

function CodeLockInteractive({
  puzzle,
  hintShown,
  locked,
  onSubmit,
}: {
  puzzle: CodeLockPuzzle;
  hintShown: boolean;
  locked: boolean;
  onSubmit: (isCorrect: boolean) => void;
}) {
  const [digits, setDigits] = useState<[number, number, number]>([0, 0, 0]);

  useEffect(() => {
    setDigits([0, 0, 0]);
  }, [puzzle.id]);

  const adjust = (idx: 0 | 1 | 2, delta: number) => {
    if (locked) return;
    soundEngine.playClick();
    setDigits((prev) => {
      const next: [number, number, number] = [...prev];
      next[idx] = (next[idx] + delta + 10) % 10;
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="glass-subtle rounded-xl divide-y divide-white/10">
        {puzzle.clues.map((clue, idx) => (
          <div key={idx} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div dir="ltr" className="flex items-center gap-1.5">
              {clue.code.map((d, di) => (
                <span
                  key={di}
                  className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 font-display text-lg font-bold text-white flex items-center justify-center tabular-nums"
                >
                  {d}
                </span>
              ))}
            </div>
            <span className="text-xs sm:text-sm text-[#E2E8F0] font-medium">{clue.text}</span>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-[#050814] border border-white/12 p-6 flex flex-col items-center">
        <div className="flex items-center gap-2 text-xs text-[#CBD5E1] mb-4">
          {locked && checkCodeLockPuzzle(puzzle, digits) ? (
            <>
              <LockOpen className="w-4 h-4 text-[#34D399]" />
              <span className="text-[#34D399]">تم فتح القفل بنجاح</span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 text-[#A78BFA]" />
              <span>اضبط الأرقام الثلاثة من اليسار إلى اليمين</span>
            </>
          )}
        </div>

        <div dir="ltr" className="flex items-center gap-4">
          {([0, 1, 2] as const).map((idx) => (
            <div key={idx} className="flex flex-col items-center gap-2">
              <button
                type="button"
                disabled={locked}
                aria-label={`زيادة الرقم ${idx + 1}`}
                onClick={() => adjust(idx, 1)}
                className="w-12 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
              <div className="w-16 h-16 rounded-xl bg-gradient-to-b from-white to-[#E2E8F0] text-[#0F172A] font-display text-3xl font-bold flex items-center justify-center tabular-nums shadow-inner">
                {digits[idx]}
              </div>
              <button
                type="button"
                disabled={locked}
                aria-label={`إنقاص الرقم ${idx + 1}`}
                onClick={() => adjust(idx, -1)}
                className="w-12 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors disabled:opacity-40 cursor-pointer"
              >
                −
              </button>
            </div>
          ))}
        </div>
      </div>

      {hintShown && (
        <div className="rounded-xl bg-[#D97706]/15 border border-[#F59E0B]/40 px-4 py-3 text-sm text-[#FDE68A] flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
          <span>{puzzle.hint}</span>
        </div>
      )}

      {!locked && (
        <div className="flex justify-end">
          <button
            type="button"
            data-check-interactive="true"
            onClick={() => onSubmit(checkCodeLockPuzzle(puzzle, digits))}
            className="min-h-[48px] px-7 py-2.5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-semibold transition-opacity cursor-pointer whitespace-nowrap"
          >
            تجربة الرمز
          </button>
        </div>
      )}
    </div>
  );
}

function SymmetryInteractive({
  puzzle,
  hintShown,
  locked,
  onSubmit,
}: {
  puzzle: SymmetryPuzzle;
  hintShown: boolean;
  locked: boolean;
  onSubmit: (isCorrect: boolean) => void;
}) {
  const [selectedRight, setSelectedRight] = useState<string[]>([]);

  useEffect(() => {
    setSelectedRight([]);
  }, [puzzle.id]);

  const leftSet = new Set(puzzle.lockedLeft.map(([r, c]) => `${r},${c}`));

  const toggleRightCell = (r: number, c: number) => {
    if (locked || c < 2) return;
    const key = `${r},${c}`;
    soundEngine.playClick();
    setSelectedRight((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key],
    );
  };

  const result = checkSymmetryGrid(puzzle, selectedRight);

  return (
    <div className="space-y-6">
      <div className="glass-subtle rounded-xl py-6 px-4 flex flex-col items-center">
        <div dir="ltr" className="relative grid grid-cols-4 gap-2 p-2.5 bg-[#050814] rounded-xl border border-white/15">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-[#FBBF24]"
          />
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 4 }).map((__, c) => {
              const key = `${r},${c}`;
              const isLeft = c < 2;
              const isLockedFilled = isLeft && leftSet.has(key);
              const isUserFilled = !isLeft && selectedRight.includes(key);

              if (isLeft) {
                return (
                  <div
                    key={key}
                    aria-hidden="true"
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg border transition-colors ${
                      isLockedFilled
                        ? 'bg-[#C4B5FD] border-[#DDD6FE]'
                        : 'bg-white/6 border-white/10'
                    }`}
                  />
                );
              }

              return (
                <button
                  key={key}
                  type="button"
                  disabled={locked}
                  onClick={() => toggleRightCell(r, c)}
                  aria-label={`مربع صف ${r + 1} عمود ${c + 1}، ${isUserFilled ? 'محدد' : 'فارغ'}`}
                  aria-pressed={isUserFilled}
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg border-2 transition-all cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${
                    isUserFilled
                      ? 'bg-gradient-to-br from-[#7C3AED] to-[#2563EB] border-[#93C5FD]'
                      : 'bg-white/6 border-white/15 hover:border-[#8B5CF6] hover:bg-white/12'
                  }`}
                />
              );
            }),
          )}
        </div>
        <p className="mt-3 text-xs text-[#CBD5E1]">
          النصف الأيسر ثابت (بنفسجي فاتح) · انقر في النصف الأيمن لإنشاء انعكاس مرآتي دقيق
        </p>
      </div>

      {hintShown && (
        <div className="rounded-xl bg-[#D97706]/15 border border-[#F59E0B]/40 px-4 py-3 text-sm text-[#FDE68A] flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
          <span>{puzzle.hint}</span>
        </div>
      )}

      {!locked && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedRight([])}
            className="min-h-[44px] px-4 py-2 text-sm text-[#CBD5E1] hover:text-white cursor-pointer"
          >
            مسح التحديد
          </button>
          <button
            type="button"
            data-check-interactive="true"
            onClick={() => onSubmit(result.isCorrect)}
            className="min-h-[48px] px-7 py-2.5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-semibold transition-opacity cursor-pointer whitespace-nowrap"
          >
            تحقق من التماثل
          </button>
        </div>
      )}
    </div>
  );
}

function GearsInteractive({
  puzzle,
  hintShown,
  locked,
  onSubmit,
}: {
  puzzle: GearsPuzzle;
  hintShown: boolean;
  locked: boolean;
  onSubmit: (isCorrect: boolean) => void;
}) {
  const [choice, setChoice] = useState<'cw' | 'ccw' | null>(null);

  useEffect(() => {
    setChoice(null);
  }, [puzzle.id]);

  const correctDir = getGearTargetDirection(puzzle);
  const gearPath = buildGearPath(10, 44, 34);

  const handleChoose = (dir: 'cw' | 'ccw') => {
    if (locked) return;
    setChoice(dir);
    onSubmit(dir === correctDir);
  };

  return (
    <div className="space-y-6">
      <div className="glass-subtle rounded-xl px-4 py-6 overflow-x-auto">
        <div dir="ltr" className="flex items-center justify-center gap-0 min-w-max mx-auto">
          {Array.from({ length: puzzle.gearCount }).map((_, idx) => {
            const isFirst = idx === 0;
            const isTarget = idx === puzzle.targetGearIndex;
            const dir = idx % 2 === 0 ? puzzle.firstDirection : puzzle.firstDirection === 'cw' ? 'ccw' : 'cw';
            const fill = isTarget ? '#60A5FA' : isFirst ? '#A78BFA' : '#64748B';

            return (
              <div
                key={idx}
                className="flex flex-col items-center"
                style={{ marginLeft: idx === 0 ? 0 : -12 }}
              >
                <div className="relative w-16 h-16 sm:w-20 sm:h-20">
                  <svg
                    viewBox="0 0 100 100"
                    className={`w-full h-full ${
                      isFirst || locked
                        ? dir === 'cw'
                          ? 'animate-[spin_5s_linear_infinite]'
                          : 'animate-[spin_5s_linear_infinite_reverse]'
                        : ''
                    }`}
                    aria-hidden="true"
                  >
                    <path d={gearPath} fill={fill} stroke="#0F172A" strokeWidth="1.8" />
                    <circle cx="50" cy="50" r="14" fill="#0F172A" />
                    <circle cx="50" cy="50" r="5" fill={fill} />
                  </svg>
                </div>
                <span className={`mt-1.5 text-xs font-semibold tabular-nums ${isTarget ? 'text-[#93C5FD]' : 'text-[#CBD5E1]'}`}>
                  {isFirst
                    ? `1 (${puzzle.firstDirection === 'cw' ? 'مع العقارب' : 'عكس العقارب'})`
                    : isTarget
                      ? `${idx + 1} (؟)`
                      : `${idx + 1}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {hintShown && (
        <div className="rounded-xl bg-[#D97706]/15 border border-[#F59E0B]/40 px-4 py-3 text-sm text-[#FDE68A] flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
          <span>{puzzle.hint}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={locked}
          onClick={() => handleChoose('cw')}
          className={`min-h-[60px] px-5 py-3 rounded-xl border-2 font-semibold transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-default ${
            locked && correctDir === 'cw'
              ? 'bg-[#059669]/20 border-[#10B981] text-[#6EE7B7]'
              : locked && choice === 'cw'
                ? 'bg-[#DC2626]/20 border-[#EF4444] text-[#FCA5A5]'
                : 'bg-white/6 border-white/15 text-[#F1F5F9] hover:border-[#8B5CF6] hover:bg-white/12'
          }`}
        >
          <RotateCw className="w-5 h-5" />
          <span>مع اتجاه عقارب الساعة</span>
        </button>
        <button
          type="button"
          disabled={locked}
          onClick={() => handleChoose('ccw')}
          className={`min-h-[60px] px-5 py-3 rounded-xl border-2 font-semibold transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-default ${
            locked && correctDir === 'ccw'
              ? 'bg-[#059669]/20 border-[#10B981] text-[#6EE7B7]'
              : locked && choice === 'ccw'
                ? 'bg-[#DC2626]/20 border-[#EF4444] text-[#FCA5A5]'
                : 'bg-white/6 border-white/15 text-[#F1F5F9] hover:border-[#8B5CF6] hover:bg-white/12'
          }`}
        >
          <RotateCcw className="w-5 h-5" />
          <span>عكس اتجاه عقارب الساعة</span>
        </button>
      </div>
    </div>
  );
}

export function InteractivePuzzleView({
  puzzle,
  onComplete,
  onNext,
  nextLabel = 'اللغز التالي',
}: InteractivePuzzleViewProps) {
  const [hintShown, setHintShown] = useState(false);
  const [status, setStatus] = useState<'active' | 'correct' | 'wrong'>('active');
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    setHintShown(false);
    setStatus('active');
    setShaking(false);
  }, [puzzle.id]);

  const handleSubmit = (isCorrect: boolean) => {
    if (status !== 'active') return;
    setStatus(isCorrect ? 'correct' : 'wrong');
    const base = puzzle.difficulty === 'hard' ? 240 : puzzle.difficulty === 'medium' ? 180 : 120;
    const points = isCorrect ? Math.max(60, base - (hintShown ? 35 : 0)) : 0;
    if (isCorrect) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playWrong();
      setShaking(true);
      window.setTimeout(() => setShaking(false), 420);
    }
    onComplete(isCorrect, hintShown, points);
  };

  const kindLabel =
    puzzle.kind === 'balance'
      ? 'تفاعل: ميزان الأوزان'
      : puzzle.kind === 'codelock'
        ? 'تفاعل: قفل الخزنة'
        : puzzle.kind === 'symmetry'
          ? 'تفاعل: شبكة التماثل'
          : 'تفاعل: فيزياء التروس';

  return (
    <div className={`space-y-5 ${shaking ? 'animate-shake' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs sm:text-sm font-semibold text-[#A78BFA]">{kindLabel}</span>
        <button
          type="button"
          disabled={hintShown || status !== 'active'}
          onClick={() => {
            setHintShown(true);
            soundEngine.playHint();
          }}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-white/12 bg-white/6 text-xs font-semibold text-[#E2E8F0] hover:bg-white/12 hover:border-[#FBBF24]/50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Lightbulb className="w-3.5 h-3.5 text-[#FBBF24]" />
          <span>تلميح</span>
        </button>
      </div>

      <div>
        <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
          {puzzle.title}
        </h3>
        <p className="mt-1 text-sm sm:text-base text-[#CBD5E1]">{puzzle.prompt}</p>
      </div>

      {puzzle.kind === 'balance' && (
        <BalanceInteractive
          puzzle={puzzle}
          hintShown={hintShown}
          locked={status !== 'active'}
          onSubmit={handleSubmit}
        />
      )}
      {puzzle.kind === 'codelock' && (
        <CodeLockInteractive
          puzzle={puzzle}
          hintShown={hintShown}
          locked={status !== 'active'}
          onSubmit={handleSubmit}
        />
      )}
      {puzzle.kind === 'symmetry' && (
        <SymmetryInteractive
          puzzle={puzzle}
          hintShown={hintShown}
          locked={status !== 'active'}
          onSubmit={handleSubmit}
        />
      )}
      {puzzle.kind === 'gears' && (
        <GearsInteractive
          puzzle={puzzle}
          hintShown={hintShown}
          locked={status !== 'active'}
          onSubmit={handleSubmit}
        />
      )}

      {status !== 'active' && (
        <div
          className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-panel-enter ${
            status === 'correct'
              ? 'bg-[#059669]/15 border-[#10B981]/40'
              : 'bg-[#DC2626]/15 border-[#EF4444]/40'
          }`}
        >
          <div>
            <div
              className={`flex items-center gap-2 font-bold ${
                status === 'correct' ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
              }`}
            >
              {status === 'correct' ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
              <span>{status === 'correct' ? 'حل صحيح ومتقن!' : 'المحاولة غير مطابقة'}</span>
            </div>
            <p className="mt-1 text-sm text-[#E2E8F0] leading-relaxed">
              <strong className="font-semibold text-white">التفسير: </strong>
              {puzzle.explanation}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {status === 'wrong' && (
              <button
                type="button"
                onClick={() => setStatus('active')}
                className="min-h-[46px] px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-white text-sm font-semibold hover:bg-white/16 cursor-pointer"
              >
                حاول مجدداً
              </button>
            )}
            <button
              type="button"
              data-next="true"
              onClick={onNext}
              className="min-h-[46px] px-6 py-2 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>{nextLabel}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
