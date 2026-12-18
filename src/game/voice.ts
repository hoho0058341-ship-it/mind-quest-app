/**
 * Saudi Arabic Voice Assistant
 * Default engine: authentic server-backed Saudi Arabic TTS (`/api/tts`).
 * Optional secondary engine: browser Web Speech API (`ar-SA`).
 */

export type VoiceEngine = 'saudi' | 'browser';
export type SaudiVoiceId = 'faisal' | 'noura' | 'salman';

export interface SaudiVoiceOption {
  id: SaudiVoiceId;
  label: string;
  description: string;
}

export const SAUDI_VOICES: SaudiVoiceOption[] = [
  {
    id: 'faisal',
    label: 'فيصل',
    description: 'صوت سعودي رجالي هادئ وواضح',
  },
  {
    id: 'noura',
    label: 'نورة',
    description: 'صوت سعودي نسائي دافئ ومشجع',
  },
  {
    id: 'salman',
    label: 'سلمان',
    description: 'صوت سعودي حماسي للمسابقات',
  },
];

export interface VoiceSettings {
  voiceMuted: boolean;
  selectedVoiceURI: string;
  rate: number; // 0.75..1.35
  engine: VoiceEngine;
  saudiVoiceId: SaudiVoiceId;
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  voiceMuted: false,
  selectedVoiceURI: '',
  rate: 0.98,
  engine: 'saudi',
  saudiVoiceId: 'faisal',
};

export interface AvailableVoice {
  voiceURI: string;
  name: string;
  lang: string;
  isSaudi: boolean;
  isArabic: boolean;
}

export type VoicePlaybackState = 'idle' | 'loading' | 'playing' | 'error';

export interface VoiceStatus {
  state: VoicePlaybackState;
  activeText: string;
  error: string | null;
}

type StatusListener = (status: VoiceStatus) => void;

let currentStatus: VoiceStatus = { state: 'idle', activeText: '', error: null };
const statusListeners = new Set<StatusListener>();

function emitStatus(next: VoiceStatus): void {
  currentStatus = next;
  for (const listener of statusListeners) {
    listener(next);
  }
}

export function getVoiceStatus(): VoiceStatus {
  return currentStatus;
}

export function subscribeVoiceStatus(listener: StatusListener): () => void {
  statusListeners.add(listener);
  listener(currentStatus);
  return () => {
    statusListeners.delete(listener);
  };
}

let activeAudio: HTMLAudioElement | null = null;
let activeAbort: AbortController | null = null;

// Bounded client-side Object URL cache for instant replays.
const MAX_CLIENT_AUDIO_CACHE = 40;
const clientAudioCache = new Map<string, string>();

function getClientCachedUrl(key: string): string | undefined {
  const existing = clientAudioCache.get(key);
  if (!existing) return undefined;
  clientAudioCache.delete(key);
  clientAudioCache.set(key, existing);
  return existing;
}

function setClientCachedUrl(key: string, objectUrl: string): void {
  if (clientAudioCache.has(key)) {
    const old = clientAudioCache.get(key);
    if (old && old !== objectUrl) URL.revokeObjectURL(old);
    clientAudioCache.delete(key);
  } else if (clientAudioCache.size >= MAX_CLIENT_AUDIO_CACHE) {
    const oldestKey = clientAudioCache.keys().next().value;
    if (oldestKey !== undefined) {
      const oldestUrl = clientAudioCache.get(oldestKey);
      if (oldestUrl) URL.revokeObjectURL(oldestUrl);
      clientAudioCache.delete(oldestKey);
    }
  }
  clientAudioCache.set(key, objectUrl);
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function listAvailableVoices(): AvailableVoice[] {
  if (!isSpeechSupported()) return [];
  const raw = window.speechSynthesis.getVoices();
  const mapped: AvailableVoice[] = raw.map((v) => {
    const langLower = v.lang.toLowerCase();
    const isSaudi = langLower.startsWith('ar-sa') || v.name.includes('Saudi') || v.name.includes('سعود');
    const isArabic = langLower.startsWith('ar');
    return {
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      isSaudi,
      isArabic,
    };
  });
  return mapped.sort((a, b) => {
    if (a.isSaudi !== b.isSaudi) return a.isSaudi ? -1 : 1;
    if (a.isArabic !== b.isArabic) return a.isArabic ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export function hasSaudiArabicVoice(): boolean {
  return listAvailableVoices().some((v) => v.isSaudi || v.isArabic);
}

export function stopSpeaking(): void {
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore audio pause errors
    }
    activeAudio = null;
  }
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synth cancel errors
    }
  }
  if (currentStatus.state !== 'idle' || currentStatus.error !== null) {
    emitStatus({ state: 'idle', activeText: '', error: null });
  }
}

