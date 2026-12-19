export type PersonalityTestId = 'mbti' | 'love-languages' | 'thinking-style' | 'calmness';

export type PersonalityQuestion = {
  id: string;
  prompt: string;
  options: { label: string; value: string; score?: number }[];
  axis?: string;
};

export interface PersonalityTest {
  id: PersonalityTestId;
  title: string;
  description: string;
  icon: string;
  questions: PersonalityQuestion[];
}

export interface PersonalityResult {
  id: string;
  testId: PersonalityTestId;
  title: string;
  completedAt: string;
  score: number;
  result: string;
  description: string;
  strengths: string[];
  advice: string;
  secondary?: string;
}

export interface FirasaQuestion {
  id: string;
  dimension: 'situations' | 'intuition' | 'observation' | 'expressions';
  prompt: string;
  options: FirasaOption[];
  correctOptionId: string;
  explanation: string;
}

export interface FirasaOption {
  id: string;
  text: string;
}

export interface FirasaResult {
  id: string;
  completedAt: string;
  score: number;
  dimensions: Record<FirasaQuestion['dimension'], number>;
  classification: 'فطرية' | 'متطورة' | 'تحتاج صقلاً';
  advice: string;
  badges: string[];
}
