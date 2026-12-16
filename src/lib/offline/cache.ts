"use client";

import { getLocalDb } from "./db";
import { normalizeWord } from "@/lib/utils";
import type { SearchHistoryEntry } from "@/types/domain";

export async function readCachedQuery<T>(key: string): Promise<T | null> {
  try {
    const row = await getLocalDb().cache.get(key);
    return row ? (row.data as T) : null;
  } catch {
    return null;
  }
}

export async function writeCachedQuery<T>(key: string, data: T): Promise<void> {
  try {
    await getLocalDb().cache.put({ key, data, updatedAt: new Date().toISOString() });
  } catch {
    // A full or disabled cache must never break the app.
  }
}

export async function clearCachedQueriesForUser(userId: string): Promise<void> {
  try {
    const db = getLocalDb();
    const keys = await db.cache
      .where("key")
      .startsWith(`q:${userId}:`)
      .primaryKeys();
    await db.cache.bulkDelete(keys);
  } catch {
    // ignore
  }
}

export async function addSearchHistory(
  userId: string,
  query: string,
  status: SearchHistoryEntry["status"],
): Promise<void> {
  const normalizedQuery = normalizeWord(query);
  if (!normalizedQuery) return;

  try {
    const db = getLocalDb();
    const existing = await db.searchHistory
      .where("userId")
      .equals(userId)
      .filter((entry) => entry.normalizedQuery === normalizedQuery)
      .first();

    const now = new Date().toISOString();

    if (existing) {
      await db.searchHistory.update(existing.id, {
        count: existing.count + 1,
        searchedAt: now,
        status,
      });
      return;
    }

    await db.searchHistory.add({
      id: crypto.randomUUID(),
      userId,
      query: query.trim(),
      normalizedQuery,
      status,
      count: 1,
      searchedAt: now,
    });
  } catch {
    // history is a convenience, never a failure
  }
}

export async function listSearchHistory(userId: string, limit = 100): Promise<SearchHistoryEntry[]> {
  try {
    const rows = await getLocalDb()
      .searchHistory.where("userId")
      .equals(userId)
      .reverse()
      .sortBy("searchedAt");
    return rows.slice(0, limit);
  } catch {
    return [];
  }
}

export async function deleteSearchHistory(id: string): Promise<void> {
  await getLocalDb().searchHistory.delete(id);
}

export async function clearSearchHistory(userId: string): Promise<void> {
  const db = getLocalDb();
  const ids = await db.searchHistory.where("userId").equals(userId).primaryKeys();
  await db.searchHistory.bulkDelete(ids);
}

export async function countQueuedOperations(userId: string): Promise<number> {
  try {
    return await getLocalDb().queue.where("userId").equals(userId).count();
  } catch {
    return 0;
  }
}
