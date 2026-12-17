export type AppTab = 'overview' | 'flashcards' | 'grammar' | 'analytics';

export type AccentType = 'en-US' | 'en-GB';

export type SpeechSpeed = 0.75 | 1 | 1.15;

export interface VocabCard {
  id: string;
  deckId: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  level: 'A2' | 'B1' | 'B2' | 'C1';
  meaningVi: string;
  definitionEn: string;
  exampleEn: string;
  exampleVi: string;
  collocations: string[];
  isCustom?: boolean;
}

export interface VocabDeck {
  id: string;
  title: string;
  subtitle: string;
  levelRange: string;
  accentColor: 'blue' | 'emerald' | 'amber' | 'indigo' | 'rose';
}

export type ExerciseType = 'multiple-choice' | 'fill-blank' | 'sentence-order';

export interface ExerciseQuestion {
  id: string;
  topicId: string;
  type: ExerciseType;
  prompt: string;
  /** Used for fill-blank to show before/after gap */
  sentenceBefore?: string;
  sentenceAfter?: string;
  /** Hint for fill-blank or sentence-order */
  hint?: string;
  /** Multiple choice options */
  options?: string[];
  /** Word tokens for sentence ordering */
  tokens?: string[];
  /** Canonical correct answer string */
  correctAnswer: string;
  /** Optional accepted variations (for fill-in-the-blank) */
  acceptedAnswers?: string[];
  /** Detailed explanation in Vietnamese */
  explanationVi: string;
}

export interface GrammarRuleBlock {
  label: string;
  formula: string;
  usage: string;
  exampleEn: string;
  exampleVi: string;
}

export interface GrammarTopic {
  id: string;
  title: string;
  englishTitle: string;
  level: string;
  summary: string;
  rules: GrammarRuleBlock[];
  commonMistake: {
    wrong: string;
    right: string;
    reason: string;
  };
}

export interface QuizQuestionResult {
  questionId: string;
  prompt: string;
  type: ExerciseType;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanationVi: string;
}

export interface QuizAttempt {
  id: string;
  topicId: string;
  topicTitle: string;
  mode: 'practice' | 'exam';
  score: number;
  total: number;
  percentage: number;
  durationSeconds: number;
  completedAt: string;
  results: QuizQuestionResult[];
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  cardsReviewed: number;
  exercisesCompleted: number;
  correctCount: number;
}

export interface UserProgress {
  masteredCardIds: string[];
  reviewCardIds: string[];
  customCards: VocabCard[];
  quizHistory: QuizAttempt[];
  dailyActivity: Record<string, DailyActivity>;
  totalMinutesStudied: number;
}
