import libraryJson from '../data/questions.json';
import { shuffleArray } from './engine';
import type { Difficulty } from './types';

export type LibraryCategory =
  | 'logic'
  | 'math'
  | 'history'
  | 'geography'
  | 'science'
  | 'general'
  | 'whoami'
  | 'practical'
  | 'speed';

export type LibraryQuestionType = 'mcq' | 'true_false' | 'fill_blank' | 'whoami';

export type WhoAmISubCategory =
  | 'historical'
  | 'professions'
  | 'animals'
  | 'places'
  | 'objects';

export const WHOAMI_SUBCATEGORIES: {
  id: WhoAmISubCategory;
  label: string;
  count: number;
}[] = [
  { id: 'historical', label: 'شخصيات تاريخية وإسلامية', count: 15 },
  { id: 'professions', label: 'مهن', count: 10 },
  { id: 'animals', label: 'حيوانات', count: 10 },
  { id: 'places', label: 'أماكن', count: 8 },
  { id: 'objects', label: 'أشياء', count: 7 },
];

export const WHOAMI_SUBCATEGORY_LABELS: Record<WhoAmISubCategory, string> = {
  historical: 'شخصيات تاريخية وإسلامية',
  professions: 'مهن',
  animals: 'حيوانات',
  places: 'أماكن',
  objects: 'أشياء',
};

export interface LibraryQuestion {
  id: string;
  category: LibraryCategory;
  subCategory?: WhoAmISubCategory;
  difficulty: Difficulty;
  type: LibraryQuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  answerText?: string;
  clues?: string[];
  hint: string;
  explanation: string;
  isHistorical?: boolean;
  isCustom?: boolean;
}

export const LIBRARY_CATEGORIES: { id: LibraryCategory; label: string }[] = [
  { id: 'history', label: 'تاريخ' },
  { id: 'logic', label: 'منطق' },
  { id: 'math', label: 'رياضيات' },
  { id: 'geography', label: 'جغرافيا' },
  { id: 'science', label: 'علوم' },
  { id: 'general', label: 'ثقافة عامة' },
  { id: 'whoami', label: 'من أنا' },
  { id: 'practical', label: 'ألغاز عملية' },
  { id: 'speed', label: 'سرعة بديهة' },
];

export const LIBRARY_CATEGORY_LABELS: Record<LibraryCategory, string> = {
  logic: 'منطق',
  math: 'رياضيات',
  history: 'تاريخ',
  geography: 'جغرافيا',
  science: 'علوم',
  general: 'ثقافة عامة',
  whoami: 'من أنا',
  practical: 'ألغاز عملية',
  speed: 'سرعة بديهة',
};

export const LIBRARY_TYPE_LABELS: Record<LibraryQuestionType, string> = {
  mcq: 'اختيار من متعدد',
  true_false: 'صح أو خطأ',
  fill_blank: 'أكمل الفراغ',
  whoami: 'من أنا؟',
};

/**
 * Two-stage random picker for "من أنا؟":
 * 1) Shuffles the subcategories randomly first.
 * 2) Round-robins through the shuffled subcategories, picking one random question
 *    from each subcategory (preferring the requested difficulty when available),
 *    guaranteeing diverse experiences every round.
 */
export function pickWhoAmIDiverseQuestions(
  items: readonly LibraryQuestion[],
  options: {
    count?: number;
    difficulty?: Difficulty;
    subCategory?: WhoAmISubCategory | 'all';
    excludeIds?: readonly string[];
    rng?: () => number;
  } = {},
): LibraryQuestion[] {
  const {
    count = 5,
    difficulty,
    subCategory = 'all',
    excludeIds = [],
    rng = Math.random,
  } = options;

  const excludeSet = new Set(excludeIds);
  const whoItems = items.filter(
    (q) => q.category === 'whoami' && (q.clues?.length ?? 0) >= 3,
  );
  const freshItems = whoItems.filter((q) => !excludeSet.has(q.id));
  const pool = freshItems.length >= Math.min(count, whoItems.length) ? freshItems : whoItems;

  if (subCategory !== 'all') {
    const subPool = pool.filter((q) => q.subCategory === subCategory);
    const preferred = difficulty
      ? shuffleArray(subPool.filter((q) => q.difficulty === difficulty), rng)
      : shuffleArray(subPool, rng);
    const fallback = difficulty
      ? shuffleArray(subPool.filter((q) => q.difficulty !== difficulty), rng)
      : [];
    return [...preferred, ...fallback].slice(0, count);
  }

  // Group available items by subcategory
  const buckets = new Map<WhoAmISubCategory, LibraryQuestion[]>();
  for (const q of pool) {
    const key: WhoAmISubCategory = q.subCategory ?? 'objects';
    const existing = buckets.get(key) ?? [];
    existing.push(q);
    buckets.set(key, existing);
  }

  // Shuffle within each bucket (putting matching difficulty first if supplied)
  for (const [key, list] of buckets.entries()) {
    if (difficulty) {
      const match = shuffleArray(list.filter((q) => q.difficulty === difficulty), rng);
      const rest = shuffleArray(list.filter((q) => q.difficulty !== difficulty), rng);
      buckets.set(key, [...match, ...rest]);
    } else {
      buckets.set(key, shuffleArray(list, rng));
    }
  }

  // Step 1: Randomly shuffle the subcategory order first
  const activeSubCategories = shuffleArray(Array.from(buckets.keys()), rng);
  if (activeSubCategories.length === 0) return [];

  // Step 2: Pick one question from each shuffled subcategory round-robin
  const chosen: LibraryQuestion[] = [];
  let cursor = 0;
  while (chosen.length < count) {
    let pickedAnyInPass = false;
    for (let i = 0; i < activeSubCategories.length && chosen.length < count; i += 1) {
      const cat = activeSubCategories[(cursor + i) % activeSubCategories.length];
      const bucket = buckets.get(cat);
      if (bucket && bucket.length > 0) {
        const nextItem = bucket.shift();
        if (nextItem) {
          chosen.push(nextItem);
          pickedAnyInPass = true;
        }
      }
    }
    if (!pickedAnyInPass) break;
    cursor = (cursor + 1) % activeSubCategories.length;
  }

  return chosen;
}

