import { useEffect, useState } from 'react';
import { Loader2, Square, Volume2, VolumeX } from 'lucide-react';
import {
  speakArabic,
  stopSpeaking,
  subscribeVoiceStatus,
  type VoiceSettings,
  type VoiceStatus,
} from '../game/voice';

interface SpeakButtonProps {
  text: string;
  voiceSettings: VoiceSettings;
  label?: string;
  className?: string;
}

export function SpeakButton({
  text,
  voiceSettings,
  label = 'اسمع السؤال',
  className = '',
}: SpeakButtonProps) {
  const [status, setStatus] = useState<VoiceStatus>({
    state: 'idle',
    activeText: '',
    error: null,
  });

  useEffect(() => subscribeVoiceStatus(setStatus), []);

  const cleanText = text.trim();
  const isThisActive = status.activeText === cleanText;
  const isLoading = isThisActive && status.state === 'loading';
  const isPlaying = isThisActive && status.state === 'playing';
  const hasError = isThisActive && status.state === 'error' && Boolean(status.error);

  const handleClick = () => {
    if (isLoading || isPlaying) {
      stopSpeaking();
      return;
    }
    speakArabic(text, voiceSettings, { force: true });
  };

  const displayLabel = isLoading
    ? 'جارٍ التحضير...'
    : isPlaying
      ? 'إيقاف الصوت'
      : label;

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleClick}
        data-speak="true"
        data-speak-state={isThisActive ? status.state : 'idle'}
        aria-label={displayLabel}
        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
          isPlaying
            ? 'border-[#34D399]/50 bg-[#059669]/20 text-[#6EE7B7]'
            : isLoading
              ? 'border-[#8B5CF6]/50 bg-[#7C3AED]/20 text-[#DDD6FE]'
              : 'border-white/12 bg-white/6 hover:bg-white/12 hover:border-[#8B5CF6]/50 text-[#C4B5FD]'
        } ${className}`}
      >
        {isLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C4B5FD]" />
        ) : isPlaying ? (
          <Square className="w-3 h-3 fill-current text-[#34D399]" />
        ) : voiceSettings.voiceMuted ? (
          <VolumeX className="w-3.5 h-3.5 text-[#94A3B8]" />
        ) : (
          <Volume2 className="w-3.5 h-3.5 text-[#A78BFA]" />
        )}
        <span>{displayLabel}</span>
      </button>
      {hasError && (
        <span className="text-[11px] text-[#FCA5A5] max-w-[240px] leading-snug">
          {status.error}
        </span>
      )}
    </div>
  );
}
