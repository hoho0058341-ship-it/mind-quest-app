import { Home, Play, RotateCcw } from 'lucide-react';

export function PauseModal({
  onResume,
  onRestart,
  onHome,
}: {
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-md glass-panel rounded-2xl p-6 sm:p-8 animate-panel-enter text-center">
        <h2 id="pause-title" className="font-display text-2xl font-bold text-white">
          الاختبار متوقف مؤقتاً
        </h2>
        <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
          تم إيقاف المؤقت لحماية نتيجتك. يمكنك المتابعة متى شئت.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[50px] px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-semibold transition-opacity flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>متابعة الاختبار</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-white border border-white/10 font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة من البداية</span>
          </button>
          <button
            type="button"
            onClick={onHome}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl text-[#CBD5E1] hover:text-white hover:bg-white/6 font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>العودة للرئيسية</span>
          </button>
        </div>
      </div>
    </div>
  );
}
