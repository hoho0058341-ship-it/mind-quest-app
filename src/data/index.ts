import { generalQuestions } from './general';
import { geographyQuestions } from './geography';
import { historyQuestions } from './history';
import { logicQuestions } from './logic';
import { mathQuestions } from './math';
import { scienceQuestions } from './science';
import { whoAmIQuestions } from './whoAmI';
import type { Question, WhoAmIQuestion } from './types';

export type { Difficulty, Question, QuestionCategory, WhoAmIQuestion } from './types';

export const categorizedQuestions: Question[] = [
  ...logicQuestions,
  ...mathQuestions,
  ...historyQuestions,
  ...geographyQuestions,
  ...scienceQuestions,
  ...generalQuestions,
];
export const questions: (Question | WhoAmIQuestion)[] = [
  ...categorizedQuestions,
  ...whoAmIQuestions,
];

export const EXPECTED_QUESTION_COUNTS = {
  logic: 30,
  math: 25,
  history: 30,
  geography: 15,
  science: 20,
  general: 15,
  whoami: 15,
} as const;

function normalizeArabic(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[.,،؛:!?؟"'«»()\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getQuestionBankValidationErrors(
  bank: readonly (Question | WhoAmIQuestion)[] = questions,
): string[] {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenQuestions = new Set<string>();
  const seenAnswers = new Set<string>();

  for (const item of bank) {
    if (seenIds.has(item.id)) errors.push(`Duplicate id: ${item.id}`);
    seenIds.add(item.id);

    const prompt = item.category === 'whoami' ? item.clues[0] : item.question;
    const normalizedPrompt = normalizeArabic(prompt);
    if (!normalizedPrompt || seenQuestions.has(normalizedPrompt)) {
      errors.push(`Duplicate or empty question: ${item.id}`);
    }
    seenQuestions.add(normalizedPrompt);

    const answer = normalizeArabic(item.answer);
    if (!answer || seenAnswers.has(answer)) errors.push(`Duplicate or empty answer: ${item.id}`);
    seenAnswers.add(answer);

    if (item.category === 'whoami') {
      if (item.clues.length !== 3 || item.clues.some((clue) => !clue.trim())) {
        errors.push(`Invalid clues: ${item.id}`);
      }
    } else if (item.options) {
      if (item.options.length < 2 || new Set(item.options.map(normalizeArabic)).size !== item.options.length) {
        errors.push(`Invalid options: ${item.id}`);
      }
      if (!item.options.includes(item.answer)) errors.push(`Answer missing from options: ${item.id}`);
    }
  }

  for (const [category, expected] of Object.entries(EXPECTED_QUESTION_COUNTS)) {
    const actual = bank.filter((item) => item.category === category).length;
    if (actual !== expected) errors.push(`${category}: expected ${expected}, found ${actual}`);
  }
  return errors;
}

export function assertQuestionBankIntegrity(): void {
  const errors = getQuestionBankValidationErrors();
  if (errors.length > 0) throw new Error(`Invalid question bank:\n${errors.join('\n')}`);
}

assertQuestionBankIntegrity();

export const newLibraryQuestions = questions.map((item) => {
  const whoAmI = item.category === 'whoami';
  const options = whoAmI
    ? [
        item.answer,
        ...whoAmIQuestions
          .map((question) => question.answer)
          .filter((answer) => answer !== item.answer)
          .slice(0, 3),
      ]
    : item.options ?? [item.answer];
  if (!options.includes(item.answer)) options[0] = item.answer;

  return {
    id: item.id,
    category: item.category,
    ...(whoAmI ? { subCategory: item.subCategory, clues: item.clues } : {}),
    difficulty: item.difficulty,
    type: whoAmI ? 'whoami' as const : 'mcq' as const,
    prompt: whoAmI ? `من أنا؟ ${item.clues[0]}` : item.question,
    options,
    correctIndex: options.indexOf(item.answer),
    answerText: item.answer,
    hint: item.hint,
    explanation: `الإجابة الصحيحة: ${item.answer}.`,
  };
});
