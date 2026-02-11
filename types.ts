export type Difficulty = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export enum ExerciseType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  FILL_IN = 'FILL_IN',
  DRAG_DROP = 'DRAG_DROP',
  COORDINATE_PICKER = 'COORDINATE_PICKER',
  SORTING = 'SORTING', // e.g., sort decimals
}

export interface Exercise {
  id: string;
  key?: string; // Deterministic unique identifier for non-repeating logic
  question: string;
  type: ExerciseType;
  options?: string[]; // For multiple choice or drag items
  answer: string | string[]; // Correct answer(s)
  hints: string[]; // Progressive hints
  explanation: string; // Short summary
  detailedSolution?: string[]; // Step-by-step guide for wrong answers
  visualType?: 'FRACTION_PIE' | 'NUMBER_LINE' | 'COORDINATE_PLANE' | 'GEOMETRY_RECT' | 'GEOMETRY_TRIANGLE' | 'CLOCK' | 'NONE';
  visualData?: any; // Data needed for the visual component
  chapterId?: string; // For tracking history context
  level?: number;
}

export interface Chapter {
  id: string;
  title: string;
  color: string;
  icon: string;
  description: string;
  topics: string[];
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  question: string;
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  chapterId: string;
  level: number;
  timeSpent: number;
  exercise: Exercise; // Stored to allow replay
  status?: 'completed' | 'skipped';
}

export interface CoinTransaction {
  id: string;
  type: 'earn' | 'spend';
  amount: number;
  reason: string;
  timestamp: number;
}

export interface QuestionOutcome {
  status: 'correct' | 'wrong' | 'skipped';
  coinsAwarded: number;
  timestamp: number;
}

export interface UserProgress {
  stars: number; // This acts as the Coin Balance
  streak: number;
  lastLogin: string;
  chapterProgress: Record<string, {
    completed: number; // count of completed exercises
    accuracy: number; // percentage
    level: number; // current difficulty level (1-10)
  }>;
  badges: string[];
  history: HistoryEntry[];
  seenKeys: string[]; // List of question keys that have been mastered or skipped
  coinLedger: CoinTransaction[];
  questionOutcomes: Record<string, QuestionOutcome>; // Keyed by questionKey (or id) to prevent farming
}

export interface Settings {
  dyslexiaFont: boolean;
  highContrast: boolean;
  ttsEnabled: boolean;
}