"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import { cachedQuery, qk } from "@/lib/api/query";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { persistRow } from "@/lib/offline/sync";
import { calculateSrs } from "@/lib/srs";
import { getDateKey } from "@/lib/format";
import type {
  ActivityType,
  CardType,
  Flashcard,
  LearningActivity,
  QuizSession,
  ReviewRecord,
  SrsRating,
  VocabularyWord,
} from "@/types/domain";

export interface LearningSnapshot {
  vocabulary: VocabularyWord[];
  reviews: ReviewRecord[];
  quizSessions: QuizSession[];
  activity: LearningActivity[];
  fetchedAt: string;
}

export async function fetchLearningSnapshot(userId: string): Promise<LearningSnapshot> {
  return cachedQuery(userId, "learning-snapshot", async () => {
    const supabase = getSupabaseBrowserClient();
    const [vocabulary, reviews, quizzes, activity] = await Promise.all([
      supabase
        .from("vocabulary")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(2000),
      supabase
        .from("review_records")
        .select("*")
        .eq("user_id", userId)
        .order("reviewed_at", { ascending: false })
        .limit(5000),
      supabase
        .from("quiz_sessions")
        .select("*")
        .eq("user_id", userId)
        .order("completed_at", { ascending: false })
        .limit(200),
      supabase
        .from("learning_activity")
        .select("*")
        .eq("user_id", userId)
        .order("activity_date", { ascending: true })
        .limit(5000),
    ]);

    const firstError =
      vocabulary.error ?? reviews.error ?? quizzes.error ?? activity.error;
    if (firstError) throw new Error(firstError.message);

    return {
      vocabulary: (vocabulary.data ?? []) as VocabularyWord[],
      reviews: (reviews.data ?? []) as ReviewRecord[],
      quizSessions: (quizzes.data ?? []) as QuizSession[],
      activity: (activity.data ?? []) as LearningActivity[],
      fetchedAt: new Date().toISOString(),
    };
  });
}

export function useLearningSnapshot() {
  const { userId } = useSession();
  return useQuery({
    queryKey: qk.learning(userId),
    queryFn: () => fetchLearningSnapshot(userId),
    staleTime: 20_000,
  });
}

export async function fetchDueWords(userId: string): Promise<VocabularyWord[]> {
  return cachedQuery(userId, "due-words", async () => {
    const supabase = getSupabaseBrowserClient();
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("vocabulary")
      .select("*")
      .eq("user_id", userId)
      .or(`next_review_at.is.null,next_review_at.lte.${now}`)
      .order("next_review_at", { ascending: true, nullsFirst: true })
      .limit(300);

    if (error) throw new Error(error.message);
    return (data ?? []) as VocabularyWord[];
  });
}

export function useDueWords() {
  const { userId } = useSession();
  return useQuery({
    queryKey: qk.dueWords(userId),
    queryFn: () => fetchDueWords(userId),
    staleTime: 10_000,
  });
}

export async function recordActivity(
  userId: string,
  activityType: ActivityType,
  count = 1,
  studySeconds = 0,
): Promise<void> {
  const row: LearningActivity = {
    id: crypto.randomUUID(),
    user_id: userId,
    activity_type: activityType,
    activity_date: getDateKey(),
    count,
    study_seconds: studySeconds,
    created_at: new Date().toISOString(),
  };
  await persistRow(userId, "learning_activity", row);
}

export interface ReviewOutcome {
  word: VocabularyWord;
  record: ReviewRecord;
  queued: boolean;
}

export async function submitReview(
  userId: string,
  word: VocabularyWord,
  rating: SrsRating,
): Promise<ReviewOutcome> {
  const now = new Date();
  const result = calculateSrs(
    {
      easeFactor: Number(word.ease_factor),
      intervalDays: word.interval_days,
      repetitions: word.repetitions,
      masteryLevel: word.mastery_level,
    },
    rating,
    now,
  );

  const updatedWord: VocabularyWord = {
    ...word,
    ease_factor: result.easeFactor,
    interval_days: result.intervalDays,
    repetitions: result.repetitions,
    mastery_level: result.masteryLevel,
    status: result.status,
    next_review_at: result.nextReviewAt,
    last_reviewed_at: now.toISOString(),
    updated_at: now.toISOString(),
  };

  const record: ReviewRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    vocabulary_id: word.id,
    quality: rating,
    reviewed_at: now.toISOString(),
    next_review_at: result.nextReviewAt,
    interval_days: result.intervalDays,
    ease_factor: result.easeFactor,
    repetitions: result.repetitions,
  };

  const wordResult = await persistRow(userId, "vocabulary", updatedWord);
  await persistRow(userId, "review_records", record);
  await recordActivity(userId, "review", 1, 0);

  return { word: updatedWord, record, queued: wordResult.queued };
}

export function useSubmitReview() {
  const { userId } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ word, rating }: { word: VocabularyWord; rating: SrsRating }) =>
      submitReview(userId, word, rating),
    onSuccess: ({ word }) => {
      queryClient.setQueryData<VocabularyWord[]>(qk.vocabulary(userId), (old) =>
        old ? old.map((item) => (item.id === word.id ? word : item)) : old,
      );
      void queryClient.invalidateQueries({ queryKey: qk.dueWords(userId) });
      void queryClient.invalidateQueries({ queryKey: qk.learning(userId) });
    },
  });
}

export interface GeneratedFlashcard {
  vocabularyId: string;
  cardType: CardType;
  front: string;
  back: string;
}

export async function persistFlashcards(
  userId: string,
  cards: GeneratedFlashcard[],
): Promise<void> {
  if (cards.length === 0) return;
  const rows: Flashcard[] = cards.map((card) => ({
    id: crypto.randomUUID(),
    user_id: userId,
    vocabulary_id: card.vocabularyId,
    card_type: card.cardType,
    front: card.front,
    back: card.back,
    created_at: new Date().toISOString(),
  }));

  try {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("flashcards")
      .upsert(rows, { onConflict: "user_id,vocabulary_id,card_type", ignoreDuplicates: true });
    if (error) {
      // Flashcards are a derived cache; failing to store them must not block study.
      console.warn("Could not persist flashcards", error.message);
    }
  } catch {
    // offline: session works entirely in memory
  }
}
