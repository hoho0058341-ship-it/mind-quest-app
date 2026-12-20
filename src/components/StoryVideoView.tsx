import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Captions,
  Download,
  Film,
  Home,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import s1Img from '../assets/images/yamaguchi_s1_solo_1797740880827.jpg';
import s2Img from '../assets/images/yamaguchi_s2_farewell_1797740858867.jpg';
import s3Img from '../assets/images/yamaguchi_s3_blast_1797740860172.jpg';
import s4Img from '../assets/images/yamaguchi_s4_train_1797740860328.jpg';
import s5Img from '../assets/images/yamaguchi_s5_nagasaki_1797740859423.jpg';
import s6Img from '../assets/images/yamaguchi_s6_legacy_1797740861808.jpg';

export interface StorySubtitleCue {
  start: number;
  end: number;
  text: string;
}

export interface StoryScene {
  id: number;
  title: string;
  dateLabel: string;
  start: number;
  end: number;
  image: string;
  narration: string;
  cues: StorySubtitleCue[];
}

export const YAMAGUCHI_STORY_SCENES: StoryScene[] = [
  {
    id: 1,
    title: 'رجل واحد وقنبلتان',
    dateLabel: '6 أغسطس 1945',
    start: 0,
    end: 20.73,
    image: s1Img,
    narration:
      'في السادس من أغسطس، عام ألف وتسعمئة وخمسة وأربعين... وقف رجل على بعد ثلاثة كيلومترات من قنبلة ذرية... وبعد ثلاثة أيام... كان يقف في قلب قنبلة ثانية.',
    cues: [
      { start: 0, end: 6.8, text: 'في السادس من أغسطس، عام ألف وتسعمئة وخمسة وأربعين...' },
      { start: 6.8, end: 13.5, text: 'وقف رجل على بعد ثلاثة كيلومترات من قنبلة ذرية...' },
      { start: 13.5, end: 20.73, text: 'وبعد ثلاثة أيام... كان يقف في قلب قنبلة ثانية.' },
    ],
  },
  {
    id: 2,
    title: 'صباح الوداع في هيروشيما',
    dateLabel: 'مهمة عمل',
    start: 20.73,
    end: 38.15,
    image: s2Img,
    narration:
      'تسوتومو ياماغوتشي، مهندس ياباني في الثلاثين من عمره. في ذلك الصباح، كان في مهمة عمل في مدينة هيروشيما. ودّع زوجته وطفله، وواعدهم أن يعود بعد أيام.',
    cues: [
      { start: 20.73, end: 26.8, text: 'تسوتومو ياماغوتشي، مهندس ياباني في الثلاثين من عمره.' },
      { start: 26.8, end: 32.5, text: 'في ذلك الصباح، كان في مهمة عمل في مدينة هيروشيما.' },
      { start: 32.5, end: 38.15, text: 'ودّع زوجته وطفله، وواعدهم أن يعود بعد أيام.' },
    ],
  },
  {
    id: 3,
    title: 'انفجرت السماء',
    dateLabel: 'الانفجار الأول',
    start: 38.15,
    end: 61.64,
    image: s3Img,
    narration:
      'ثم... انفجرت السماء. طار ياماغوتشي من مكانه، وسقط في حقل. أصيب بحروق في وجهه وذراعيه، وفقد سمعه مؤقتاً. لم يكن يعرف ما الذي حدث... لكنه كان يعرف شيئاً واحداً: يجب أن يعود إلى بلدته... ناغازاكي.',
    cues: [
      { start: 38.15, end: 43.2, text: 'ثم... انفجرت السماء.' },
      { start: 43.2, end: 48.0, text: 'طار ياماغوتشي من مكانه، وسقط في حقل.' },
      { start: 48.0, end: 53.5, text: 'أصيب بحروق في وجهه وذراعيه، وفقد سمعه مؤقتاً.' },
      { start: 53.5, end: 61.64, text: 'لكنه كان يعرف شيئاً واحداً: يجب أن يعود إلى بلدته... ناغازاكي.' },
    ],
  },
  {
    id: 4,
    title: 'قطار العودة',
    dateLabel: '7–8 أغسطس 1945',
    start: 61.64,
    end: 79.61,
    image: s4Img,
    narration:
      'ركب القطار مع آلاف المصابين. وصل ناغازاكي في اليوم التالي، ودخل المستشفى. وفي الثامن من أغسطس، كان في مكتب شركته يشرح لمديره ما حدث... وفجأة... سمع صوتاً يعرفه.',
    cues: [
      { start: 61.64, end: 66.2, text: 'ركب القطار مع آلاف المصابين.' },
      { start: 66.2, end: 71.2, text: 'وصل ناغازاكي في اليوم التالي، ودخل المستشفى.' },
      { start: 71.2, end: 79.61, text: 'وفي الثامن من أغسطس، كان يشرح لمديره ما حدث... وفجأة... سمع صوتاً يعرفه.' },
    ],
  },
  {
    id: 5,
    title: 'القنبلة الثانية',
    dateLabel: '9 أغسطس 1945',
    start: 79.61,
    end: 101.13,
    image: s5Img,
    narration:
      'في التاسع من أغسطس، عام ألف وتسعمئة وخمسة وأربعين... انفجرت قنبلة ثانية فوق ناغازاكي. كان ياماغوتشي على بعد ثلاثة كيلومترات مرة أخرى. طار من مكانه للمرة الثانية، ونجا... للمرة الثانية.',
    cues: [
      { start: 79.61, end: 87.2, text: 'في التاسع من أغسطس، عام ألف وتسعمئة وخمسة وأربعين... انفجرت قنبلة ثانية فوق ناغازاكي.' },
      { start: 87.2, end: 93.8, text: 'كان ياماغوتشي على بعد ثلاثة كيلومترات مرة أخرى.' },
      { start: 93.8, end: 101.13, text: 'طار من مكانه للمرة الثانية، ونجا... للمرة الثانية.' },
    ],
  },
  {
    id: 6,
    title: 'ما تبقى بعد النجاة',
    dateLabel: 'حتى عام 2010',
    start: 101.13,
    end: 124.75,
    image: s6Img,
    narration:
      'عاش ياماغوتشي حتى عام ألفين وعشرة، عن عمر يناهز ثلاثة وتسعين عاماً. أُطلق عليه اسم "الرجل الذي نجا من قنبلتين ذريتين". وكان يقول: "الأمر ليس عن النجاة... بل عن ما تبقى بعدها."',
    cues: [
      { start: 101.13, end: 108.6, text: 'عاش ياماغوتشي حتى عام ألفين وعشرة، عن عمر يناهز ثلاثة وتسعين عاماً.' },
      { start: 108.6, end: 115.6, text: 'أُطلق عليه اسم «الرجل الذي نجا من قنبلتين ذريتين».' },
      { start: 115.6, end: 124.75, text: 'وكان يقول: «الأمر ليس عن النجاة... بل عن ما تبقى بعدها.»' },
    ],
  },
];

