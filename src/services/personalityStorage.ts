import type { FirasaResult, PersonalityResult } from '../personality/types';

const PERSONALITY_RESULTS_KEY = 'mizan_al_aql_personality_results_v1';
const FIRASA_RESULTS_KEY = 'mizan_al_aql_firasa_results_v1';

function loadResults<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? (value as T[]) : [];
  } catch {
    return [];
  }
}

function saveResult<T extends { id: string }>(key: string, result: T): T[] {
  const results = [result, ...loadResults<T>(key)].slice(0, 100);
  window.localStorage.setItem(key, JSON.stringify(results));
  return results;
}

export function loadPersonalityResults(): PersonalityResult[] {
  return loadResults<PersonalityResult>(PERSONALITY_RESULTS_KEY);
}

export function savePersonalityResult(result: PersonalityResult): PersonalityResult[] {
  return saveResult(PERSONALITY_RESULTS_KEY, result);
}

export function loadFirasaResults(): FirasaResult[] {
  return loadResults<FirasaResult>(FIRASA_RESULTS_KEY);
}

export function saveFirasaResult(result: FirasaResult): FirasaResult[] {
  return saveResult(FIRASA_RESULTS_KEY, result);
}

export function clearPersonalityResults(): void {
  window.localStorage.removeItem(PERSONALITY_RESULTS_KEY);
  window.localStorage.removeItem(FIRASA_RESULTS_KEY);
}
