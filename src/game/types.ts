export type QuestionCategory = 'patterns' | 'numbers' | 'logic' | 'spatial';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type GameModeId = 'quick' | 'full' | 'expert';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ShapeType = 'circle' | 'square' | 'triangle' | 'diamond' | 'cross' | 'bar';

export type FillStyle = 'solid' | 'outline' | 'striped' | 'accent';

export interface MatrixCellSpec {
  shape: ShapeType;
  count: number; // 1 to 4
  fill: FillStyle;
  rotation?: number; // degrees
  color?: 'ink' | 'cobalt' | 'brass';
  secondaryDot?: boolean;
  /** Special composite rendering for boolean XOR/overlay puzzles */
  segments?: ('top' | 'right' | 'bottom' | 'left' | 'diag1' | 'diag2' | 'center')[];
}

export type SpatialPuzzleSpec =
  | {
      kind: 'rotate';
      target: {
        cells: [number, number][]; // coordinates on 3x3 grid
        accentCell?: [number, number];
      };
      options: {
        cells: [number, number][];
        accentCell?: [number, number];
      }[];
    }
  | {
      kind: 'mirror';
      target: {
        cells: [number, number][];
        accentCell?: [number, number];
      };
      options: {
        cells: [number, number][];
        accentCell?: [number, number];
      }[];
    }
  | {
      kind: 'blocks';
      /** 3x3 heightmap of stacked isometric cubes */
      heights: number[][];
    }
  | {
      kind: 'clock';
      hour: number;
      minute: number;
    }
  | {
      kind: 'polygon_sides';
      shapes: number[]; // vertex counts displayed in sequence
    };

export interface BaseQuestion {
  id: string;
  category: QuestionCategory;
  difficulty: Difficulty;
  prompt: string;
  hint: string;
  explanation: string;
  correctIndex: number; // 0..3
  options: string[];
}

export interface PatternQuestion extends BaseQuestion {
  category: 'patterns';
  matrix: (MatrixCellSpec | null)[]; // length 9, index 8 is null (missing cell)
  optionCells: MatrixCellSpec[]; // length 4
  matrixCaption?: string;
}

export interface NumberQuestion extends BaseQuestion {
  category: 'numbers';
  sequence: (number | string)[];
}

export interface LogicQuestion extends BaseQuestion {
  category: 'logic';
  clueLines?: string[];
}

export interface SpatialQuestion extends BaseQuestion {
  category: 'spatial';
  spatial: SpatialPuzzleSpec;
}

export type IQQuestion =
  | PatternQuestion
  | NumberQuestion
  | LogicQuestion
  | SpatialQuestion;

export interface ModeConfig {
  id: GameModeId;
  label: string;
  questionCount: number;
  timePerQuestion: number; // seconds
  description: string;
}

export interface AnswerRecord {
  questionId: string;
  category: QuestionCategory;
  difficulty: Difficulty;
  selectedIndex: number | null; // null if timed out
  correctIndex: number;
  isCorrect: boolean;
  timeSpent: number; // seconds
  timeLimit: number;
  usedHint: boolean;
  pointsEarned: number;
}

export interface CategoryBreakdown {
  category: QuestionCategory;
  label: string;
  correct: number;
  total: number;
  accuracy: number; // 0..100 integer
}

export interface GameRunSummary {
  id: string;
  modeId: GameModeId;
  modeLabel: string;
  completedAt: string; // ISO date string
  totalQuestions: number;
  correctCount: number;
  accuracy: number; // 0..100
  totalScore: number;
  estimatedIQ: number;
  tierLabel: string;
  tierSummary: string;
  totalTimeSeconds: number;
  bestStreak: number;
  hintsUsed: number;
  eliminationsUsed: number;
  extraTimesUsed: number;
  categories: CategoryBreakdown[];
  records: AnswerRecord[];
}

export interface PersistedStats {
  bestIQ: number;
  bestScore: number;
  gamesPlayed: number;
  history: Omit<GameRunSummary, 'records'>[];
}
