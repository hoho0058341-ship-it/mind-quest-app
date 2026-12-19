import test from 'node:test';
import assert from 'node:assert/strict';
import { scorePersonalityTest } from './scoring';
import { PERSONALITY_TESTS } from './tests';

test('four personality assessments have the requested lengths and unique questions', () => {
  assert.deepEqual(
    PERSONALITY_TESTS.map((item) => [item.id, item.questions.length]),
    [
      ['mbti', 20],
      ['love-languages', 15],
      ['thinking-style', 15],
      ['calmness', 12],
    ],
  );
  for (const assessment of PERSONALITY_TESTS) {
    assert.equal(new Set(assessment.questions.map((question) => question.id)).size, assessment.questions.length);
    assert.equal(new Set(assessment.questions.map((question) => question.prompt)).size, assessment.questions.length);
    assert.ok(assessment.questions.every((question) => question.options.length >= 2));
  }
});

test('personality scoring returns a complete result for every test', () => {
  const mbti = scorePersonalityTest('mbti', Array.from({ length: 20 }, () => 'left'));
  assert.equal(mbti.result, 'ESTJ');
  const love = scorePersonalityTest('love-languages', Array.from({ length: 15 }, (_, index) => ['words', 'time', 'gifts', 'acts', 'touch'][index % 5]));
  assert.ok(love.result.length > 0);
  assert.ok(love.secondary);
  const thinking = scorePersonalityTest('thinking-style', Array.from({ length: 15 }, () => 'creative'));
  assert.equal(thinking.result, 'إبداعي');
  const calmness = scorePersonalityTest('calmness', Array.from({ length: 12 }, () => '5'));
  assert.equal(calmness.score, 100);
});

test('personality scoring rejects incomplete answer sets', () => {
  assert.throws(() => scorePersonalityTest('mbti', []), /requires 20 answers/);
});
