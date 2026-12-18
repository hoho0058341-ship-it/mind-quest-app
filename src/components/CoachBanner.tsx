interface CoachBannerProps {
  message: string;
  mood?: 'welcome' | 'correct' | 'streak' | 'wrong' | 'levelup' | 'victory';
  compact?: boolean;
}

export function CoachBanner({ message, mood = 'welcome', compact = false }: CoachBannerProps) {
  const accent =
    mood === 'streak' || mood === 'levelup' || mood === 'victory'
      ? 'border-[#FBBF24]/35 bg-[#D97706]/10'
      : mood === 'correct'
        ? 'border-[#34D399]/35 bg-[#059669]/10'
        : mood === 'wrong'
          ? 'border-[#60A5FA]/35 bg-[#2563EB]/10'
          : 'border-[#8B5CF6]/30 bg-white/5';

  return (
    <div
      className={`rounded-2xl border backdrop-blur-md flex items-center gap-3.5 ${accent} ${
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5'
      }`}
    >
      {/* Interactive Mentor Character SVG */}
      <div className="w-11 h-11 rounded-full shrink-0 bg-gradient-to-br from-[#7C3AED] to-[#2563EB] p-[2px] shadow-sm">
        <div className="w-full h-full rounded-full bg-[#0F172A] flex items-center justify-center">
          <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
            <circle cx="20" cy="18" r="10" fill="#FDE68A" />
            <path d="M10 17 C10 8, 30 8, 30 17 C27 13, 13 13, 10 17 Z" fill="#1E1B4B" />
            <circle cx="16.5" cy="18" r="1.4" fill="#0F172A" />
            <circle cx="23.5" cy="18" r="1.4" fill="#0F172A" />
            {mood === 'wrong' ? (
              <path d="M16 23 Q20 21.5 24 23" stroke="#0F172A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            ) : (
              <path d="M15.5 21.5 Q20 25.5 24.5 21.5" stroke="#0F172A" strokeWidth="1.7" fill="none" strokeLinecap="round" />
            )}
            <path d="M11 35 C12 28, 28 28, 29 35" fill="#7C3AED" />
          </svg>
        </div>
      </div>

      <div className="min-w-0">
        <div className="text-[11px] font-bold text-[#A78BFA]">المرشد الذكي · حكيم</div>
        <p className={`text-[#F1F5F9] leading-snug ${compact ? 'text-xs sm:text-sm' : 'text-sm'}`}>
          {message}
        </p>
      </div>
    </div>
  );
}