const TOTAL_FALLBACK_DURATION = 124.75;

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface StoryVideoViewProps {
  onHome: () => void;
}

export function StoryVideoView({ onHome }: StoryVideoViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [showScript, setShowScript] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(TOTAL_FALLBACK_DURATION);

  const videoSrc = `${import.meta.env.BASE_URL}story/yamaguchi_story.mp4`;

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const activeScene = useMemo(() => {
    for (let i = YAMAGUCHI_STORY_SCENES.length - 1; i >= 0; i -= 1) {
      if (currentTime >= YAMAGUCHI_STORY_SCENES[i].start) {
        return YAMAGUCHI_STORY_SCENES[i];
      }
    }
    return YAMAGUCHI_STORY_SCENES[0];
  }, [currentTime]);

  const activeSubtitle = useMemo(() => {
    for (const cue of activeScene.cues) {
      if (currentTime >= cue.start && currentTime <= cue.end + 0.15) {
        return cue.text;
      }
    }
    return activeScene.cues[0]?.text ?? '';
  }, [activeScene, currentTime]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused || el.ended) {
      if (el.ended) el.currentTime = 0;
      void el.play();
    } else {
      el.pause();
    }
  };

  const handleSeek = (nextTime: number) => {
    const el = videoRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(duration || TOTAL_FALLBACK_DURATION, nextTime));
    el.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const handleJumpScene = (scene: StoryScene) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = scene.start + 0.05;
    setCurrentTime(scene.start + 0.05);
    void el.play();
  };

  const handleReplay = () => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    void el.play();
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const cycleSpeed = () => {
    const speeds = [0.75, 1, 1.25];
    const nextIdx = (speeds.indexOf(playbackRate) + 1) % speeds.length;
    const nextRate = speeds[nextIdx];
    setPlaybackRate(nextRate);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextRate;
    }
  };

  const toggleFullscreen = async () => {
    const container = frameRef.current;
    if (!container) return;
    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded frames
    }
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="min-h-screen w-full flex flex-col pb-28">
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-back-home="true"
            onClick={onHome}
            className="min-h-[42px] px-3 rounded-xl border border-white/12 bg-white/6 text-[#E2E8F0] hover:text-white hover:bg-white/12 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4 text-[#A78BFA]" />
            <span>الرئيسية</span>
          </button>
          <div>
            <div className="text-xs text-[#FBBF24] inline-flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5" />
              <span>فيلم أنيميشن وثائقي · بصوت عربي</span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-white">
              الرجل الذي نجا من قنبلتين ذريتين — تسوتومو ياماغوتشي
            </h1>
          </div>
        </div>

        <a
          href={videoSrc}
          download="tsutomu-yamaguchi-story-ar.mp4"
          data-download-video="true"
          className="min-h-[42px] px-4 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shadow-lg shadow-violet-950/40"
        >
          <Download className="w-4 h-4" />
          <span>تحميل الفيديو (MP4)</span>
        </a>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Cinema 16:9 Animated Video Player */}
        <section
          ref={frameRef}
          className="glass-panel rounded-2xl overflow-hidden border border-white/15 shadow-2xl shadow-black/50 bg-[#050811]"
        >
          <div className="relative aspect-video w-full bg-black overflow-hidden">
            <video
              ref={videoRef}
              src={videoSrc}
              poster={s1Img}
              playsInline
              preload="metadata"
              onClick={togglePlay}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => {
                if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
                  setDuration(e.currentTarget.duration);
                }
              }}
              className="w-full h-full object-cover cursor-pointer"
            />

            {/* Subtle top scene badge */}
            <div className="pointer-events-none absolute top-3 right-3 sm:top-4 sm:right-4 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1.5 flex items-center gap-2">
              <span className="text-[11px] font-bold text-[#FBBF24]">{activeScene.dateLabel}</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="text-xs font-semibold text-white">{activeScene.title}</span>
            </div>

            {/* Center Play Button Overlay when paused */}
            {!isPlaying && (
              <button
                type="button"
                data-story-play-overlay="true"
                onClick={togglePlay}
                aria-label="تشغيل الفيلم"
                className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/15 transition-colors cursor-pointer group"
              >
                <span className="w-20 h-20 rounded-full bg-gradient-to-l from-[#7C3AED]/95 to-[#2563EB]/95 border border-white/30 shadow-2xl shadow-black/60 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Play className="w-9 h-9 text-white fill-current mr-1" />
                </span>
              </button>
            )}

            {/* Synchronized RTL Arabic Subtitles */}
            {showSubtitles && activeSubtitle && (
              <div className="pointer-events-none absolute inset-x-4 bottom-4 sm:inset-x-10 sm:bottom-6 flex justify-center">
                <p
                  data-story-subtitle="true"
                  className="max-w-3xl text-center rounded-xl bg-black/70 backdrop-blur-sm border border-white/10 px-4 py-2 text-sm sm:text-lg font-semibold text-white leading-relaxed shadow-lg"
                >
                  {activeSubtitle}
                </p>
              </div>
            )}
          </div>

          {/* Cinema Transport Bar */}
          <div className="p-3 sm:p-4 bg-[#0B1120]/95 border-t border-white/10 space-y-3">
            {/* Scrubber with Scene Markers */}
            <div className="relative h-6 flex items-center">
              <div className="absolute inset-x-0 h-2 rounded-full bg-white/12 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-[#8B5CF6] to-[#3B82F6] transition-all duration-100"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              {YAMAGUCHI_STORY_SCENES.slice(1).map((scene) => {
                const leftPct = (scene.start / Math.max(1, duration)) * 100;
                return (
                  <span
                    key={scene.id}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-0.5 h-3.5 bg-white/40"
                    style={{ right: `${leftPct}%` }}
                  />
                );
              })}
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={currentTime}
                aria-label="التحكم في وقت الفيديو"
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="relative z-10 w-full opacity-0 cursor-pointer h-6"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-story-toggle="true"
                  onClick={togglePlay}
                  className="min-h-[40px] px-4 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                  <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReplay}
                  aria-label="إعادة من البداية"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-[#E2E8F0] inline-flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-[#E2E8F0] inline-flex items-center justify-center cursor-pointer"
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-[#FCA5A5]" /> : <Volume2 className="w-4 h-4 text-[#A78BFA]" />}
                </button>

                <span className="text-xs sm:text-sm text-[#CBD5E1] tabular-nums mr-1">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  className="min-h-[38px] px-3 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-[#E2E8F0] tabular-nums cursor-pointer"
                >
                  {playbackRate}×
                </button>

                <button
                  type="button"
                  onClick={() => setShowSubtitles((prev) => !prev)}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    showSubtitles
                      ? 'bg-[#7C3AED]/20 border-[#8B5CF6]/50 text-[#DDD6FE]'
                      : 'bg-white/6 border-white/12 text-[#94A3B8]'
                  }`}
                >
                  <Captions className="w-4 h-4" />
                  <span>الترجمة</span>
                </button>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label="ملء الشاشة"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-[#E2E8F0] inline-flex items-center justify-center cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 6 Scene Chapters Thumbnail Strip */}
        <section aria-label="مشاهد القصة" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              فصول القصة (6 مشاهد أنيميشن)
            </h2>
            <button
              type="button"
              onClick={() => setShowScript((prev) => !prev)}
              className="text-xs font-semibold text-[#A78BFA] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>{showScript ? 'إخفاء نص القصة' : 'قراءة نص القصة كاملاً'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {YAMAGUCHI_STORY_SCENES.map((scene) => {
              const isCurrent = activeScene.id === scene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  data-story-scene={scene.id}
                  onClick={() => handleJumpScene(scene)}
                  className={`rounded-xl overflow-hidden text-right border transition-all cursor-pointer flex flex-col ${
                    isCurrent
                      ? 'border-[#8B5CF6] bg-[#7C3AED]/15 shadow-lg shadow-violet-950/40'
                      : 'border-white/10 bg-white/5 hover:border-white/25'
                  }`}
                >
                  <div className="relative aspect-video w-full overflow-hidden">
                    <img
                      src={scene.image}
                      alt={scene.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {formatTime(scene.start)}
                    </span>
                  </div>
                  <div className="p-2">
                    <div className="text-[10px] text-[#FBBF24] font-semibold">
                      مشهد {scene.id}
                    </div>
                    <div className="text-xs font-bold text-white leading-snug line-clamp-1">
                      {scene.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Full Narrated Script */}
        {showScript && (
          <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4 animate-panel-enter">
            <h2 className="font-display text-lg font-bold text-white">النص الكامل للراوي</h2>
            <div className="space-y-3 text-sm sm:text-base text-[#E2E8F0] leading-loose">
              {YAMAGUCHI_STORY_SCENES.map((scene) => (
                <p key={scene.id} className="glass-subtle rounded-xl p-3.5">
                  <strong className="text-[#FBBF24] ml-2">[{scene.title}]</strong>
                  {scene.narration}
                </p>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
