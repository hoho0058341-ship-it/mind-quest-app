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
import ericCover from '../assets/images/eric_hirsch_story.svg';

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

export const ERIC_HIRSCH_STORY_SCENES: StoryScene[] = [
  {
    id: 1,
    title: 'ليلة الوصول',
    dateLabel: '1944',
    start: 0,
    end: 30,
    image: ericCover,
    narration: 'في عام ألف وتسعمئة وأربعة وأربعين فُتحت أبواب عربات الماشية في أوشفيتز. كان إريك هيرش في الرابعة عشرة فقط، نزل إلى أرضية صلبة وسط الثلوج. لم يكن يعلم أن هذه الليلة ستقسم حياته إلى نصفين وأن خطوة واحدة نحو اليمين ستفصل بين الحياة والموت.',
    cues: [
      { start: 0, end: 9, text: 'في عام ألف وتسعمئة وأربعة وأربعين فُتحت أبواب عربات الماشية في أوشفيتز.' },
      { start: 9, end: 18, text: 'كان إريك هيرش في الرابعة عشرة فقط...' },
      { start: 18, end: 30, text: 'لم يكن يعلم أن خطوة واحدة ستفصل بين الحياة والموت.' },
    ],
  },
  {
    id: 2,
    title: 'حياة قبل الجحيم',
    dateLabel: '1939',
    start: 30,
    end: 75,
    image: ericCover,
    narration: 'وُلد إريك في بلدة صغيرة في بولندا. كان طفلاً عادياً يحب الحساب ومساعدة والده في الدكان. وبعد عام ألف وتسعمئة وتسعة وثلاثين، بدأت القوانين تُجبر اليهود على ارتداء نجمة صفراء، واختفت الأصوات المألوفة واحداً تلو الآخر، حتى جاء قرار الترحيل إلى الشرق.',
    cues: [
      { start: 30, end: 41, text: 'وُلد إريك هيرش في بلدة صغيرة في بولندا.' },
      { start: 41, end: 55, text: 'كان طفلاً عادياً يحب الحساب ومساعدة والده في الدكان.' },
      { start: 55, end: 75, text: 'في عام 1939 تغيّر كل شيء، وانتهت الحياة التي عرفها.' },
    ],
  },
  {
    id: 3,
    title: 'الرحلة إلى المجهول',
    dateLabel: 'عربات الماشية',
    start: 75,
    end: 120,
    image: ericCover,
    narration: 'حُشدت عائلة هيرش مع مئات العائلات في عربات مغلقة، أيام بلا طعام أو ماء أو هواء. وعندما توقف القطار أخيراً، واجهتهم منصة مضاءة بالأضواء والكشافات والكلاب والجنود، أمام بوابة حديدية تحمل العبارة المروعة: العمل يحرركم.',
    cues: [
      { start: 75, end: 88, text: 'حُشدت العائلة مع مئات الأسر في عربة واحدة مغلقة.' },
      { start: 88, end: 103, text: 'مكثوا أياماً بلا طعام أو ماء أو هواء.' },
      { start: 103, end: 120, text: 'فُتحت الأبواب أمام ضوء كاشف وبوابة حملت كذبة قاتلة.' },
    ],
  },
  {
    id: 4,
    title: 'لحظة الاختيار',
    dateLabel: 'منصة الوصول',
    start: 120,
    end: 165,
    image: ericCover,
    narration: 'على منصة الوصول تكوّن طابوران: طابور النساء والأطفال وطابور الرجال. وقف إريك بجانب والده، وفصل الضابط العائلة بالعصا وبلا عاطفة. صرخ في قلبه شيء لا يملك تفسيرا: اركض نحو اليمين. ترك يد والده وركض نحو خط الرجال. كان هذا الخط يقود إلى العمل القسري، والخط الآخر إلى غرف الغاز.',
    cues: [
      { start: 120, end: 136, text: 'على المنصة كان الوقوف في طابورين؛ نساء وأطفال، ورجال.' },
      { start: 136, end: 150, text: 'وقف إريك بجانب والده، ثم فصل الضابط العائلة ببرود.' },
      { start: 150, end: 165, text: 'ترك يد والده وركض نحو اليمين. ونجا.' },
    ],
  },
  {
    id: 5,
    title: 'الحياة داخل الجحيم',
    dateLabel: 'رقم ب–7608',
    start: 165,
    end: 200,
    image: ericCover,
    narration: 'في اليوم التالي وُشم الرقم ب 7608 على ذراعه، وفقد صورته الوحيدة لعائلته. أصبحت الملابس أكبر بخمسة مقاسات، واكتظت الثكنة بألف رجل في مساحة لا تكفي لمئة. قبل الفجر كانت الإحصاءات والجوع والبرد، لكن إريك قاوم.',
    cues: [
      { start: 165, end: 178, text: 'وُشم على ذراعه الرقم ب 7608.' },
      { start: 178, end: 190, text: 'فقد طفولته، وصورته الوحيدة لعائلته، وملابس بدت كبيرة عليه.' },
      { start: 190, end: 200, text: 'كان الجوع موجوداً في داخله، لكنه بقي يقاوم.' },
    ],
  },
  {
    id: 6,
    title: 'المعركة نحو الحرية',
    dateLabel: 'شتاء 1945',
    start: 200,
    end: 225,
    image: ericCover,
    narration: 'مع اقتراب القوات السوفيتية في شتاء عام ألف وتسعمئة وخمسة وأربعين، أُجبر الناجون على مسيرة الموت. كان إريك نحيلاً كالعود، لكنه ظل واقفاً. وفي أواخر يناير، دخلت القوات إلى المعسكر، فُتحت البوابات، وخرج إريك على قدميه حراً.',
    cues: [
      { start: 200, end: 210, text: 'أُجبر الناجون على مسيرة الموت قرب نهاية الحرب.' },
      { start: 210, end: 218, text: 'كان إريك نحيلاً كالعود، لكنه لم يسقط.' },
      { start: 218, end: 225, text: 'في أواخر يناير خرج إريك من البوابات حراً.' },
    ],
  },
  {
    id: 7,
    title: 'الحياة بعد النجاة',
    dateLabel: 'حتى 2019',
    start: 225,
    end: 240,
    image: ericCover,
    narration: 'عاش إريك هيرش حتى عام ألفين وتسعة عشر عن عمر يناهز تسعين عاماً، وسافر حول العالم ليحكي للشباب ما حدث. كان يقول: أنا لم أنجو لأنني كنت أقوى، بل لأنني اتخذت قراراً في جزء من الثانية، وأي قرار يمكن أن يغير كل شيء.',
    cues: [
      { start: 225, end: 232, text: 'عاش إريك حتى عام ألفين وتسعة عشر.' },
      { start: 232, end: 240, text: 'وسافر ليحكي للشباب أن قراراً واحداً قد يغيّر كل شيء.' },
    ],
  },
];

