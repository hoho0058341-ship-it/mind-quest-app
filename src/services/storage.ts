import type { LibraryQuestion } from '../game/library';
import type { VoiceSettings } from '../game/voice';
import type { PersistedStats } from '../game/types';
import type { SuiteStats } from '../game/suite';

export const USED_QUESTIONS_STORAGE_KEY = 'mizan_al_aql_used_questions_v1';
export const PROGRESS_STORAGE_KEY = 'mizan_al_aql_progress_v1';
export const PLAYER_NAME_STORAGE_KEY = 'mizan_al_aql_user_name_v1';
export const QUESTION_USAGE_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface DailyQuestionUsage {
  usedQuestionIds: string[];
  startedAt: number;
}

export interface PersistedSettings {
  userName: string;
  muted: boolean;
  coachEnabled: boolean;
  voiceSettings: VoiceSettings;
}

export interface PersistedProgress {
  schema: 'mizan_al_aql_progress_v1';
  savedAt: string;
  points: number;
  xp: number;
  level: number;
  badges: string[];
  usedQuestionIds: string[];
  stats: PersistedStats;
  suiteStats: SuiteStats;
  customQuestions: LibraryQuestion[];
  settings: PersistedSettings;
}

function getStorage(): Storage | null {
  return typeof window === 'undefined' ? null : window.localStorage;
}

export function loadPlayerName(): string {
  try {
    return getStorage()?.getItem(PLAYER_NAME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  const storage = getStorage();
  if (storage) storage.setItem(PLAYER_NAME_STORAGE_KEY, name.trim().slice(0, 40));
}

function parseUsage(raw: string | null, now: number): DailyQuestionUsage {
  if (!raw) return { usedQuestionIds: [], startedAt: now };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return {
        usedQuestionIds: parsed.filter((id): id is string => typeof id === 'string'),
        startedAt: now,
      };
    }
    if (!parsed || typeof parsed !== 'object') return { usedQuestionIds: [], startedAt: now };

    const record = parsed as Record<string, unknown>;
    if (
      !Array.isArray(record.usedQuestionIds) ||
      typeof record.startedAt !== 'number' ||
      !Number.isFinite(record.startedAt)
    ) {
      return { usedQuestionIds: [], startedAt: now };
    }
    return {
      usedQuestionIds: record.usedQuestionIds.filter((id): id is string => typeof id === 'string'),
      startedAt: record.startedAt,
    };
  } catch {
    return { usedQuestionIds: [], startedAt: now };
  }
}

export function loadDailyQuestionUsage(now = Date.now()): DailyQuestionUsage {
  const storage = getStorage();
  if (!storage) return { usedQuestionIds: [], startedAt: now };

  try {
    const raw = storage.getItem(USED_QUESTIONS_STORAGE_KEY);
    const usage = parseUsage(raw, now);
    if (raw) {
      let isLegacyArray = false;
      try {
        isLegacyArray = Array.isArray(JSON.parse(raw));
      } catch {
        // Malformed stored data is handled by parseUsage.
      }
      if (isLegacyArray) storage.setItem(USED_QUESTIONS_STORAGE_KEY, JSON.stringify(usage));
    }
    if (now - usage.startedAt >= QUESTION_USAGE_WINDOW_MS || usage.startedAt > now) {
      const fresh = { usedQuestionIds: [], startedAt: now };
      storage.setItem(USED_QUESTIONS_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return usage;
  } catch {
    return { usedQuestionIds: [], startedAt: now };
  }
}

export function saveDailyQuestionUsage(
  usedQuestionIds: readonly string[],
  now = Date.now(),
): DailyQuestionUsage {
  const storage = getStorage();
  const current = loadDailyQuestionUsage(now);
  const next = {
    usedQuestionIds: Array.from(new Set(usedQuestionIds)),
    startedAt: current.startedAt,
  };
  if (storage) storage.setItem(USED_QUESTIONS_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function resetDailyQuestionUsage(now = Date.now()): DailyQuestionUsage {
  const fresh = { usedQuestionIds: [], startedAt: now };
  const storage = getStorage();
  if (storage) storage.setItem(USED_QUESTIONS_STORAGE_KEY, JSON.stringify(fresh));
  return fresh;
}

export function getDailyQuestionUsageRemainingMs(now = Date.now()): number {
  const usage = loadDailyQuestionUsage(now);
  return Math.max(0, QUESTION_USAGE_WINDOW_MS - (now - usage.startedAt));
}

export function saveProgressSnapshot(progress: PersistedProgress): void {
  const storage = getStorage();
  if (storage) storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
}
