"use client";

import Dexie, { type Table } from "dexie";
import type { DictionaryEntry, SearchHistoryEntry } from "@/types/domain";

export interface CachedQuery {
  key: string;
  data: unknown;
  updatedAt: string;
}

export interface CachedDictionaryEntry {
  word: string;
  entry: DictionaryEntry;
  related: string[];
  wiki: { title: string; extract: string; url: string | null } | null;
  fetchedAt: string;
}

export type SyncTable =
  | "profiles"
  | "user_settings"
  | "vocabulary"
  | "collections"
  | "collection_words"
  | "flashcards"
  | "review_records"
  | "quiz_sessions"
  | "quiz_answers"
  | "learning_activity"
  | "reading_documents"
  | "writing_documents";

export interface QueuedOperation {
  id: string;
  userId: string;
  table: SyncTable;
  op: "upsert" | "delete";
  rowId: string;
  payload: Record<string, unknown> | null;
  createdAt: string;
}

class DivergentLocalDB extends Dexie {
  cache!: Table<CachedQuery, string>;
  dictionary!: Table<CachedDictionaryEntry, string>;
  searchHistory!: Table<SearchHistoryEntry, string>;
  queue!: Table<QueuedOperation, string>;

  constructor() {
    super("divergent-local");
    this.version(1).stores({
      cache: "key, updatedAt",
      dictionary: "word, fetchedAt",
      searchHistory: "id, userId, searchedAt, [userId+searchedAt]",
      queue: "id, userId, table, createdAt, [userId+createdAt]",
    });
  }
}

let database: DivergentLocalDB | null = null;

export function getLocalDb(): DivergentLocalDB {
  if (typeof window === "undefined") {
    throw new Error("Local storage is only available in the browser.");
  }
  if (!database) {
    database = new DivergentLocalDB();
  }
  return database;
}

export const CACHE_TTL = {
  query: 1000 * 60 * 60 * 12,
  dictionary: 1000 * 60 * 60 * 24 * 14,
};
