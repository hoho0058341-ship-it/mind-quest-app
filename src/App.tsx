import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Clock, Lightbulb, Scissors, X } from 'lucide-react';
import { BottomNav, type NavTabId } from './components/BottomNav';
import { ChallengeHub } from './components/ChallengeHub';
import { CoachBanner } from './components/CoachBanner';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { FriendChallengeView } from './components/FriendChallengeView';
import { FirasaPage, FIRASA_BADGE_IDS } from './firasa/FirasaPage';
import { PersonalityPage } from './personality/PersonalityPage';
import { GameHud } from './components/GameHud';
import { InsightsModal } from './components/InsightsDrawer';
import { LibraryView } from './components/LibraryView';
import { PauseModal } from './components/Modals';
import { PracticalLabView } from './components/PracticalLabView';
import { MatrixCellSVG, SpatialGridSVG, SpatialPromptVisual } from './components/PuzzleVisuals';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { SpeakButton } from './components/SpeakButton';
import { TitleScreen } from './components/TitleScreen';
import { WhoAmIGame } from './components/WhoAmIGame';
import {
  DEFAULT_STATS,
  buildSessionDeck,
  calculateQuestionPoints,
  createRunSummary,
  getEliminatedOptionIndices,
  getModeConfig,
  loadPersistedStats,
  mergePersistedStats,
  savePersistedStats,
} from './game/engine';
import {
  pickCoachMessage,
  validateBackupPayload,
  type CoachMood,
  type FullBackupPayload,
} from './game/gamification';
import { blendDomainScores, buildIQProfileReport, getNextDailyCountdown } from './game/iqProfile';
import {
  getAllLibraryQuestions,
  loadCustomQuestions,
  loadUsedQuestionIds,
  saveCustomQuestions,
  type LibraryQuestion,
} from './game/library';
import { CATEGORY_LABELS, DIFFICULTY_LABELS, QUESTION_BANK } from './game/questions';
import { soundEngine } from './game/sound';
import {
  DEFAULT_SUITE_STATS,
  computeDailyStreak,
  computePlayerLevel,
  evaluateAchievements,
  getTodayDateKey,
  loadSuiteStats,
  saveSuiteStats,
  type MistakeEntry,
  type SuiteStats,
} from './game/suite';
import type {
  AnswerRecord,
  Difficulty,
  GameModeId,
  GamePhase,
  GameRunSummary,
  IQQuestion,
  PersistedStats,
} from './game/types';
import {
  getDailyQuestionUsageRemainingMs,
  loadDailyQuestionUsage,
  loadPlayerName,
  resetDailyQuestionUsage,
  savePlayerName,
  saveDailyQuestionUsage,
  saveProgressSnapshot,
} from './services/storage';
import {
  clearPersonalityResults,
  loadFirasaResults,
  loadPersonalityResults,
} from './services/personalityStorage';
import type { FirasaResult, PersonalityResult } from './personality/types';
import {
  DEFAULT_VOICE_SETTINGS,
  buildResultSpeechText,
  speakArabic,
  stopSpeaking,
  type VoiceSettings,
} from './game/voice';

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];
const VOICE_STORAGE_KEY = 'mizan_al_aql_voice_v1';
const COACH_STORAGE_KEY = 'mizan_al_aql_coach_v1';
const MUTED_STORAGE_KEY = 'mizan_al_aql_muted_v1';
const DAILY_USAGE_SAVE_ERROR =
  'تعذر حفظ سجل الأسئلة على هذا الجهاز. صدّر نسخة احتياطية وتحقق من مساحة التخزين.';
const DAILY_USAGE_RESET_ERROR = 'تعذر حفظ إعادة تعيين سجل الأسئلة على هذا الجهاز.';
const PROGRESS_SAVE_ERROR =
  'تعذر حفظ تقدمك محلياً. صدّر نسخة احتياطية وتحقق من مساحة التخزين.';

type ActiveSection =
  | 'home'
  | 'library'
  | 'friend'
  | 'stats'
  | 'settings'
  | 'iq'
  | 'lab'
  | 'whoami'
  | 'challenge'
  | 'personality'
  | 'firasa';

function loadVoiceSettings(): VoiceSettings {
  try {
    const raw = window.localStorage.getItem(VOICE_STORAGE_KEY);
    if (!raw) return DEFAULT_VOICE_SETTINGS;
    return { ...DEFAULT_VOICE_SETTINGS, ...(JSON.parse(raw) as Partial<VoiceSettings>) };
  } catch {
    return DEFAULT_VOICE_SETTINGS;
  }
}

function loadBool(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === 'true';
  } catch {
    return fallback;
  }
}

