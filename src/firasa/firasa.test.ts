import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreFirasa } from './scoring';
import { createFirasaQuiz, FIRASA_QUESTIONS } from './situations';

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

test('firasa has thirty distinct explained questions distributed across four dimensions', () => {
  assert.equal(FIRASA_QUESTIONS.length, 30);
  assert.equal(new Set(FIRASA_QUESTIONS.map((question) => question.id)).size, 30);
  assert.equal(new Set(FIRASA_QUESTIONS.map((question) => question.prompt)).size, 30);
  assert.ok(FIRASA_QUESTIONS.every((question) => question.explanation.length > 10 && question.options.length === 4));
  assert.equal(new Set(FIRASA_QUESTIONS.flatMap((question) => question.options.map((option) => option.text))).size, 120);
  assert.deepEqual(
    FIRASA_QUESTIONS.reduce<Record<string, number>>((counts, question) => {
      counts[question.dimension] = (counts[question.dimension] ?? 0) + 1;
      return counts;
    }, {}),
    { situations: 10, intuition: 8, observation: 7, expressions: 5 },
  );
});

test('firasa randomizes choices with a balanced spread of correct Arabic answer positions', () => {
  const quiz = createFirasaQuiz(seededRandom(17));
  const secondQuiz = createFirasaQuiz(seededRandom(38));
  const positionCounts = [0, 0, 0, 0];
  quiz.forEach((question) => {
    const correctIndex = question.options.findIndex((option) => option.id === question.correctOptionId);
    assert.ok(correctIndex >= 0);
    positionCounts[correctIndex] += 1;
  });
  assert.ok(positionCounts.every((count) => count === 7 || count === 8));
  assert.notDeepEqual(
    quiz.map((question) => question.options.findIndex((option) => option.id === question.correctOptionId)),
    secondQuiz.map((question) => question.options.findIndex((option) => option.id === question.correctOptionId)),
  );
});

test('firasa scoring includes four dimension scores, an overall score and attainable badges', () => {
  const quiz = createFirasaQuiz(seededRandom(42));
  const result = scoreFirasa(quiz, quiz.map((question) => question.correctOptionId));
  assert.equal(result.score, 100);
  assert.deepEqual(result.dimensions, {
    situations: 100,
    intuition: 100,
    observation: 100,
    expressions: 100,
  });
  assert.deepEqual(result.badges, ['عين ثاقبة', 'حدس ذهبي', 'فراسة متقدمة']);
  const lowResult = scoreFirasa(
    quiz,
    quiz.map((question) => question.options.find((option) => option.id !== question.correctOptionId)!.id),
  );
  assert.equal(lowResult.score, 0);
  assert.equal(lowResult.classification, 'تحتاج صقلاً');
});

test('firasa scoring rejects incomplete answer sets', () => {
  const quiz = createFirasaQuiz(seededRandom(3));
  assert.throws(() => scoreFirasa(quiz, []), /requires 30 answers/);
  assert.throws(() => scoreFirasa(quiz, FIRASA_QUESTIONS.map(() => 'unknown')), /option id/);
});
