import type { SrsRating, SrsResult, VocabularyStatus } from "@/types/domain";
import { clamp } from "@/lib/utils";

export interface SrsInput {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  masteryLevel: number;
}

const MIN_EASE = 1.3;
const MAX_EASE = 5;

export function statusForMastery(mastery: number, repetitions: number): VocabularyStatus {
  if (mastery >= 90 && repetitions >= 3) return "mastered";
  if (mastery >= 65) return "familiar";
  if (mastery >= 35) return "reviewing";
  if (mastery > 0) return "learning";
  return "new";
}

/**
 * SM-2 (SuperMemo 2) scheduling with Divergent's four ratings:
 * Again = 1, Hard = 3, Good = 4, Easy = 5.
 *
 * - Again resets repetitions and returns the card in ten minutes.
 * - Passing ratings use the classic SM-2 interval progression (1, 6, then
 *   previous interval × ease factor).
 * - Mastery is a presentation-only score derived from recall quality; it does
 *   not alter the SM-2 schedule.
 */
export function calculateSrs(
  input: SrsInput,
  rating: SrsRating,
  now: Date = new Date(),
): SrsResult {
  let easeFactor = clamp(input.easeFactor || 2.5, MIN_EASE, MAX_EASE);
  let intervalDays = Math.max(0, input.intervalDays || 0);
  let repetitions = Math.max(0, input.repetitions || 0);
  let masteryLevel = clamp(input.masteryLevel || 0, 0, 100);
  let nextReviewAt: Date;

  if (rating <= 1) {
    easeFactor = clamp(easeFactor - 0.2, MIN_EASE, MAX_EASE);
    intervalDays = 0;
    repetitions = 0;
    masteryLevel = clamp(masteryLevel - 15, 0, 100);
    nextReviewAt = new Date(now.getTime() + 10 * 60_000);
  } else {
    const q = rating;
    easeFactor = clamp(
      easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
      MIN_EASE,
      MAX_EASE,
    );

    repetitions += 1;

    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(Math.max(1, input.intervalDays || 1) * easeFactor);
    }

    if (rating === 3) {
      intervalDays = Math.max(1, Math.round(intervalDays * 0.7));
    }
    intervalDays = clamp(intervalDays, 1, 365);

    masteryLevel = clamp(masteryLevel + (rating === 3 ? 3 : rating === 4 ? 8 : 12), 0, 100);
    nextReviewAt = new Date(now.getTime() + intervalDays * 86_400_000);
  }

  return {
    easeFactor: Math.round(easeFactor * 100) / 100,
    intervalDays,
    repetitions,
    nextReviewAt: nextReviewAt.toISOString(),
    status: statusForMastery(masteryLevel, repetitions),
    masteryLevel,
  };
}

export function ratingLabelKey(rating: SrsRating): string {
  switch (rating) {
    case 1:
      return "flashcards.again";
    case 3:
      return "flashcards.hard";
    case 4:
      return "flashcards.good";
    case 5:
      return "flashcards.easy";
  }
}

export function retentionFromReviews(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}
