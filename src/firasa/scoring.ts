import { FIRASA_DIMENSIONS } from './situations';
import type { FirasaQuestion, FirasaResult } from '../personality/types';

export function scoreFirasa(
  questions: readonly FirasaQuestion[],
  answers: readonly string[],
): FirasaResult {
  if (answers.length !== questions.length) {
    throw new Error(`فراسة requires ${questions.length} answers.`);
  }
  if (questions.some((question, index) => !question.options.some((option) => option.id === answers[index]))) {
    throw new Error('فراسة answers must match an option id for each question.');
  }

  const dimensions: FirasaResult['dimensions'] = {
    situations: 0,
    intuition: 0,
    observation: 0,
    expressions: 0,
  };
  const totals: Record<FirasaQuestion['dimension'], number> = {
    situations: 0,
    intuition: 0,
    observation: 0,
    expressions: 0,
  };

  questions.forEach((question, index) => {
    totals[question.dimension] += 1;
    if (answers[index] === question.correctOptionId) dimensions[question.dimension] += 1;
  });
  (Object.keys(dimensions) as FirasaQuestion['dimension'][]).forEach((dimension) => {
    dimensions[dimension] = Math.round((dimensions[dimension] / totals[dimension]) * 100);
  });

  const score = Math.round(
    (Object.values(dimensions).reduce((sum, value) => sum + value, 0) / 4),
  );
  const classification = score >= 75 ? 'فطرية' : score >= 50 ? 'متطورة' : 'تحتاج صقلاً';
  const badges = [
    ...(dimensions.observation >= 70 ? ['عين ثاقبة'] : []),
    ...(dimensions.intuition >= 75 ? ['حدس ذهبي'] : []),
    ...(score >= 80 ? ['فراسة متقدمة'] : []),
  ];
  const advice =
    score >= 75
      ? 'واصل ملاحظة السياق والقرائن، وتحقق من انطباعاتك بالسؤال والاستماع.'
      : score >= 50
        ? 'تدرّب على ملاحظة التفاصيل وجمع أكثر من قرينة قبل تفسير الموقف.'
        : 'ابدأ بوصف ما تلاحظه كما هو، ثم ميّز بين المعلومة والتخمين.';

  return {
    id: `firasa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    completedAt: new Date().toISOString(),
    score,
    dimensions,
    classification,
    advice,
    badges,
  };
}

export { FIRASA_DIMENSIONS };
