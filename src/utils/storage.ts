import { DailyActivity, QuizAttempt, UserProgress, VocabCard } from '../types/learning';

const STORAGE_KEY = 'english_master_progress_v1';

export function getTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPastDaysKeys(count: number): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    keys.push(`${year}-${month}-${day}`);
  }
  return keys;
}

export function createInitialProgress(): UserProgress {
  const today = getTodayKey();
  return {
    masteredCardIds: ['daily-1', 'daily-2', 'office-1'],
    reviewCardIds: ['daily-5'],
    customCards: [],
    quizHistory: [],
    dailyActivity: {
      [today]: {
        date: today,
        cardsReviewed: 0,
        exercisesCompleted: 0,
        correctCount: 0,
      },
    },
    totalMinutesStudied: 0,
  };
}

export function loadProgress(): UserProgress {
  if (typeof window === 'undefined') return createInitialProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      masteredCardIds: Array.isArray(parsed.masteredCardIds) ? parsed.masteredCardIds : [],
      reviewCardIds: Array.isArray(parsed.reviewCardIds) ? parsed.reviewCardIds : [],
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
      dailyActivity: parsed.dailyActivity && typeof parsed.dailyActivity === 'object' ? parsed.dailyActivity : {},
      totalMinutesStudied: typeof parsed.totalMinutesStudied === 'number' ? parsed.totalMinutesStudied : 0,
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function recordCardStudyActivity(
  prev: UserProgress,
  cardId: string,
  status: 'mastered' | 'review'
): UserProgress {
  const today = getTodayKey();
  const existingDay: DailyActivity = prev.dailyActivity[today] ?? {
    date: today,
    cardsReviewed: 0,
    exercisesCompleted: 0,
    correctCount: 0,
  };

  const masteredSet = new Set(prev.masteredCardIds);
  const reviewSet = new Set(prev.reviewCardIds);

  if (status === 'mastered') {
    masteredSet.add(cardId);
    reviewSet.delete(cardId);
  } else {
    reviewSet.add(cardId);
    masteredSet.delete(cardId);
  }

  return {
    ...prev,
    masteredCardIds: Array.from(masteredSet),
    reviewCardIds: Array.from(reviewSet),
    dailyActivity: {
      ...prev.dailyActivity,
      [today]: {
        ...existingDay,
        cardsReviewed: existingDay.cardsReviewed + 1,
      },
    },
    totalMinutesStudied: prev.totalMinutesStudied + 1,
  };
}

export function recordQuizAttempt(prev: UserProgress, attempt: QuizAttempt): UserProgress {
  const today = getTodayKey();
  const existingDay: DailyActivity = prev.dailyActivity[today] ?? {
    date: today,
    cardsReviewed: 0,
    exercisesCompleted: 0,
    correctCount: 0,
  };

  const minutesAdded = Math.max(1, Math.round(attempt.durationSeconds / 60));

  return {
    ...prev,
    quizHistory: [attempt, ...prev.quizHistory].slice(0, 50),
    dailyActivity: {
      ...prev.dailyActivity,
      [today]: {
        ...existingDay,
        exercisesCompleted: existingDay.exercisesCompleted + attempt.total,
        correctCount: existingDay.correctCount + attempt.score,
      },
    },
    totalMinutesStudied: prev.totalMinutesStudied + minutesAdded,
  };
}

export function addCustomVocabCard(prev: UserProgress, card: VocabCard): UserProgress {
  return {
    ...prev,
    customCards: [card, ...prev.customCards],
  };
}

export function computeStreakDays(dailyActivity: Record<string, DailyActivity>): number {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 60; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const entry = dailyActivity[key];
    const hasActivity = entry && (entry.cardsReviewed > 0 || entry.exercisesCompleted > 0);
    if (hasActivity) {
      streak++;
    } else if (i === 0) {
      // Allow today not started yet while checking yesterday
      continue;
    } else {
      break;
    }
  }
  return streak;
}
