import type {
  DashboardStats,
  LearningActivity,
  QuizSession,
  ReviewRecord,
  VocabularyWord,
} from "@/types/domain";
import {
  calculateStreak,
  dateKeyOffset,
  daysBetweenKeys,
  getDateKey,
  getLastNDateKeys,
  parseDateKey,
} from "@/lib/format";

export interface DailyPoint {
  date: string;
  newWords: number;
  reviews: number;
  quizzes: number;
  accuracy: number;
  studyMinutes: number;
}

function dayKeyFromIso(iso: string): string {
  const date = new Date(iso);
  return getDateKey(date);
}

export function getDueVocabulary(vocabulary: VocabularyWord[]): VocabularyWord[] {
  const now = Date.now();
  return vocabulary
    .filter((word) => !word.next_review_at || new Date(word.next_review_at).getTime() <= now)
    .sort((a, b) => {
      const aTime = a.next_review_at ? new Date(a.next_review_at).getTime() : 0;
      const bTime = b.next_review_at ? new Date(b.next_review_at).getTime() : 0;
      return aTime - bTime;
    });
}

export function computeDashboardStats(
  vocabulary: VocabularyWord[],
  reviews: ReviewRecord[],
  quizSessions: QuizSession[],
  activity: LearningActivity[],
  todayKey = getDateKey(),
): DashboardStats {
  const activeDates = new Set<string>();
  activity.forEach((item) => {
    if (item.count > 0 || item.study_seconds > 0) activeDates.add(item.activity_date);
  });
  reviews.forEach((review) => activeDates.add(dayKeyFromIso(review.reviewed_at)));
  vocabulary.forEach((word) => activeDates.add(dayKeyFromIso(word.created_at)));

  const recentReviews = reviews.slice(0, 200);
  const correct = recentReviews.filter((review) => review.quality >= 3).length;

  const quizScores = quizSessions
    .filter((session) => session.question_count > 0)
    .map((session) => (session.correct_count / session.question_count) * 100);

  return {
    total: vocabulary.length,
    mastered: vocabulary.filter((word) => word.status === "mastered").length,
    learning: vocabulary.filter((word) =>
      ["learning", "reviewing", "familiar"].includes(word.status),
    ).length,
    newWords: vocabulary.filter((word) => word.status === "new").length,
    due: getDueVocabulary(vocabulary).length,
    streak: calculateStreak(Array.from(activeDates), todayKey),
    studySeconds: activity.reduce((sum, item) => sum + item.study_seconds, 0),
    averageQuizScore:
      quizScores.length > 0
        ? Math.round(quizScores.reduce((sum, score) => sum + score, 0) / quizScores.length)
        : 0,
    reviewsToday: reviews.filter((review) => dayKeyFromIso(review.reviewed_at) === todayKey).length,
    newToday: vocabulary.filter((word) => dayKeyFromIso(word.created_at) === todayKey).length,
    reviewAccuracy: recentReviews.length
      ? Math.round((correct / recentReviews.length) * 100)
      : 0,
    quizSessions: quizSessions.length,
  };
}

export function buildDailySeries(
  vocabulary: VocabularyWord[],
  reviews: ReviewRecord[],
  quizSessions: QuizSession[],
  activity: LearningActivity[],
  days = 7,
  today = new Date(),
): DailyPoint[] {
  const keys = getLastNDateKeys(days, today);
  const index = new Map(keys.map((key, i) => [key, i]));
  const points: DailyPoint[] = keys.map((date) => ({
    date,
    newWords: 0,
    reviews: 0,
    quizzes: 0,
    accuracy: 0,
    studyMinutes: 0,
  }));

  const reviewCounts = new Array<number>(days).fill(0);
  const reviewCorrect = new Array<number>(days).fill(0);

  vocabulary.forEach((word) => {
    const i = index.get(dayKeyFromIso(word.created_at));
    if (i !== undefined) points[i]!.newWords += 1;
  });

  reviews.forEach((review) => {
    const i = index.get(dayKeyFromIso(review.reviewed_at));
    if (i === undefined) return;
    points[i]!.reviews += 1;
    reviewCounts[i]! += 1;
    if (review.quality >= 3) reviewCorrect[i]! += 1;
  });

  quizSessions.forEach((session) => {
    const i = index.get(dayKeyFromIso(session.completed_at));
    if (i !== undefined) points[i]!.quizzes += 1;
  });

  activity.forEach((item) => {
    const i = index.get(item.activity_date);
    if (i === undefined) return;
    points[i]!.studyMinutes += Math.round(item.study_seconds / 60);
  });

  points.forEach((point, i) => {
    const total = reviewCounts[i]!;
    point.accuracy = total > 0 ? Math.round((reviewCorrect[i]! / total) * 100) : 0;
  });

  return points;
}

