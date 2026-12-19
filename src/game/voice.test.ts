import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_VOICE_SETTINGS, getVoiceStatus, speakArabic, stopSpeaking } from './voice.ts';

test('browser voice test uses speech synthesis with the Saudi Arabic language tag', () => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const previousUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance');
  const spoken: unknown[] = [];

  class MockUtterance {
    lang = '';
    rate = 1;
    pitch = 1;
    voice: SpeechSynthesisVoice | null = null;
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(readonly text: string) {}
  }

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      speechSynthesis: {
        cancel: () => undefined,
        getVoices: () => [],
        speak: (utterance: unknown) => spoken.push(utterance),
      },
    },
  });
  Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
    configurable: true,
    value: MockUtterance,
  });

  try {
    assert.equal(
      speakArabic('اختبار الصوت', { ...DEFAULT_VOICE_SETTINGS, engine: 'browser' }, { force: true }),
      true,
    );
    assert.equal(spoken.length, 1);
    assert.equal((spoken[0] as MockUtterance).lang, 'ar-SA');
  } finally {
    stopSpeaking();
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else Reflect.deleteProperty(globalThis, 'window');
    if (previousUtterance) {
      Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', previousUtterance);
    } else {
      Reflect.deleteProperty(globalThis, 'SpeechSynthesisUtterance');
    }
  }

  assert.notEqual(getVoiceStatus().state, 'error');
});
