import type { Difficulty, Question, QuestionCategory } from './types';

type QuestionRow = readonly [question: string, answer: string, difficulty: Difficulty, hint: string];

export function createQuestionSet(
  category: QuestionCategory,
  prefix: string,
  rows: readonly QuestionRow[],
  startAt = 1,
): Question[] {
  const answers = rows.map((row) => row[1]);
  return rows.map(([question, answer, difficulty, hint], index) => {
    const optionStart = index % answers.length;
    const distractors = [0, 7, 14, 21]
      .map((offset) => answers[(optionStart + offset) % answers.length])
      .filter((option, optionIndex, all) => option !== answer && all.indexOf(option) === optionIndex)
      .slice(0, 3);
    for (const candidate of answers) {
      if (distractors.length === 3) break;
      if (candidate !== answer && !distractors.includes(candidate)) distractors.push(candidate);
    }
    const options = [...distractors];
    const correctIndex = index % 4;
    options.splice(correctIndex, 0, answer);
    return {
      id: `${prefix}_${String(index + startAt).padStart(3, '0')}`,
      category,
      difficulty,
      question,
      options,
      answer,
      hint,
    };
  });
}