export function buildGrowthSeries(
  vocabulary: VocabularyWord[],
  days = 30,
  today = new Date(),
): { date: string; total: number }[] {
  const keys = getLastNDateKeys(days, today);
  const createdKeys = vocabulary
    .map((word) => dayKeyFromIso(word.created_at))
    .sort((a, b) => a.localeCompare(b));
  const firstKey = keys[0] ?? dateKeyOffset(-days);

  const before = createdKeys.filter((key) => key < firstKey).length;
  let running = before;

  return keys.map((date) => {
    running += createdKeys.filter((key) => key === date).length;
    return { date, total: running };
  });
}

export function buildMasteryDistribution(vocabulary: VocabularyWord[]) {
  const buckets = [
    { key: "new", labelKey: "status.new", color: "#A0A3B1" },
    { key: "learning", labelKey: "status.learning", color: "#E8A23B" },
    { key: "reviewing", labelKey: "status.reviewing", color: "#3B82F6" },
    { key: "familiar", labelKey: "status.familiar", color: "#9585FF" },
    { key: "mastered", labelKey: "status.mastered", color: "#26A269" },
  ] as const;

  return buckets
    .map((bucket) => ({
      ...bucket,
      value: vocabulary.filter((word) => word.status === bucket.key).length,
    }))
    .filter((bucket) => bucket.value > 0);
}

export function buildQuizTrend(quizSessions: QuizSession[], days = 30, today = new Date()) {
  const keys = getLastNDateKeys(days, today);
  const index = new Map(keys.map((key, i) => [key, i]));
  const totals = new Array<number>(days).fill(0);
  const scores = new Array<number>(days).fill(0);

  quizSessions.forEach((session) => {
    if (session.question_count <= 0) return;
    const i = index.get(dayKeyFromIso(session.completed_at));
    if (i === undefined) return;
    totals[i]! += 1;
    scores[i]! += (session.correct_count / session.question_count) * 100;
  });

  return keys
    .map((date, i) => ({
      date,
      accuracy: totals[i]! > 0 ? Math.round(scores[i]! / totals[i]!) : null,
      sessions: totals[i]!,
    }))
    .filter((point) => point.sessions > 0);
}

export function buildActivityHeatmap(
  activity: LearningActivity[],
  reviews: ReviewRecord[],
  days = 90,
  today = new Date(),
) {
  const counts = new Map<string, number>();
  activity.forEach((item) => {
    counts.set(
      item.activity_date,
      (counts.get(item.activity_date) ?? 0) + Math.max(1, item.count),
    );
  });
  reviews.forEach((review) => {
    const key = dayKeyFromIso(review.reviewed_at);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });

  return getLastNDateKeys(days, today).map((date) => ({
    date,
    count: counts.get(date) ?? 0,
  }));
}

export function computeWeakWords(vocabulary: VocabularyWord[], limit = 8): VocabularyWord[] {
  return [...vocabulary]
    .filter((word) => word.status !== "new" || word.repetitions > 0)
    .sort((a, b) => a.mastery_level - b.mastery_level)
    .slice(0, limit);
}

export function computeRangeStats(
  reviews: ReviewRecord[],
  activity: LearningActivity[],
  days: number | null,
) {
  const since = days === null ? null : dateKeyOffset(-(days - 1));
  const filteredReviews = reviews.filter((review) => {
    if (!since) return true;
    return dayKeyFromIso(review.reviewed_at) >= since;
  });
  const filteredActivity = activity.filter((item) => {
    if (!since) return true;
    return item.activity_date >= since;
  });

  const correct = filteredReviews.filter((review) => review.quality >= 3).length;
  return {
    reviews: filteredReviews.length,
    accuracy: filteredReviews.length
      ? Math.round((correct / filteredReviews.length) * 100)
      : 0,
    studySeconds: filteredActivity.reduce((sum, item) => sum + item.study_seconds, 0),
    activeDays: new Set(
      [
        ...filteredActivity
          .filter((item) => item.count > 0 || item.study_seconds > 0)
          .map((item) => item.activity_date),
        ...filteredReviews.map((review) => dayKeyFromIso(review.reviewed_at)),
      ],
    ).size,
  };
}

export function daysSince(dateIso: string | null): number | null {
  if (!dateIso) return null;
  return daysBetweenKeys(dayKeyFromIso(dateIso), getDateKey());
}

export function isWithinLastNDays(iso: string, days: number): boolean {
  return daysBetweenKeys(dayKeyFromIso(iso), getDateKey()) <= days;
}

export function dueBucket(word: VocabularyWord): "overdue" | "today" | "new" | "later" {
  if (!word.next_review_at) return "new";
  const next = new Date(word.next_review_at);
  if (next.getTime() < parseDateKey(getDateKey()).getTime()) return "overdue";
  if (getDateKey(next) === getDateKey()) return "today";
  return "later";
}
