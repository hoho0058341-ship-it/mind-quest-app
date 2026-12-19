export type QuestionCategory =
  | 'logic'
  | 'math'
  | 'history'
  | 'geography'
  | 'science'
  | 'general';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Question {
  id: string;
  category: QuestionCategory;
  difficulty: Difficulty;
  question: string;
  options?: string[];
  answer: string;
  hint: string;
}

export interface WhoAmIQuestion {
  id: string;
  category: 'whoami';
  subCategory: 'historical' | 'professions' | 'animals' | 'places' | 'objects';
  difficulty: Difficulty;
  clues: [string, string, string];
  answer: string;
  hint: string;
}
