import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreFirasa } from './scoring';
import { FIRASA_QUESTIONS } from './situations';

test('firasa has thirty distinct explained questions distributed across four dimensions', () => {
  assert.equal(FIRASA_QUESTIONS.length, 30);
  assert.equal(new Set(FIRASA_QUESTIONS.map((question) => question.id)).size, 30);
  assert.equal(new Set(FIRASA_QUESTIONS.map((question) => question.prompt)).size, 30);
  assert.ok(FIRASA_QUESTIONS.every((question) => question.explanation.length > 10 && question.options.length === 4));
  assert.deepEqual(new Set(FIRASA_QUESTIONS.map((question) => question.correctIndex)), new Set([0, 1, 2, 3]));
  assert.deepEqual(
    Object.values(FIRASA_QUESTIONS.reduce<Record<string, number>>((counts, question) => {
      counts[question.dimension] = (counts[question.dimension] ?? 0) + 1;
      return counts;
    }, {})),
    [10, 8, 7, 5],
  );
});

test('firasa scoring includes four dimension scores, an overall score and attainable badges', () => {
  const result = scoreFirasa(FIRASA_QUESTIONS.map((question) => question.correctIndex));
  assert.equal(result.score, 100);
  assert.deepEqual(result.dimensions, {
    situations: 100,
    intuition: 100,
    observation: 100,
    expressions: 100,
  });
  assert.deepEqual(result.badges, ['عين ثاقبة', 'حدس ذهبي', 'فراسة متقدمة']);
  const lowResult = scoreFirasa(FIRASA_QUESTIONS.map((question) => (question.correctIndex + 1) % 4));
  assert.equal(lowResult.score, 0);
  assert.equal(lowResult.classification, 'تحتاج صقلاً');
});

test('firasa scoring rejects incomplete answer sets', () => {
  assert.throws(() => scoreFirasa([]), /requires 30 answers/);
  assert.throws(() => scoreFirasa(FIRASA_QUESTIONS.map(() => 8)), /option indexes/);
});