function formatResetCountdown(milliseconds: number): string {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function App() {
  const [section, setSection] = useState<ActiveSection>('home');
  const [phase, setPhase] = useState<GamePhase>('title');
  const [selectedMode, setSelectedMode] = useState<GameModeId>('quick');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');

  const [deck, setDeck] = useState<IQQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLimit, setTimeLimit] = useState(30);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [lastPointsEarned, setLastPointsEarned] = useState(0);
  const [shaking, setShaking] = useState(false);

  // Per-session & per-question aids
  const [hintsLeft, setHintsLeft] = useState(2);
  const [eliminationsLeft, setEliminationsLeft] = useState(2);
  const [extraTimesLeft, setExtraTimesLeft] = useState(1);
  const [hintShown, setHintShown] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [hintsUsedCount, setHintsUsedCount] = useState(0);
  const [eliminationsUsedCount, setEliminationsUsedCount] = useState(0);
  const [extraTimesUsedCount, setExtraTimesUsedCount] = useState(0);

  // Persisted global settings & library state
  const [muted, setMuted] = useState(() => loadBool(MUTED_STORAGE_KEY, false));
  const [coachEnabled, setCoachEnabled] = useState(() => loadBool(COACH_STORAGE_KEY, true));
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [customQuestions, setCustomQuestions] = useState<LibraryQuestion[]>(() =>
    loadCustomQuestions(),
  );
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>(() => loadUsedQuestionIds());
  const usedQuestionIdsRef = useRef(usedQuestionIds);
  const [usageStartedAt, setUsageStartedAt] = useState(
    () => loadDailyQuestionUsage().startedAt,
  );
  const [usageRemainingMs, setUsageRemainingMs] = useState(
    () => getDailyQuestionUsageRemainingMs(),
  );
  const [userName, setUserName] = useState(() => loadPlayerName());
  const [persistenceNotice, setPersistenceNotice] = useState<string | null>(null);

  const [showShop, setShowShop] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [coachNotice, setCoachNotice] = useState<{ mood: CoachMood; text: string }>({
    mood: 'welcome',
    text: pickCoachMessage('welcome', 0.1),
  });
  const [stats, setStats] = useState<PersistedStats>(() => loadPersistedStats());
  const [suiteStats, setSuiteStats] = useState<SuiteStats>(() => loadSuiteStats());
  const [personalityResults, setPersonalityResults] = useState<PersonalityResult[]>(
    () => loadPersonalityResults(),
  );
  const [firasaResults, setFirasaResults] = useState<FirasaResult[]>(() => loadFirasaResults());
  const [runSummary, setRunSummary] = useState<GameRunSummary | null>(null);
  const [dailyCountdown, setDailyCountdown] = useState(
    () => getNextDailyCountdown().formatted,
  );

  const lastTickSecondRef = useRef<number>(-1);
  const allLibraryQuestions = useMemo(
    () => getAllLibraryQuestions(customQuestions),
    [customQuestions],
  );
  const historicalWhoAmI = useMemo(
    () => allLibraryQuestions.filter((q) => q.category === 'whoami'),
    [allLibraryQuestions],
  );
  const currentQuestion = deck[currentIndex] ?? null;
  const isAnswered = selectedOption !== null || timedOut;

  const fireConfetti = useCallback(() => {
    setConfettiKey((prev) => prev + 1);
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(false);
    window.requestAnimationFrame(() => {
      setShaking(true);
      window.setTimeout(() => setShaking(false), 420);
    });
  }, []);

  const updateSuite = useCallback(
    (updater: (prev: SuiteStats) => SuiteStats, latestBestIQ?: number) => {
      setSuiteStats((prev) => {
        const prevLevel = computePlayerLevel(prev.totalXP).level;
        const draft = updater(prev);
        const unlockedAchievements = evaluateAchievements(
          draft,
          latestBestIQ ?? stats.bestIQ,
        );
        const next: SuiteStats = { ...draft, unlockedAchievements };
        const nextLevel = computePlayerLevel(next.totalXP).level;
        if (nextLevel > prevLevel) {
          fireConfetti();
          setCoachNotice({ mood: 'levelup', text: pickCoachMessage('levelup') });
        }
        saveSuiteStats(next);
        return next;
      });
    },
    [fireConfetti, stats.bestIQ],
  );

  const markQuestionIdsUsed = useCallback((ids: readonly string[]) => {
    const next = Array.from(new Set([...usedQuestionIdsRef.current, ...ids]));
    usedQuestionIdsRef.current = next;
    setUsedQuestionIds(next);
    try {
      saveDailyQuestionUsage(next);
      setPersistenceNotice((notice) =>
        notice === DAILY_USAGE_SAVE_ERROR || notice === DAILY_USAGE_RESET_ERROR ? null : notice,
      );
    } catch {
      setPersistenceNotice(DAILY_USAGE_SAVE_ERROR);
    }
  }, []);

  const resetQuestionUsage = useCallback(() => {
    try {
      const usage = resetDailyQuestionUsage();
      setPersistenceNotice((notice) => (notice === DAILY_USAGE_RESET_ERROR ? null : notice));
      return usage;
    } catch {
      setPersistenceNotice(DAILY_USAGE_RESET_ERROR);
      return { usedQuestionIds: [], startedAt: Date.now() };
    }
  }, []);

  const recordMistake = useCallback(
    (entry: Omit<MistakeEntry, 'addedAt'>) => {
      updateSuite((prev) => {
        const exists = prev.mistakes.some((m) => m.id === entry.id);
        if (exists) return prev;
        return {
          ...prev,
          mistakes: [{ ...entry, addedAt: new Date().toISOString() }, ...prev.mistakes].slice(0, 20),
        };
      });
    },
    [updateSuite],
  );

  // Mirror game state to document.body.dataset.state
  useEffect(() => {
    if (section === 'home') {
      document.body.dataset.state = 'title';
    } else if (section === 'iq') {
      document.body.dataset.state = phase;
    } else {
      document.body.dataset.state = section;
    }
  }, [section, phase]);

  // Persist audio, coach, and voice settings
  useEffect(() => {
    soundEngine.setMuted(muted);
    try {
      window.localStorage.setItem(MUTED_STORAGE_KEY, String(muted));
    } catch {
      // ignore
    }
  }, [muted]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COACH_STORAGE_KEY, String(coachEnabled));
    } catch {
      // ignore
    }
  }, [coachEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(voiceSettings));
    } catch {
      // ignore
    }
  }, [voiceSettings]);

  useEffect(() => {
    try {
      savePlayerName(userName);
    } catch {
      // ignore
    }
  }, [userName]);

  useEffect(() => {
    const refreshUsage = () => {
      const usage = loadDailyQuestionUsage();
      setUsageRemainingMs(getDailyQuestionUsageRemainingMs());
      if (usage.startedAt !== usageStartedAt) {
        setUsageStartedAt(usage.startedAt);
        usedQuestionIdsRef.current = usage.usedQuestionIds;
        setUsedQuestionIds(usage.usedQuestionIds);
      }
    };
    const interval = window.setInterval(refreshUsage, 1000);
    return () => window.clearInterval(interval);
  }, [usageStartedAt]);

  useEffect(() => {
    const interval = window.setInterval(
      () => setDailyCountdown(getNextDailyCountdown().formatted),
      1000,
    );
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    try {
      saveProgressSnapshot({
        schema: 'mizan_al_aql_progress_v1',
        savedAt: new Date().toISOString(),
        points: stats.bestScore,
        xp: suiteStats.totalXP,
        level: computePlayerLevel(suiteStats.totalXP).level,
        badges: suiteStats.unlockedAchievements,
        usedQuestionIds,
        stats,
        suiteStats,
        customQuestions,
        settings: { userName, muted, coachEnabled, voiceSettings },
      });
      setPersistenceNotice((notice) => (notice === PROGRESS_SAVE_ERROR ? null : notice));
    } catch {
      setPersistenceNotice(PROGRESS_SAVE_ERROR);
    }
  }, [
    coachEnabled,
    customQuestions,
    muted,
    stats,
    suiteStats,
    usedQuestionIds,
    userName,
    voiceSettings,
  ]);

  const startGame = useCallback(
    (modeOverride?: GameModeId, options?: { silent?: boolean; ignoreUsed?: boolean }) => {
      const modeToUse = modeOverride ?? selectedMode;
      const cfg = getModeConfig(modeToUse);
      const availableQuestions = options?.ignoreUsed
        ? QUESTION_BANK
        : QUESTION_BANK.filter((question) => !usedQuestionIds.includes(question.id));
      const newDeck = buildSessionDeck(
        modeToUse,
        availableQuestions,
        Math.random,
        selectedDifficulty,
      );

      stopSpeaking();
      setSection('iq');
      setSelectedMode(modeToUse);
      setDeck(newDeck);
      setCurrentIndex(0);
      setSelectedOption(null);
      setTimedOut(false);
      setRecords([]);
      setScore(0);
      setStreak(0);
      setTimeLimit(cfg.timePerQuestion);
      setTimeRemaining(cfg.timePerQuestion);
      setLastPointsEarned(0);
      setShaking(false);

      // Include shop inventory bonuses gracefully
      setHintsLeft((modeToUse === 'full' ? 3 : 2) + Math.min(2, suiteStats.inventory.hints));
      setEliminationsLeft(
        (modeToUse === 'full' ? 3 : 2) + Math.min(2, suiteStats.inventory.eliminations),
      );
      setExtraTimesLeft(modeToUse === 'full' ? 2 : 1);
      setHintShown(false);
      setEliminatedIndices([]);
      setHintsUsedCount(0);
      setEliminationsUsedCount(0);
      setExtraTimesUsedCount(0);
      setRunSummary(null);
      setShowShop(false);
      setCoachNotice({ mood: 'welcome', text: pickCoachMessage('welcome') });
      lastTickSecondRef.current = -1;

      document.body.dataset.state = 'playing';
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setPhase('playing');
      if (!options?.silent) {
        soundEngine.playClick();
      }
    },
    [
      selectedMode,
      selectedDifficulty,
      suiteStats.inventory.eliminations,
      suiteStats.inventory.hints,
      usedQuestionIds,
    ],
  );

  // Support ?autostart=1 for automated verification
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startGame('quick', { silent: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commitAnswer = useCallback(
    (optionIndex: number | null) => {
      if (!currentQuestion || isAnswered || section !== 'iq' || phase !== 'playing') return;

      const isTimeout = optionIndex === null;
      const isCorrect = !isTimeout && optionIndex === currentQuestion.correctIndex;
      const spent = Math.max(0, timeLimit - timeRemaining);
      const earned = calculateQuestionPoints({
        difficulty: currentQuestion.difficulty,
        isCorrect,
        timeSpent: spent,
        timeLimit,
        streakBefore: streak,
        usedHint: hintShown,
      });

      const record: AnswerRecord = {
        questionId: currentQuestion.id,
        category: currentQuestion.category,
        difficulty: currentQuestion.difficulty,
        selectedIndex: optionIndex,
        correctIndex: currentQuestion.correctIndex,
        isCorrect,
        timeSpent: spent,
        timeLimit,
        usedHint: hintShown,
        pointsEarned: earned,
      };

      markQuestionIdsUsed([currentQuestion.id]);
      setSelectedOption(optionIndex);
      setTimedOut(isTimeout);
      setLastPointsEarned(earned);
      setRecords((prev) => [...prev, record]);
      setScore((prev) => prev + earned);
      const nextStreak = isCorrect ? streak + 1 : 0;
      setStreak(nextStreak);

      if (isCorrect) {
        soundEngine.playCorrect();
        if (nextStreak >= 2) {
          fireConfetti();
          setCoachNotice({ mood: 'streak', text: pickCoachMessage('streak') });
        } else {
          setCoachNotice({ mood: 'correct', text: pickCoachMessage('correct') });
        }
        updateSuite((prev) => {
          const boostMult = prev.inventory.xpBoosts > 0 ? 2 : 1;
          return {
            ...prev,
            totalSolved: prev.totalSolved + 1,
            totalXP: prev.totalXP + Math.round(earned / 5) * boostMult,
            coins: prev.coins + (10 + (nextStreak >= 2 ? 5 : 0)) * boostMult,
            bestStreakOverall: Math.max(prev.bestStreakOverall, nextStreak),
          };
        });
      } else {
        soundEngine.playWrong();
        triggerShake();
        setCoachNotice({ mood: 'wrong', text: pickCoachMessage('wrong') });
        recordMistake({
          id: currentQuestion.id,
          source: 'iq',
          prompt: currentQuestion.prompt,
          correctAnswer: currentQuestion.options[currentQuestion.correctIndex],
          explanation: currentQuestion.explanation,
        });
      }
    },
    [
      currentQuestion,
      fireConfetti,
      hintShown,
      isAnswered,
      markQuestionIdsUsed,
      phase,
      recordMistake,
      section,
      streak,
      timeLimit,
      timeRemaining,
      triggerShake,
      updateSuite,
    ],
  );

  // Active countdown timer
  useEffect(() => {
    if (section !== 'iq' || phase !== 'playing' || isAnswered || !currentQuestion) return;

    let lastFrame = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.25, (now - lastFrame) / 1000);
      lastFrame = now;

      setTimeRemaining((prev) => {
        const next = Math.max(0, prev - dt);
        const ceilSec = Math.ceil(next);
        if (ceilSec > 0 && ceilSec <= 5 && ceilSec !== lastTickSecondRef.current) {
          lastTickSecondRef.current = ceilSec;
          soundEngine.playTick();
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [section, phase, isAnswered, currentQuestion]);

  useEffect(() => {
    if (section === 'iq' && phase === 'playing' && !isAnswered && currentQuestion && timeRemaining <= 0) {
      commitAnswer(null);
    }
  }, [section, phase, isAnswered, currentQuestion, timeRemaining, commitAnswer]);

  const handleNextQuestion = useCallback(() => {
    if (!isAnswered) return;
    soundEngine.playClick();
    stopSpeaking();

    if (currentIndex + 1 >= deck.length) {
      const summary = createRunSummary({
        modeId: selectedMode,
        records,
        hintsUsed: hintsUsedCount,
        eliminationsUsed: eliminationsUsedCount,
        extraTimesUsed: extraTimesUsedCount,
      });
      const updatedStats = mergePersistedStats(stats, summary);
      savePersistedStats(updatedStats);
      setStats(updatedStats);

      const avgTime = summary.totalTimeSeconds / Math.max(1, summary.totalQuestions);
      const speedRatio = 1 - Math.min(timeLimit, Math.max(0, avgTime)) / Math.max(1, timeLimit);
      const speedScore = Math.round(
        summary.correctCount === 0 ? 25 : Math.min(100, speedRatio * 75 + summary.accuracy * 0.25),
      );
      const logicCat = summary.categories.find((c) => c.category === 'logic');
      const logicAccuracy = logicCat ? logicCat.accuracy : summary.accuracy;

      updateSuite(
        (prev) => {
          const boostMult = prev.inventory.xpBoosts > 0 ? 2 : 1;
          return {
            ...prev,
            totalXP: prev.totalXP + 50 * boostMult,
            coins: prev.coins + 25 * boostMult,
            inventory:
              prev.inventory.xpBoosts > 0
                ? { ...prev.inventory, xpBoosts: prev.inventory.xpBoosts - 1 }
                : prev.inventory,
            fastestSpeedScore: Math.max(prev.fastestSpeedScore, speedScore),
            bestAccuracyLogic: Math.max(prev.bestAccuracyLogic, logicAccuracy),
            domainScores: blendDomainScores(prev.domainScores, {
              logic: logicAccuracy,
              speed: speedScore,
            }),
          };
        },
        updatedStats.bestIQ,
      );

      setRunSummary(summary);
      setPhase('gameover');
      if (summary.accuracy >= 60) fireConfetti();
      soundEngine.playFinish(summary.estimatedIQ >= 115);

      if (!voiceSettings.voiceMuted) {
        speakArabic(
          buildResultSpeechText({
            sourceLabel: `اختبار الذكاء (${summary.modeLabel})`,
            correct: summary.correctCount,
            total: summary.totalQuestions,
            score: summary.totalScore,
          }),
          voiceSettings,
        );
      }
      return;
    }

    const cfg = getModeConfig(selectedMode);
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
    setTimedOut(false);
    setHintShown(false);
    setEliminatedIndices([]);
    setLastPointsEarned(0);
    setShaking(false);
    setTimeLimit(cfg.timePerQuestion);
    setTimeRemaining(cfg.timePerQuestion);
    lastTickSecondRef.current = -1;
  }, [
    currentIndex,
    deck.length,
    eliminationsUsedCount,
    extraTimesUsedCount,
    fireConfetti,
    hintsUsedCount,
    isAnswered,
    records,
    selectedMode,
    stats,
    timeLimit,
    updateSuite,
    voiceSettings,
  ]);

  const handleUseHint = useCallback(() => {
    if (isAnswered || hintShown || hintsLeft <= 0 || phase !== 'playing') return;
    setHintShown(true);
    setHintsLeft((prev) => prev - 1);
    setHintsUsedCount((prev) => prev + 1);
    soundEngine.playHint();
  }, [hintShown, hintsLeft, isAnswered, phase]);

  const handleUseEliminate = useCallback(() => {
    if (!currentQuestion || isAnswered || eliminatedIndices.length > 0 || eliminationsLeft <= 0 || phase !== 'playing') {
      return;
    }
    const removed = getEliminatedOptionIndices(currentQuestion);
    setEliminatedIndices(removed);
    setEliminationsLeft((prev) => prev - 1);
    setEliminationsUsedCount((prev) => prev + 1);
    soundEngine.playClick();
  }, [currentQuestion, eliminatedIndices.length, eliminationsLeft, isAnswered, phase]);

  const handleUseExtraTime = useCallback(() => {
    if (isAnswered || extraTimesLeft <= 0 || phase !== 'playing') return;
    setTimeLimit((prev) => prev + 15);
    setTimeRemaining((prev) => prev + 15);
    setExtraTimesLeft((prev) => prev - 1);
    setExtraTimesUsedCount((prev) => prev + 1);
    soundEngine.playHint();
  }, [extraTimesLeft, isAnswered, phase]);

  const handleTogglePause = useCallback(() => {
    if (phase === 'playing') {
      setPhase('paused');
      soundEngine.playClick();
    } else if (phase === 'paused') {
      setPhase('playing');
      soundEngine.playClick();
    }
  }, [phase]);

  const handleReturnHome = useCallback(() => {
    stopSpeaking();
    setSection('home');
    setPhase('title');
    setShowShop(false);
    soundEngine.playClick();
  }, []);

  const handleNavSelect = useCallback((tab: NavTabId) => {
    stopSpeaking();
    setShowShop(false);
    soundEngine.playClick();
    if (tab === 'home') {
      setSection('home');
      setPhase('title');
    } else if (tab === 'library') {
      setSection('library');
    } else if (tab === 'daily') {
      setSection('challenge');
    } else if (tab === 'stats') {
      setSection('stats');
    } else if (tab === 'settings') {
      setSection('settings');
    }
  }, []);

  const handleClearAll = useCallback(() => {
    savePersistedStats(DEFAULT_STATS);
    saveSuiteStats(DEFAULT_SUITE_STATS);
    saveCustomQuestions([]);
    clearPersonalityResults();
    const usage = resetQuestionUsage();
    usedQuestionIdsRef.current = usage.usedQuestionIds;
    setStats(DEFAULT_STATS);
    setSuiteStats(DEFAULT_SUITE_STATS);
    setPersonalityResults([]);
    setFirasaResults([]);
    setCustomQuestions([]);
    setUsedQuestionIds(usage.usedQuestionIds);
    setUsageStartedAt(usage.startedAt);
    setUsageRemainingMs(getDailyQuestionUsageRemainingMs());
    setUserName('');
  }, [resetQuestionUsage]);

  const handleExportBackup = useCallback(() => {
    const payload: FullBackupPayload = {
      schema: 'mizan_al_aql_backup_v1',
      exportedAt: new Date().toISOString(),
      iqStats: stats,
      suiteStats,
      customQuestions,
      usedQuestionIds,
      voiceSettings,
      muted,
      coachEnabled,
      userName,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mizan-al-aql-backup-${getTodayDateKey()}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    soundEngine.playClick();
  }, [coachEnabled, customQuestions, muted, stats, suiteStats, usedQuestionIds, userName, voiceSettings]);

  const handleImportBackup = useCallback((rawJson: string): { ok: boolean; message: string } => {
    try {
      const parsed: unknown = JSON.parse(rawJson);
      if (!validateBackupPayload(parsed)) {
        return { ok: false, message: 'صيغة ملف النسخة الاحتياطية غير صحيحة.' };
      }
      const nextStats = { ...DEFAULT_STATS, ...parsed.iqStats };
      const nextSuiteRaw = parsed.suiteStats;
      const nextSuite: SuiteStats = {
        ...DEFAULT_SUITE_STATS,
        ...nextSuiteRaw,
        inventory: {
          ...DEFAULT_SUITE_STATS.inventory,
          ...(nextSuiteRaw.inventory ?? {}),
        },
        domainScores: {
          ...DEFAULT_SUITE_STATS.domainScores,
          ...(nextSuiteRaw.domainScores ?? {}),
        },
      };
      const nextCustom = parsed.customQuestions;
      const nextUsed = parsed.usedQuestionIds;
      const nextUsage = resetQuestionUsage();
      saveDailyQuestionUsage(nextUsed);
      usedQuestionIdsRef.current = nextUsed;
      const nextVoice: VoiceSettings = {
        ...DEFAULT_VOICE_SETTINGS,
        ...parsed.voiceSettings,
      };

      savePersistedStats(nextStats);
      saveSuiteStats(nextSuite);
      saveCustomQuestions(nextCustom);
      setStats(nextStats);
      setSuiteStats(nextSuite);
      setCustomQuestions(nextCustom);
      setUsedQuestionIds(nextUsed);
      setUsageStartedAt(nextUsage.startedAt);
      setUsageRemainingMs(getDailyQuestionUsageRemainingMs());
      setVoiceSettings(nextVoice);
      if (typeof parsed.muted === 'boolean') setMuted(parsed.muted);
      if (typeof parsed.coachEnabled === 'boolean') setCoachEnabled(parsed.coachEnabled);
      if (typeof parsed.userName === 'string') setUserName(parsed.userName.slice(0, 40));
      soundEngine.playCorrect();
      return { ok: true, message: 'تم استرجاع النسخة الاحتياطية بنجاح!' };
    } catch {
      return { ok: false, message: 'تعذر قراءة الملف — تأكد أنه ملف JSON سليم.' };
    }
  }, [resetQuestionUsage]);

  const handleAddCustomQuestion = useCallback((q: LibraryQuestion) => {
    setCustomQuestions((prev) => {
      const next = [q, ...prev];
      saveCustomQuestions(next);
      return next;
    });
  }, []);

  const handleDeleteCustomQuestion = useCallback((id: string) => {
    setCustomQuestions((prev) => {
      const next = prev.filter((q) => q.id !== id);
      saveCustomQuestions(next);
      return next;
    });
  }, []);

  const handleMarkQuestionsUsed = markQuestionIdsUsed;

  const handleResetUsedIds = useCallback((idsToClear?: string[]) => {
    if (!idsToClear) {
      const usage = resetQuestionUsage();
      usedQuestionIdsRef.current = usage.usedQuestionIds;
      setUsedQuestionIds(usage.usedQuestionIds);
      setUsageStartedAt(usage.startedAt);
      setUsageRemainingMs(getDailyQuestionUsageRemainingMs());
      return;
    }
    const next = usedQuestionIdsRef.current.filter((id) => !idsToClear.includes(id));
    usedQuestionIdsRef.current = next;
    try {
      saveDailyQuestionUsage(next);
      setPersistenceNotice((notice) =>
        notice === DAILY_USAGE_SAVE_ERROR || notice === DAILY_USAGE_RESET_ERROR ? null : notice,
      );
    } catch {
      setPersistenceNotice(DAILY_USAGE_SAVE_ERROR);
    }
    setUsedQuestionIds(next);
  }, [resetQuestionUsage]);

  const handleConsumeExtraLife = useCallback((): boolean => {
    if (suiteStats.inventory.extraLives <= 0) return false;
    updateSuite((prev) => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        extraLives: Math.max(0, prev.inventory.extraLives - 1),
      },
    }));
    return true;
  }, [suiteStats.inventory.extraLives, updateSuite]);

  const iqProfileReport = useMemo(() => {
    if (!runSummary) return null;
    const cfg = getModeConfig(selectedMode);
    const logicCat = runSummary.categories.find((c) => c.category === 'logic');
    const avgTime = runSummary.totalTimeSeconds / Math.max(1, runSummary.totalQuestions);
    return buildIQProfileReport({
      sourceLabel: `اختبار الذكاء (${runSummary.modeLabel})`,
      correctCount: runSummary.correctCount,
      totalCount: runSummary.totalQuestions,
      avgTimeSeconds: avgTime,
      timeLimitSeconds: cfg.timePerQuestion,
      difficulty: selectedDifficulty,
      score: runSummary.totalScore,
      domainOverrides: {
        logic: logicCat ? Math.max(20, logicCat.accuracy) : undefined,
      },
      historicalDomains: suiteStats.domainScores,
    });
  }, [runSummary, selectedDifficulty, selectedMode, suiteStats.domainScores]);

  const historyQuestionsAnswered = stats.history.reduce(
    (total, run) => total + run.totalQuestions,
    0,
  );
  const historyCorrectAnswers = stats.history.reduce(
    (total, run) => total + run.correctCount,
    0,
  );
  const overallAccuracy = historyQuestionsAnswered
    ? Math.round((historyCorrectAnswers / historyQuestionsAnswered) * 100)
    : 0;

  // Unified keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      const key = e.key.toLowerCase();

      if (key === 'm') {
        setMuted((prev) => !prev);
        return;
      }

      if (key === 'escape' && showShop) {
        setShowShop(false);
        return;
      }

      if (section !== 'iq') return;

      if (phase === 'paused') {
        if (key === 'escape' || key === 'p') {
          e.preventDefault();
          setPhase('playing');
        }
        return;
      }

      if (phase === 'gameover') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (phase === 'playing') {
        if (key === 'escape' || key === 'p') {
          e.preventDefault();
          setPhase('paused');
          return;
        }
        if (isAnswered) {
          if (key === 'enter' || key === ' ') {
            e.preventDefault();
            handleNextQuestion();
          }
          return;
        }
        if (key === 'h') {
          handleUseHint();
          return;
        }
        const optionKeys: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
        };
        if (key in optionKeys) {
          const idx = optionKeys[key];
          if (!eliminatedIndices.includes(idx)) {
            commitAnswer(idx);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    commitAnswer,
    eliminatedIndices,
    handleNextQuestion,
    handleUseHint,
    isAnswered,
    phase,
    section,
    showShop,
    startGame,
  ]);

  const showBottomNav =
    section === 'home' ||
    section === 'library' ||
    section === 'challenge' ||
    section === 'stats' ||
    section === 'settings';

  const activeNavTab: NavTabId =
    section === 'library'
      ? 'library'
      : section === 'challenge'
        ? 'daily'
        : section === 'stats'
          ? 'stats'
          : section === 'settings'
            ? 'settings'
            : 'home';

  // ======================== RENDER ========================

  let viewContent: React.ReactNode = null;

  if (section === 'home') {
    viewContent = (
      <TitleScreen
        selectedMode={selectedMode}
        selectedDifficulty={selectedDifficulty}
        stats={stats}
        suiteStats={suiteStats}
        libraryTotalCount={allLibraryQuestions.length}
        userName={userName}
        accuracy={overallAccuracy}
        dailyCountdown={dailyCountdown}
        onSelectMode={setSelectedMode}
        onSelectDifficulty={setSelectedDifficulty}
        onStartIQ={() => startGame()}
        onOpenLab={() => {
          setSection('lab');
          soundEngine.playClick();
        }}
        onOpenWhoAmI={() => {
          setSection('whoami');
          soundEngine.playClick();
        }}
        onOpenChallenge={() => {
          setSection('challenge');
          soundEngine.playClick();
        }}
        onOpenLibrary={() => {
          setSection('library');
          soundEngine.playClick();
        }}
        onOpenFriend={() => {
          setSection('friend');
          soundEngine.playClick();
        }}
        onOpenShop={() => {
          setShowShop(true);
          soundEngine.playClick();
        }}
        onOpenInsights={() => {
          setSection('stats');
          soundEngine.playClick();
        }}
        onOpenPersonality={() => {
          setSection('personality');
          soundEngine.playClick();
        }}
        onOpenFirasa={() => {
          setSection('firasa');
          soundEngine.playClick();
        }}
      />
    );
  } else if (section === 'library') {
    viewContent = (
      <LibraryView
        allQuestions={allLibraryQuestions}
        usedIds={usedQuestionIds}
        resetCountdown={formatResetCountdown(usageRemainingMs)}
        difficulty={selectedDifficulty}
        voiceSettings={voiceSettings}
        coachEnabled={coachEnabled}
        dailyStreak={suiteStats.dailyStreak}
        unlockedBadges={suiteStats.unlockedAchievements}
        domainScores={suiteStats.domainScores}
        onHome={handleReturnHome}
        onAddCustomQuestion={handleAddCustomQuestion}
        onDeleteCustomQuestion={handleDeleteCustomQuestion}
        onMarkQuestionsUsed={handleMarkQuestionsUsed}
        onResetUsedIds={handleResetUsedIds}
        onConfetti={fireConfetti}
        onAnswerReward={(isCorrect, category, question) => {
          if (isCorrect) {
            updateSuite((prev) => ({
              ...prev,
              totalSolved: prev.totalSolved + 1,
              totalXP: prev.totalXP + 20,
              coins: prev.coins + 12,
              domainScores: blendDomainScores(
                prev.domainScores,
                category === 'logic' || category === 'math'
                  ? { logic: 86 }
                  : category === 'speed'
                    ? { speed: 86 }
                    : { knowledge: 86 },
              ),
            }));
          } else {
            recordMistake({
              id: question.id,
              source: 'practical',
              prompt: question.prompt,
              correctAnswer: question.options[question.correctIndex] ?? '',
              explanation: question.explanation,
            });
          }
        }}
      />
    );
  } else if (section === 'friend') {
    viewContent = (
      <FriendChallengeView
        allQuestions={allLibraryQuestions}
        usedIds={usedQuestionIds}
        resetCountdown={formatResetCountdown(usageRemainingMs)}
        onMarkQuestionsUsed={handleMarkQuestionsUsed}
        onResetQuestionUsage={handleResetUsedIds}
        voiceSettings={voiceSettings}
        onHome={handleReturnHome}
        onConfetti={fireConfetti}
      />
    );
  } else if (section === 'stats') {
    viewContent = (
      <InsightsModal
        iqStats={stats}
        suiteStats={suiteStats}
        personalityResults={personalityResults}
        firasaResults={firasaResults}
        asPage
        onClose={handleReturnHome}
        onOpenPersonality={() => setSection('personality')}
        onOpenFirasa={() => setSection('firasa')}
        onClearAll={handleClearAll}
        onClearMistake={(id) =>
          updateSuite((prev) => ({
            ...prev,
            mistakes: prev.mistakes.filter((m) => m.id !== id),
          }))
        }
      />
    );
  } else if (section === 'personality') {
    viewContent = (
      <PersonalityPage
        onBack={handleReturnHome}
        onResult={(result) => {
          setPersonalityResults((previous) => [result, ...previous].slice(0, 100));
          updateSuite((previous) => ({
            ...previous,
            unlockedAchievements: [...new Set([...previous.unlockedAchievements, 'self_explorer'])],
          }));
        }}
      />
    );
  } else if (section === 'firasa') {
    viewContent = (
      <FirasaPage
        onBack={handleReturnHome}
        onResult={(result) => {
          setFirasaResults((previous) => [result, ...previous].slice(0, 100));
          const earned = result.badges
            .map((badge) => FIRASA_BADGE_IDS[badge])
            .filter((badgeId): badgeId is string => Boolean(badgeId));
          if (earned.length > 0) {
            updateSuite((previous) => ({
              ...previous,
              unlockedAchievements: [...new Set([...previous.unlockedAchievements, ...earned])],
            }));
          }
        }}
      />
    );
  } else if (section === 'settings') {
    viewContent = (
      <SettingsModal
        muted={muted}
        coachEnabled={coachEnabled}
        voiceSettings={voiceSettings}
        iqStats={stats}
        suiteStats={suiteStats}
        customQuestionsCount={customQuestions.length}
        usedQuestionsCount={usedQuestionIds.length}
        userName={userName}
        asPage
        onToggleMute={() => setMuted((prev) => !prev)}
        onToggleCoach={() => setCoachEnabled((prev) => !prev)}
        onChangeVoiceSettings={setVoiceSettings}
        onChangeUserName={setUserName}
        onSaveUserName={(name) => {
          const normalizedName = name.trim().slice(0, 40);
          try {
            savePlayerName(normalizedName);
            setUserName(normalizedName);
            return true;
          } catch {
            return false;
          }
        }}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onResetProgress={handleClearAll}
        onClose={handleReturnHome}
      />
    );
  } else if (section === 'lab') {
    viewContent = (
      <PracticalLabView
        difficulty={selectedDifficulty}
        bestMemoryLevel={suiteStats.maxMemoryLevel}
        dailyStreak={suiteStats.dailyStreak}
        unlockedBadges={suiteStats.unlockedAchievements}
        domainScores={suiteStats.domainScores}
        voiceSettings={voiceSettings}
        onChangeDifficulty={setSelectedDifficulty}
        onHome={handleReturnHome}
        onConfetti={fireConfetti}
        onMemoryLevelComplete={(reachedLength, pts) => {
          const memoryScore = Math.min(100, Math.round((reachedLength / 7) * 100));
          updateSuite((prev) => ({
            ...prev,
            totalSolved: prev.totalSolved + 1,
            totalXP: prev.totalXP + Math.round(pts / 3),
            coins: prev.coins + 18,
            maxMemoryLevel: Math.max(prev.maxMemoryLevel, reachedLength),
            domainScores: blendDomainScores(prev.domainScores, { memory: memoryScore }),
          }));
        }}
        onSolved={(kind, isCorrect, pts, mistakeInfo) => {
          if (isCorrect) {
            updateSuite((prev) => ({
              ...prev,
              totalSolved: prev.totalSolved + 1,
              interactiveSolved:
                kind === 'interactive' ? prev.interactiveSolved + 1 : prev.interactiveSolved,
              totalXP: prev.totalXP + Math.round(pts / 4),
              coins: prev.coins + 15,
              domainScores: blendDomainScores(
                prev.domainScores,
                kind === 'interactive' ? { logic: 85 } : { knowledge: 82 },
              ),
            }));
          } else if (mistakeInfo) {
            recordMistake({
              id: mistakeInfo.id,
              source: 'practical',
              prompt: mistakeInfo.prompt,
              correctAnswer: mistakeInfo.correctAnswer,
              explanation: mistakeInfo.explanation,
            });
          }
        }}
      />
    );
  } else if (section === 'whoami') {
    viewContent = (
      <WhoAmIGame
        difficulty={selectedDifficulty}
        dailyStreak={suiteStats.dailyStreak}
        unlockedBadges={suiteStats.unlockedAchievements}
        domainScores={suiteStats.domainScores}
        voiceSettings={voiceSettings}
        coachEnabled={coachEnabled}
        historicalItems={historicalWhoAmI}
        usedIds={usedQuestionIds}
        resetCountdown={formatResetCountdown(usageRemainingMs)}
        onMarkQuestionsUsed={handleMarkQuestionsUsed}
        onResetQuestionUsage={handleResetUsedIds}
        onChangeDifficulty={setSelectedDifficulty}
        onHome={handleReturnHome}
        onConfetti={fireConfetti}
        onFinishRound={({ score: wScore, correct, firstClueWins, total }) => {
          const accuracy = Math.round((correct / Math.max(1, total)) * 100);
          updateSuite((prev) => ({
            ...prev,
            totalSolved: prev.totalSolved + correct,
            whoAmIGamesPlayed: prev.whoAmIGamesPlayed + 1,
            whoAmIBestScore: Math.max(prev.whoAmIBestScore, wScore),
            whoAmIFirstClueWins: prev.whoAmIFirstClueWins + firstClueWins,
            totalXP: prev.totalXP + Math.round(wScore / 10),
            coins: prev.coins + 20 + correct * 8,
            domainScores: blendDomainScores(prev.domainScores, {
              knowledge: accuracy,
            }),
          }));
        }}
      />
    );
  } else if (section === 'challenge') {
    viewContent = (
      <ChallengeHub
        difficulty={selectedDifficulty}
        suiteStats={suiteStats}
        voiceSettings={voiceSettings}
        allQuestions={allLibraryQuestions}
        usedIds={usedQuestionIds}
        resetCountdown={formatResetCountdown(usageRemainingMs)}
        onMarkQuestionsUsed={handleMarkQuestionsUsed}
        onResetQuestionUsage={handleResetUsedIds}
        onHome={handleReturnHome}
        onConfetti={fireConfetti}
        onConsumeExtraLife={handleConsumeExtraLife}
        onDailyComplete={(dScore, dCorrect, dateKey, avgTimeSeconds) => {
          const speedRatio = 1 - Math.min(30, avgTimeSeconds) / 30;
          const speedScore = Math.round(Math.min(100, speedRatio * 75 + (dCorrect / 5) * 25));
          const acc = Math.round((dCorrect / 5) * 100);
          updateSuite((prev) => {
            const dates = prev.dailyCompletedDates.includes(dateKey)
              ? prev.dailyCompletedDates
              : [...prev.dailyCompletedDates, dateKey];
            return {
              ...prev,
              dailyCompletedDates: dates,
              dailyStreak: computeDailyStreak(dates, getTodayDateKey()),
              totalSolved: prev.totalSolved + dCorrect,
              totalXP: prev.totalXP + 80 + Math.round(dScore / 10),
              coins: prev.coins + 40 + dCorrect * 10,
              fastestSpeedScore: Math.max(prev.fastestSpeedScore, speedScore),
              bestAccuracyLogic: Math.max(prev.bestAccuracyLogic, acc),
              domainScores: blendDomainScores(prev.domainScores, {
                logic: acc,
                speed: speedScore,
                knowledge: acc,
              }),
            };
          });
        }}
        onSurvivalComplete={(sScore, sSolved, attempts) => {
          const acc = Math.round((sSolved / Math.max(1, attempts)) * 100);
          updateSuite((prev) => ({
            ...prev,
            survivalBestScore: Math.max(prev.survivalBestScore, sScore),
            totalSolved: prev.totalSolved + sSolved,
            totalXP: prev.totalXP + Math.round(sScore / 8),
            coins: prev.coins + sSolved * 8,
            domainScores: blendDomainScores(prev.domainScores, { logic: acc }),
          }));
        }}
        onBlitzComplete={(bSolved, bScore, attempts) => {
          const speedScore = Math.min(100, Math.round((bSolved / 8) * 100));
          const acc = Math.round((bSolved / Math.max(1, attempts)) * 100);
          updateSuite((prev) => ({
            ...prev,
            blitzBestSolved: Math.max(prev.blitzBestSolved, bSolved),
            totalSolved: prev.totalSolved + bSolved,
            totalXP: prev.totalXP + Math.round(bScore / 8),
            coins: prev.coins + bSolved * 6,
            fastestSpeedScore: Math.max(prev.fastestSpeedScore, speedScore),
            domainScores: blendDomainScores(prev.domainScores, { speed: speedScore, logic: acc }),
          }));
        }}
        onTenComplete={(tSolved, tScore, avgTimeSeconds) => {
          const acc = Math.round((tSolved / 10) * 100);
          const speedScore = Math.min(100, Math.round((1 - Math.min(25, avgTimeSeconds) / 25) * 80 + 20));
          updateSuite((prev) => ({
            ...prev,
            totalSolved: prev.totalSolved + tSolved,
            totalXP: prev.totalXP + Math.round(tScore / 6) + (tSolved >= 8 ? 60 : 0),
            coins: prev.coins + tSolved * 8 + (tSolved >= 8 ? 40 : 0),
            domainScores: blendDomainScores(prev.domainScores, {
              logic: acc,
              knowledge: acc,
              speed: speedScore,
            }),
          }));
        }}
      />
    );
  } else if (section === 'iq' && deck.length === 0) {
    viewContent = (
      <main className="min-h-screen w-full flex items-center justify-center px-4 pb-20">
        <section className="glass-panel max-w-lg w-full rounded-2xl p-6 text-center space-y-4 animate-panel-enter">
          <h1 className="font-display text-2xl font-bold text-white">أكملت جميع الأسئلة المتاحة اليوم!</h1>
          <p className="text-sm text-[#CBD5E1]">
            يتجدد سجل الأسئلة خلال <span className="font-bold text-[#FDE68A] tabular-nums">{formatResetCountdown(usageRemainingMs)}</span>.
          </p>
          <button
            type="button"
            onClick={() => {
              handleResetUsedIds();
              startGame(selectedMode, { silent: true, ignoreUsed: true });
            }}
            className="min-h-[46px] px-5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <span>إعادة تعيين السجل</span>
          </button>
        </section>
      </main>
    );
  } else if (phase === 'gameover' && runSummary && iqProfileReport) {
    viewContent = (
      <ResultsScreen
        summary={runSummary}
        profileReport={iqProfileReport}
        questions={deck}
        stats={stats}
        dailyStreak={suiteStats.dailyStreak}
        unlockedBadges={suiteStats.unlockedAchievements}
        onRestart={() => startGame()}
        onHome={handleReturnHome}
      />
    );
  } else {
    // ======================== ACTIVE IQ TEST VIEW ========================
    const isCorrectAnswer =
      selectedOption !== null && currentQuestion && selectedOption === currentQuestion.correctIndex;
    const isVisualGridOptions =
      currentQuestion?.category === 'patterns' ||
      (currentQuestion?.category === 'spatial' &&
        (currentQuestion.spatial.kind === 'rotate' || currentQuestion.spatial.kind === 'mirror'));

    viewContent = (
      <div className="min-h-screen w-full flex flex-col pb-12">
        <GameHud
          currentIndex={currentIndex}
          totalQuestions={deck.length}
          score={score}
          streak={streak}
          timeRemaining={timeRemaining}
          timeLimit={timeLimit}
          muted={muted}
          onToggleMute={() => setMuted((prev) => !prev)}
          onPause={handleTogglePause}
          onRestart={() => startGame()}
          onHome={handleReturnHome}
        />

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col justify-start space-y-4">
          {coachEnabled && phase !== 'paused' && (
            <CoachBanner message={coachNotice.text} mood={coachNotice.mood} compact />
          )}

          {currentQuestion && phase !== 'paused' && (
            <article
              key={currentQuestion.id}
              className={`w-full glass-panel rounded-2xl p-5 sm:p-8 animate-panel-enter ${
                shaking ? 'animate-shake border-[#EF4444]/60' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#CBD5E1]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#A78BFA]">
                    {CATEGORY_LABELS[currentQuestion.category]}
                  </span>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span>مستوى {DIFFICULTY_LABELS[currentQuestion.difficulty]}</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <SpeakButton
                    text={currentQuestion.prompt}
                    voiceSettings={voiceSettings}
                    label="اسمع السؤال"
                  />
                  <button
                    type="button"
                    onClick={handleUseHint}
                    disabled={isAnswered || hintShown || hintsLeft <= 0}
                    aria-label={`استخدام تلميح، المتبقي ${hintsLeft}`}
                    className="min-h-[38px] px-3 py-1 rounded-xl border border-white/12 bg-white/6 text-xs font-semibold text-[#E2E8F0] hover:bg-white/12 hover:border-[#FBBF24]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-[#FBBF24]" />
                    <span>تلميح ({hintsLeft})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleUseEliminate}
                    disabled={isAnswered || eliminatedIndices.length > 0 || eliminationsLeft <= 0}
                    aria-label={`حذف إجابتين، المتبقي ${eliminationsLeft}`}
                    className="min-h-[38px] px-3 py-1 rounded-xl border border-white/12 bg-white/6 text-xs font-semibold text-[#E2E8F0] hover:bg-white/12 hover:border-[#60A5FA]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Scissors className="w-3.5 h-3.5 text-[#60A5FA]" />
                    <span>حذف إجابتين ({eliminationsLeft})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleUseExtraTime}
                    disabled={isAnswered || extraTimesLeft <= 0}
                    aria-label={`إضافة 15 ثانية، المتبقي ${extraTimesLeft}`}
                    className="min-h-[38px] px-3 py-1 rounded-xl border border-white/12 bg-white/6 text-xs font-semibold text-[#E2E8F0] hover:bg-white/12 hover:border-[#A78BFA]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#A78BFA]" />
                    <span className="tabular-nums">+15 ث ({extraTimesLeft})</span>
                  </button>
                </div>
              </div>

              <h2
                className="mt-4 font-display text-xl sm:text-2xl font-bold text-white leading-snug"
                style={{ textWrap: 'balance' }}
              >
                {currentQuestion.prompt}
              </h2>

              {hintShown && (
                <div className="mt-4 rounded-xl bg-[#D97706]/15 border border-[#F59E0B]/40 px-4 py-3 text-sm text-[#FDE68A] flex items-start gap-2.5 animate-panel-enter">
                  <Lightbulb className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-white">تلميح: </strong>
                    {currentQuestion.hint}
                  </span>
                </div>
              )}

              <div className="mt-6">
                {currentQuestion.category === 'patterns' && (
                  <div className="flex flex-col items-center">
                    <div
                      dir="ltr"
                      className="grid grid-cols-3 gap-2 sm:gap-3 p-3 sm:p-4 rounded-xl bg-white/5 border border-white/12 w-full max-w-[360px]"
                      aria-label="مصفوفة الأنماط البصرية 3 في 3"
                    >
                      {currentQuestion.matrix.map((cell, idx) =>
                        cell ? (
                          <div
                            key={idx}
                            className="aspect-square rounded-lg bg-white/95 border border-white/25 p-1.5 sm:p-2 flex items-center justify-center shadow-sm"
                          >
                            <MatrixCellSVG spec={cell} />
                          </div>
                        ) : (
                          <div
                            key={idx}
                            className="aspect-square rounded-lg bg-[#7C3AED]/20 border-2 border-dashed border-[#A78BFA] flex items-center justify-center"
                            aria-label="الخانة المفقودة"
                          >
                            <span className="font-display text-3xl font-bold text-[#C4B5FD]">؟</span>
                          </div>
                        ),
                      )}
                    </div>
                    {currentQuestion.matrixCaption && (
                      <p className="mt-2.5 text-xs text-[#CBD5E1] text-center">
                        {currentQuestion.matrixCaption}
                      </p>
                    )}
                  </div>
                )}

                {currentQuestion.category === 'numbers' && (
                  <div
                    dir="ltr"
                    className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 py-5 px-3 glass-subtle rounded-xl"
                    aria-label="التسلسل العددي"
                  >
                    {currentQuestion.sequence.map((item, idx) => {
                      const isMissing = typeof item === 'string';
                      return (
                        <div
                          key={idx}
                          className={`min-w-[54px] sm:min-w-[66px] h-[54px] sm:h-[66px] px-3 rounded-xl flex items-center justify-center font-display text-2xl sm:text-3xl font-bold tabular-nums ${
                            isMissing
                              ? 'bg-[#7C3AED]/25 border-2 border-dashed border-[#A78BFA] text-[#C4B5FD]'
                              : 'bg-white/10 border border-white/15 text-white'
                          }`}
                        >
                          {item}
                        </div>
                      );
                    })}
                  </div>
                )}

                {currentQuestion.category === 'logic' && currentQuestion.clueLines && (
                  <ul className="glass-subtle rounded-xl divide-y divide-white/10 px-5 py-1">
                    {currentQuestion.clueLines.map((line, idx) => (
                      <li
                        key={idx}
                        className="py-3 text-sm sm:text-base text-[#F1F5F9] leading-relaxed flex items-start gap-3"
                      >
                        <span className="text-xs font-bold text-[#A78BFA] tabular-nums mt-1 shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {currentQuestion.category === 'spatial' && (
                  <div className="glass-subtle rounded-xl py-5 px-4">
                    <SpatialPromptVisual spatial={currentQuestion.spatial} />
                  </div>
                )}
              </div>

              <div
                className={`mt-7 grid gap-3 ${
                  isVisualGridOptions ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'
                }`}
                role="group"
                aria-label="خيارات الإجابة"
              >
                {currentQuestion.options.map((label, idx) => {
                  const isEliminated = eliminatedIndices.includes(idx);
                  const isSelected = selectedOption === idx;
                  const isRight = idx === currentQuestion.correctIndex;

                  let stateClasses =
                    'bg-white/6 border-white/12 text-[#F1F5F9] hover:border-[#8B5CF6] hover:bg-white/12';
                  if (isAnswered) {
                    if (isRight) {
                      stateClasses = 'bg-[#059669]/20 border-[#10B981] text-[#6EE7B7]';
                    } else if (isSelected && !isRight) {
                      stateClasses = 'bg-[#DC2626]/20 border-[#EF4444] text-[#FCA5A5]';
                    } else {
                      stateClasses = 'bg-white/4 border-white/8 text-[#64748B]';
                    }
                  } else if (isEliminated) {
                    stateClasses = 'bg-white/4 border-white/8 text-[#64748B] opacity-40 line-through';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      data-option={idx}
                      disabled={isAnswered || isEliminated}
                      onClick={() => commitAnswer(idx)}
                      aria-label={`${OPTION_LETTERS[idx]}: ${label}`}
                      className={`relative rounded-xl border-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] disabled:cursor-default cursor-pointer ${stateClasses} ${
                        isVisualGridOptions
                          ? 'p-3 sm:p-4 flex flex-col items-center justify-center gap-2 min-h-[130px]'
                          : 'px-4 py-3.5 min-h-[60px] flex items-center justify-between gap-3 text-right'
                      }`}
                    >
                      {isVisualGridOptions ? (
                        <>
                          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg bg-white/95 p-1 shadow-sm">
                            {currentQuestion.category === 'patterns' && (
                              <MatrixCellSVG spec={currentQuestion.optionCells[idx]} />
                            )}
                            {currentQuestion.category === 'spatial' &&
                              (currentQuestion.spatial.kind === 'rotate' ||
                                currentQuestion.spatial.kind === 'mirror') && (
                                <SpatialGridSVG
                                  cells={currentQuestion.spatial.options[idx].cells}
                                  accentCell={currentQuestion.spatial.options[idx].accentCell}
                                />
                              )}
                          </div>
                          <div className="flex items-center gap-1.5 text-sm font-semibold">
                            <span>{OPTION_LETTERS[idx]}</span>
                            {isAnswered && isRight && <Check className="w-4 h-4 text-[#34D399]" />}
                            {isAnswered && isSelected && !isRight && (
                              <X className="w-4 h-4 text-[#F87171]" />
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-white/10 text-[#E2E8F0] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                              {OPTION_LETTERS[idx]}
                            </span>
                            <span className="text-sm sm:text-base font-semibold leading-snug">
                              {label}
                            </span>
                          </div>
                          <div className="shrink-0 flex items-center gap-1 text-xs font-semibold">
                            {isAnswered && isRight && (
                              <span className="inline-flex items-center gap-1 text-[#34D399]">
                                <Check className="w-4 h-4" />
                                <span className="hidden sm:inline">صحيح</span>
                              </span>
                            )}
                            {isAnswered && isSelected && !isRight && (
                              <span className="inline-flex items-center gap-1 text-[#F87171]">
                                <X className="w-4 h-4" />
                                <span className="hidden sm:inline">خطأ</span>
                              </span>
                            )}
                            {!isAnswered && (
                              <span className="text-[#94A3B8] tabular-nums">{idx + 1}</span>
                            )}
                          </div>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`mt-6 rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-panel-enter ${
                    isCorrectAnswer
                      ? 'bg-[#059669]/15 border-[#10B981]/40'
                      : 'bg-[#DC2626]/15 border-[#EF4444]/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`flex items-center gap-2 text-sm sm:text-base font-bold ${
                        isCorrectAnswer ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {isCorrectAnswer ? (
                        <>
                          <Check className="w-5 h-5 shrink-0" />
                          <span className="tabular-nums">إجابة صحيحة! +{lastPointsEarned} نقطة</span>
                        </>
                      ) : timedOut ? (
                        <>
                          <Clock className="w-5 h-5 shrink-0" />
                          <span>انتهى الوقت المخصص للسؤال</span>
                        </>
                      ) : (
                        <>
                          <X className="w-5 h-5 shrink-0" />
                          <span>إجابة غير صحيحة</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-[#E2E8F0] leading-relaxed">
                      <strong className="font-semibold text-white">التفسير: </strong>
                      {currentQuestion.explanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-next="true"
                    onClick={handleNextQuestion}
                    className="min-h-[48px] px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white text-sm font-semibold transition-opacity inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {currentIndex + 1 >= deck.length ? 'عرض التقرير' : 'السؤال التالي'}
                    </span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </article>
          )}
        </main>

        {phase === 'paused' && (
          <PauseModal
            onResume={() => setPhase('playing')}
            onRestart={() => startGame()}
            onHome={handleReturnHome}
          />
        )}
      </div>
    );
  }

  return (
    <>
      {viewContent}
      {persistenceNotice && (
        <div
          role="alert"
          className="fixed top-3 inset-x-3 z-[70] mx-auto max-w-xl rounded-xl border border-[#F59E0B]/50 bg-[#1F2937]/95 px-4 py-3 text-sm text-[#FDE68A] shadow-xl backdrop-blur"
        >
          {persistenceNotice}
        </div>
      )}
      {showBottomNav && <BottomNav active={activeNavTab} onSelect={handleNavSelect} />}
      {showShop && (
        <ShopModal
          coins={suiteStats.coins}
          inventory={suiteStats.inventory}
          onPurchase={(nextCoins, nextInventory) => {
            updateSuite((prev) => ({
              ...prev,
              coins: nextCoins,
              inventory: nextInventory,
            }));
          }}
          onClose={() => setShowShop(false)}
        />
      )}
      <ConfettiCanvas triggerKey={confettiKey} />
    </>
  );
}
