import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearPersonalityResults,
  loadFirasaResults,
  loadPersonalityResults,
  saveFirasaResult,
  savePersonalityResult,
} from './personalityStorage';
import type { FirasaResult, PersonalityResult } from '../personality/types';

test('personality and firasa results persist independently and can be cleared', () => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const stored = new Map<string, string>();
  const localStorage: Storage = {
    get length() {
      return stored.size;
    },
    clear: () => stored.clear(),
    getItem: (key: string) => stored.get(key) ?? null,
    key: (index: number) => [...stored.keys()][index] ?? null,
    setItem: (key: string, value: string) => {
      stored.set(key, value);
    },
    removeItem: (key: string) => {
      stored.delete(key);
    },
  };
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage },
  });

  try {
    const personality: PersonalityResult = {
      id: 'mbti-result-1',
      testId: 'mbti',
      title: 'نمط الشخصية المبسط',
      completedAt: new Date().toISOString(),
      score: 100,
      result: 'INTJ',
      description: 'تأمل.',
      strengths: ['التخطيط'],
      advice: 'استكشف.',
    };
    const firasa: FirasaResult = {
      id: 'firasa-result-1',
      completedAt: new Date().toISOString(),
      score: 75,
      dimensions: { situations: 70, intuition: 75, observation: 80, expressions: 75 },
      classification: 'متطورة',
      advice: 'تحقق.',
      badges: ['عين ثاقبة'],
    };

    assert.equal(savePersonalityResult(personality)[0].id, personality.id);
    assert.equal(saveFirasaResult(firasa)[0].id, firasa.id);
    assert.equal(loadPersonalityResults()[0].result, 'INTJ');
    assert.equal(loadFirasaResults()[0].score, 75);
    clearPersonalityResults();
    assert.deepEqual(loadPersonalityResults(), []);
    assert.deepEqual(loadFirasaResults(), []);
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