const TOTAL_FALLBACK_DURATION = 240;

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


  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentTime((time) => {
        if (time >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return Math.min(duration, time + 0.25);
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [duration, isPlaying]);

  const activeScene = useMemo(() => {
    for (let i = ERIC_HIRSCH_STORY_SCENES.length - 1; i >= 0; i -= 1) {
      if (currentTime >= ERIC_HIRSCH_STORY_SCENES[i].start) {
        return ERIC_HIRSCH_STORY_SCENES[i];
      }
    }
    return ERIC_HIRSCH_STORY_SCENES[0];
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
    if (currentTime >= duration) setCurrentTime(0);
    setIsPlaying((playing) => !playing);
  };

  const handleSeek = (nextTime: number) => {
    const clamped = Math.max(0, Math.min(duration || TOTAL_FALLBACK_DURATION, nextTime));
    setCurrentTime(clamped);
  };

  const handleJumpScene = (scene: StoryScene) => {
    setCurrentTime(scene.start + 0.05);
    setIsPlaying(true);
  };

  const handleReplay = () => {
    setCurrentTime(0);
    setIsPlaying(true);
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
              الركض نحو خط الرجال — نجاة إريك هيرش
            </h1>
          </div>
        </div>

        <a
          href={`${import.meta.env.BASE_URL}story/eric-hirsch-story-ar.txt`}
          download="eric-hirsch-story-ar.txt"
          data-download-video="true"
          className="min-h-[42px] px-4 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shadow-lg shadow-violet-950/40"
        >
          <Download className="w-4 h-4" />
          <span>تحميل نص الإنتاج</span>
        </a>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Cinema 16:9 Animated Video Player */}
        <section
          ref={frameRef}
          className="glass-panel rounded-2xl overflow-hidden border border-white/15 shadow-2xl shadow-black/50 bg-[#050811]"
        >
          <div className="relative aspect-video w-full bg-black overflow-hidden">
            <img
              src={activeScene.image}
              alt={activeScene.title}
              onClick={togglePlay}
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
              {ERIC_HIRSCH_STORY_SCENES.slice(1).map((scene) => {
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
              فصول القصة (7 مشاهد أنيميشن)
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
            {ERIC_HIRSCH_STORY_SCENES.map((scene) => {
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
              {ERIC_HIRSCH_STORY_SCENES.map((scene) => (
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
