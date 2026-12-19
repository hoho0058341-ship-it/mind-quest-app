import test from 'node:test';
import assert from 'node:assert/strict';
import { scorePersonalityTest } from './scoring';
import { PERSONALITY_TESTS } from './tests';

test('four personality assessments have the requested lengths and question-specific options', () => {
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
    const expectedOptions = {
      mbti: 2,
      'love-languages': 5,
      'thinking-style': 4,
      calmness: 5,
    }[assessment.id];
    const expectedValues = {
      mbti: ['left', 'right'],
      'love-languages': ['words', 'time', 'gifts', 'acts', 'touch'],
      'thinking-style': ['analytical', 'creative', 'practical', 'social'],
      calmness: ['1', '2', '3', '4', '5'],
    }[assessment.id];
    for (const question of assessment.questions) {
      assert.equal(question.options.length, expectedOptions, `${assessment.id}: ${question.prompt}`);
      assert.ok(question.options.every((option) => option.label.trim() && option.value.trim()), `${question.id} has an empty option`);
      assert.equal(new Set(question.options.map((option) => option.value)).size, expectedOptions, `${question.id} has duplicate option values`);
      assert.deepEqual(
        [...question.options.map((option) => option.value)].sort(),
        [...expectedValues].sort(),
        `${question.id} contains an option that does not belong to its assessment`,
      );
    }
  }
  for (const id of ['love-languages', 'thinking-style'] as const) {
    const assessment = PERSONALITY_TESTS.find((item) => item.id === id)!;
    assert.ok(
      new Set(
        assessment.questions.map((question) => question.options.map((option) => option.label).join('|')),
      ).size > 1,
      `${id} must use question-specific option sets`,
    );
  }
  const projectQuestion = PERSONALITY_TESTS.find((item) => item.id === 'thinking-style')?.questions[1];
  assert.deepEqual(
    projectQuestion?.options.map((option) => option.label),
    ['تحليل المعطيات ومراجعة التفاصيل', 'اقتراح أفكار واتجاهات جديدة', 'تنظيم التنفيذ وإنجاز المهام', 'تيسير التعاون وتبادل الآراء'],
  );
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
