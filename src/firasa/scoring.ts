import { FIRASA_DIMENSIONS, FIRASA_QUESTIONS } from './situations';
import type { FirasaQuestion, FirasaResult } from '../personality/types';

export function scoreFirasa(answers: readonly number[]): FirasaResult {
  if (answers.length !== FIRASA_QUESTIONS.length) {
    throw new Error(`فراسة requires ${FIRASA_QUESTIONS.length} answers.`);
  }
  if (answers.some((answer) => !Number.isInteger(answer) || answer < 0 || answer > 3)) {
    throw new Error('فراسة answers must be option indexes from 0 to 3.');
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

  FIRASA_QUESTIONS.forEach((question, index) => {
    totals[question.dimension] += 1;
    if (answers[index] === question.correctIndex) dimensions[question.dimension] += 1;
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