function playBrowserArabic(
  text: string,
  settings: VoiceSettings,
  voiceOverrideURI?: string,
): boolean {
  if (!isSpeechSupported()) {
    emitStatus({
      state: 'error',
      activeText: text,
      error: 'هذا المتصفح لا يدعم القراءة الصوتية المدمجة.',
    });
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-SA';
    utterance.rate = Math.min(1.4, Math.max(0.7, settings.rate || 0.98));
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const targetURI = voiceOverrideURI ?? settings.selectedVoiceURI;
    let chosen = targetURI ? voices.find((v) => v.voiceURI === targetURI) : undefined;
    if (!chosen) {
      chosen =
        voices.find((v) => v.lang.toLowerCase().startsWith('ar-sa')) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
    }
    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang || 'ar-SA';
    }

    utterance.onstart = () => emitStatus({ state: 'playing', activeText: text, error: null });
    utterance.onend = () => emitStatus({ state: 'idle', activeText: '', error: null });
    utterance.onerror = () =>
      emitStatus({
        state: 'error',
        activeText: text,
        error: 'تعذر تشغيل صوت المتصفح، جرّب الصوت السعودي الطبيعي.',
      });

    emitStatus({ state: 'playing', activeText: text, error: null });
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    emitStatus({
      state: 'error',
      activeText: text,
      error: 'تعذر تشغيل صوت المتصفح.',
    });
    return false;
  }
}

async function playSaudiServerTTS(
  text: string,
  settings: VoiceSettings,
): Promise<boolean> {
  const voiceId: SaudiVoiceId =
    settings.saudiVoiceId && SAUDI_VOICES.some((v) => v.id === settings.saudiVoiceId)
      ? settings.saudiVoiceId
      : 'faisal';
  const cacheKey = `${voiceId}:${text}`;
  const rate = Math.min(1.35, Math.max(0.75, settings.rate || 0.98));

  const playUrl = async (url: string): Promise<boolean> => {
    const audio = new Audio(url);
    audio.playbackRate = rate;
    activeAudio = audio;
    audio.onended = () => {
      if (activeAudio === audio) {
        activeAudio = null;
        emitStatus({ state: 'idle', activeText: '', error: null });
      }
    };
    audio.onerror = () => {
      if (activeAudio === audio) {
        activeAudio = null;
        emitStatus({
          state: 'error',
          activeText: text,
          error: 'تعذر تشغيل الملف الصوتي السعودي.',
        });
      }
    };
    emitStatus({ state: 'playing', activeText: text, error: null });
    try {
      await audio.play();
      return true;
    } catch {
      emitStatus({
        state: 'error',
        activeText: text,
        error: 'اضغط على زر الاستماع لتشغيل الصوت السعودي.',
      });
      return false;
    }
  };

  const cachedUrl = getClientCachedUrl(cacheKey);
  if (cachedUrl) {
    return playUrl(cachedUrl);
  }

  const controller = new AbortController();
  activeAbort = controller;
  emitStatus({ state: 'loading', activeText: text, error: null });

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voiceId }),
      signal: controller.signal,
    });

    if (controller.signal.aborted) return false;

    if (!res.ok) {
      let message = 'تعذر توليد الصوت السعودي حالياً.';
      try {
        const errBody = (await res.json()) as { error?: string };
        if (errBody?.error) message = errBody.error;
      } catch {
        // Ignore JSON parse failures
      }
      emitStatus({ state: 'error', activeText: text, error: message });
      return false;
    }

    const blob = await res.blob();
    if (controller.signal.aborted) return false;

    const objectUrl = URL.createObjectURL(blob);
    setClientCachedUrl(cacheKey, objectUrl);
    if (activeAbort === controller) {
      activeAbort = null;
    }
    return await playUrl(objectUrl);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') return false;
    emitStatus({
      state: 'error',
      activeText: text,
      error: 'تعذر الاتصال بخدمة الصوت السعودي. تحقق من الاتصال أو جرّب صوت المتصفح.',
    });
    return false;
  }
}

export function speakArabic(
  text: string,
  settings: VoiceSettings,
  options?: { force?: boolean; voiceOverrideURI?: string },
): boolean {
  const cleanText = text.trim();
  if (!cleanText) return false;
  if (settings.voiceMuted && !options?.force) return false;
  if (typeof window === 'undefined') return false;

  stopSpeaking();

  const engine: VoiceEngine = settings.engine ?? 'saudi';
  if (engine === 'browser') {
    return playBrowserArabic(cleanText, settings, options?.voiceOverrideURI);
  }

  void playSaudiServerTTS(cleanText, settings);
  return true;
}

export function buildResultSpeechText(params: {
  sourceLabel: string;
  correct: number;
  total: number;
  score: number;
}): string {
  const ratio = params.total > 0 ? params.correct / params.total : 0;
  const cheer =
    ratio >= 0.8
      ? 'ما شاء الله تبارك الله، أداء رائع ومتميز جداً! استمر على هذا الإبداع.'
      : ratio >= 0.5
        ? 'أحسنت يا بطل! نتيجة طيبة، ومع جولة أخرى ستصل للقمة بإذن الله.'
        : 'محاولة موفقة وبداية طيبة، لا تتوقف وجرّب مرة ثانية وستبهرنا بنتيجتك.';
  return `انتهى ${params.sourceLabel}. أجبت بشكل صحيح عن ${params.correct} من أصل ${params.total} أسئلة، وحصلت على ${params.score} نقطة. ${cheer}`;
}