export const CUSTOM_QUESTIONS_STORAGE_KEY = 'mizan_al_aql_custom_questions_v1';
export const USED_QUESTIONS_STORAGE_KEY = 'mizan_al_aql_used_questions_v1';

/** Base bundled library imported from external /src/data/questions.json (scalable to 10,000+). */
export const BUNDLED_LIBRARY: LibraryQuestion[] = (
  libraryJson.questions as LibraryQuestion[]
).map((q) => ({ ...q }));

export function getAllLibraryQuestions(customQuestions: readonly LibraryQuestion[] = []): LibraryQuestion[] {
  return [...customQuestions, ...BUNDLED_LIBRARY];
}

export interface LibraryFilter {
  category?: LibraryCategory | 'all';
  difficulty?: Difficulty | 'all';
  type?: LibraryQuestionType | 'all';
  search?: string;
}

export function filterLibraryQuestions(
  questions: readonly LibraryQuestion[],
  filter: LibraryFilter,
): LibraryQuestion[] {
  const query = (filter.search ?? '').trim().toLowerCase();
  return questions.filter((q) => {
    if (filter.category && filter.category !== 'all' && q.category !== filter.category) return false;
    if (filter.difficulty && filter.difficulty !== 'all' && q.difficulty !== filter.difficulty) return false;
    if (filter.type && filter.type !== 'all' && q.type !== filter.type) return false;
    if (query) {
      const hay = [
        q.prompt,
        q.answerText ?? '',
        q.explanation,
        ...(q.clues ?? []),
        ...q.options,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

/** Batch Loader designed to paginate 10,000+ records without rendering them all at once. */
export function loadQuestionBatch(
  questions: readonly LibraryQuestion[],
  offset: number,
  batchSize = 20,
): {
  items: LibraryQuestion[];
  nextOffset: number;
  hasMore: boolean;
  total: number;
} {
  const safeOffset = Math.max(0, offset);
  const items = questions.slice(safeOffset, safeOffset + batchSize);
  const nextOffset = safeOffset + items.length;
  return {
    items,
    nextOffset,
    hasMore: nextOffset < questions.length,
    total: questions.length,
  };
}

/** Draws a non-repeating quiz deck respecting already-used IDs. */
export function drawNonRepeatingDeck(
  pool: readonly LibraryQuestion[],
  usedIds: readonly string[],
  count: number,
  rng: () => number = Math.random,
): {
  deck: LibraryQuestion[];
  exhausted: boolean;
  remainingBeforeDraw: number;
} {
  const usedSet = new Set(usedIds);
  const unused = pool.filter((q) => !usedSet.has(q.id));
  if (unused.length === 0) {
    return {
      deck: [],
      exhausted: true,
      remainingBeforeDraw: 0,
    };
  }
  const deck = shuffleArray(unused, rng).slice(0, count);
  return {
    deck,
    exhausted: false,
    remainingBeforeDraw: unused.length,
  };
}

export function getCategoryCounts(
  questions: readonly LibraryQuestion[],
): Record<LibraryCategory, number> {
  const counts: Record<LibraryCategory, number> = {
    logic: 0,
    math: 0,
    history: 0,
    geography: 0,
    science: 0,
    general: 0,
    whoami: 0,
    practical: 0,
    speed: 0,
  };
  for (const q of questions) {
    if (q.category in counts) counts[q.category] += 1;
  }
  return counts;
}

// ======================== PERSISTENCE ========================

export function loadCustomQuestions(): LibraryQuestion[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_QUESTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (q): q is LibraryQuestion =>
        Boolean(q && typeof q.id === 'string' && typeof q.prompt === 'string' && Array.isArray(q.options)),
    );
  } catch {
    return [];
  }
}

export function saveCustomQuestions(questions: readonly LibraryQuestion[]): void {
  try {
    window.localStorage.setItem(CUSTOM_QUESTIONS_STORAGE_KEY, JSON.stringify(questions));
  } catch {
    // Ignore quota errors
  }
}

export function loadUsedQuestionIds(): string[] {
  try {
    const raw = window.localStorage.getItem(USED_QUESTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveUsedQuestionIds(ids: readonly string[]): void {
  try {
    window.localStorage.setItem(USED_QUESTIONS_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore quota errors
  }
}

export function createCustomQuestion(input: {
  category: LibraryCategory;
  difficulty: Difficulty;
  type: LibraryQuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  hint?: string;
  explanation?: string;
}): LibraryQuestion {
  const id = `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const cleanOptions =
    input.type === 'true_false'
      ? ['صح', 'خطأ']
      : input.options.map((o) => o.trim()).filter(Boolean);
  const safeCorrect = Math.min(Math.max(0, input.correctIndex), Math.max(0, cleanOptions.length - 1));
  return {
    id,
    category: input.category,
    difficulty: input.difficulty,
    type: input.type,
    prompt: input.prompt.trim(),
    options: cleanOptions,
    correctIndex: safeCorrect,
    answerText: cleanOptions[safeCorrect],
    hint: (input.hint ?? '').trim() || 'فكر بهدوء واستبعد الخيارات البعيدة.',
    explanation: (input.explanation ?? '').trim() || `الإجابة الصحيحة هي: ${cleanOptions[safeCorrect]}.`,
    isCustom: true,
    isHistorical: input.category === 'history',
  };
}
