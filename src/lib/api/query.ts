"use client";

import { readCachedQuery, writeCachedQuery } from "@/lib/offline/cache";
import { errorMessage } from "@/lib/utils";

export const qk = {
  vocabulary: (userId: string) => ["vocabulary", userId] as const,
  collections: (userId: string) => ["collections", userId] as const,
  reviews: (userId: string) => ["reviews", userId] as const,
  activity: (userId: string) => ["activity", userId] as const,
  quizzes: (userId: string) => ["quizzes", userId] as const,
  quizAnswers: (userId: string, sessionId: string) =>
    ["quiz-answers", userId, sessionId] as const,
  reading: (userId: string) => ["reading", userId] as const,
  writing: (userId: string) => ["writing", userId] as const,
  learning: (userId: string) => ["learning-snapshot", userId] as const,
  dueWords: (userId: string) => ["due-words", userId] as const,
  searchHistory: (userId: string) => ["search-history", userId] as const,
  queue: (userId: string) => ["sync-queue", userId] as const,
};

export function throwIfError(error: unknown): never {
  throw new Error(errorMessage(error));
}

/**
 * Fetch from Supabase and keep a local snapshot. If the network is down and a
 * snapshot exists, the snapshot is returned so the workspace stays usable.
 */
export async function cachedQuery<T>(
  userId: string,
  name: string,
  fetcher: () => Promise<T>,
): Promise<T> {
  const key = `q:${userId}:${name}`;
  try {
    const data = await fetcher();
    await writeCachedQuery(key, data);
    return data;
  } catch (error) {
    const cached = await readCachedQuery<T>(key);
    if (cached) return cached;
    throw error;
  }
}

export function errorText(error: unknown): string {
  return errorMessage(error);
}
