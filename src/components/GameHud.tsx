import { Home, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { formatSecondsArabic } from '../game/engine';

interface GameHudProps {
  currentIndex: number;
  totalQuestions: number;
  score: number;
  streak: number;
  timeRemaining: number;
  timeLimit: number;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export function GameHud({
  currentIndex,
  totalQuestions,
  score,
  streak,
  timeRemaining,
  timeLimit,
  muted,
  onToggleMute,
  onPause,
  onRestart,
  onHome,
}: GameHudProps) {
  const ratio = Math.max(0, Math.min(1, timeRemaining / Math.max(1, timeLimit)));
  const isUrgent = timeRemaining <= 8 && timeRemaining > 0;
  const isCritical = timeRemaining <= 4 && timeRemaining > 0;
  const barColor = isCritical
    ? 'bg-[#EF4444]'
    : isUrgent
      ? 'bg-[#F59E0B]'
      : 'bg-gradient-to-l from-[#8B5CF6] to-[#3B82F6]';
  const timerStateLabel = isCritical ? 'الوقت ينفد' : isUrgent ? 'أسرع' : 'متاح';

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-2">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <button
            type="button"
            data-back-home="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onHome();
            }}
            aria-label="رجوع للرئيسية"
            className="min-h-[42px] px-3 sm:px-3.5 rounded-xl border border-white/12 bg-white/6 text-[#E2E8F0] hover:bg-white/12 hover:text-white transition-colors inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Home className="w-4 h-4 text-[#A78BFA]" />
            <span className="hidden sm:inline">رجوع للرئيسية</span>
            <span className="sm:hidden">الرئيسية</span>
          </button>

          <div className="flex flex-col">
            <span className="text-xs text-[#94A3B8] whitespace-nowrap">السؤال</span>
            <span className="font-display text-lg sm:text-2xl font-bold text-white tabular-nums leading-tight whitespace-nowrap">
              {currentIndex + 1} <span className="text-sm sm:text-base font-semibold text-[#94A3B8]">من</span> {totalQuestions}
            </span>
          </div>

          <div className="h-8 w-px bg-white/10 shrink-0" aria-hidden="true" />

          <div className="flex flex-col">
            <span className="text-xs text-[#94A3B8] whitespace-nowrap">النقاط</span>
            <span className="font-display text-lg sm:text-2xl font-bold text-[#A78BFA] tabular-nums leading-tight whitespace-nowrap">
              {score}
            </span>
          </div>

          {streak >= 2 && (
            <>
              <div className="hidden sm:block h-8 w-px bg-white/10 shrink-0" aria-hidden="true" />
              <div className="hidden sm:flex flex-col">
                <span className="text-xs text-[#94A3B8] whitespace-nowrap">سلسلة</span>
                <span className="font-display text-xl sm:text-2xl font-bold text-[#FBBF24] tabular-nums leading-tight whitespace-nowrap">
                  ×{streak}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-white/10 bg-white/6 text-[#CBD5E1] hover:bg-white/12 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="إيقاف مؤقت"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-white/10 bg-white/6 text-[#CBD5E1] hover:bg-white/12 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="إعادة الاختبار"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-white/10 bg-white/6 text-[#CBD5E1] hover:bg-white/12 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Gradient Timer Strip */}
      <div className="mt-3 flex items-center gap-3">
        <div
          className="relative flex-1 h-2 bg-white/10 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.ceil(timeRemaining)}
          aria-valuemin={0}
          aria-valuemax={timeLimit}
          aria-label="الوقت المتبقي"
        >
          <div
            className={`absolute inset-y-0 right-0 w-full origin-right transition-transform duration-100 ease-linear ${barColor}`}
            style={{ transform: `scaleX(${ratio})` }}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0 text-xs sm:text-sm tabular-nums whitespace-nowrap">
          <span
            className={
              isCritical
                ? 'text-[#F87171] font-semibold'
                : isUrgent
                  ? 'text-[#FBBF24] font-semibold'
                  : 'text-[#CBD5E1]'
            }
          >
            {formatSecondsArabic(timeRemaining)}
          </span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span className="text-[#94A3B8]">{timerStateLabel}</span>
        </div>
      </div>
    </div>
  );
}
