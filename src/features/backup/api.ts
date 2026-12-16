"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  BackupData,
  BackupFile,
  BackupMode,
  BackupRecord,
  Collection,
  CollectionWord,
  Flashcard,
  ImportSummary,
  LearningActivity,
  QuizAnswer,
  QuizSession,
  ReadingDocument,
  ReviewRecord,
  UserProfile,
  UserSettings,
  VocabularyWord,
  WritingDocument,
} from "@/types/domain";
import { normalizeBackup } from "@/lib/validation/backup";

const EXPORT_QUERIES = [
  { key: "vocabulary", table: "vocabulary", order: "created_at" },
  { key: "collections", table: "collections", order: "created_at" },
  { key: "collectionWords", table: "collection_words", order: "created_at" },
  { key: "flashcards", table: "flashcards", order: "created_at" },
  { key: "reviewRecords", table: "review_records", order: "reviewed_at" },
  { key: "quizSessions", table: "quiz_sessions", order: "completed_at" },
  { key: "quizAnswers", table: "quiz_answers", order: "created_at" },
  { key: "learningActivity", table: "learning_activity", order: "activity_date" },
  { key: "readingDocuments", table: "reading_documents", order: "updated_at" },
  { key: "writingDocuments", table: "writing_documents", order: "updated_at" },
] as const;

function stripOwnership<T extends { user_id: string }>(rows: T[]): BackupRecord<T>[] {
  return rows.map((row) => {
    const copy = { ...row } as BackupRecord<T>;
    delete copy.user_id;
    return copy;
  });
}

export interface ExportResult {
  file: BackupFile;
  counts: Record<string, number>;
  total: number;
}

export async function createBackup(
  userId: string,
  profile: UserProfile,
  scope: "all" | "vocabulary" | "collections" = "all",
): Promise<ExportResult> {
  const supabase = getSupabaseBrowserClient();

  const results = await Promise.all(
    EXPORT_QUERIES.map(async (descriptor) => {
      if (scope === "vocabulary" && descriptor.key !== "vocabulary") {
        return [descriptor.key, []] as const;
      }
      if (scope === "collections" && !["collections", "collectionWords", "vocabulary"].includes(descriptor.key)) {
        return [descriptor.key, []] as const;
      }
      const { data, error } = await supabase
        .from(descriptor.table)
        .select("*")
        .eq("user_id", userId)
        .order(descriptor.order, { ascending: true })
        .limit(10_000);
      if (error) throw new Error(error.message);
      return [descriptor.key, data ?? []] as const;
    }),
  );

  const { data: settingsRow, error: settingsError } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle<UserSettings>();
  if (settingsError) throw new Error(settingsError.message);

  const raw = Object.fromEntries(results) as Record<string, Record<string, unknown>[]>;

  const data: BackupData = {
    vocabulary: stripOwnership((raw.vocabulary ?? []) as unknown as VocabularyWord[]),
    collections: stripOwnership((raw.collections ?? []) as unknown as Collection[]),
    collectionWords: stripOwnership(
      (raw.collectionWords ?? []) as unknown as CollectionWord[],
    ),
    flashcards: stripOwnership((raw.flashcards ?? []) as unknown as Flashcard[]),
    reviewRecords: stripOwnership((raw.reviewRecords ?? []) as unknown as ReviewRecord[]),
    quizSessions: stripOwnership((raw.quizSessions ?? []) as unknown as QuizSession[]),
    quizAnswers: stripOwnership((raw.quizAnswers ?? []) as unknown as QuizAnswer[]),
    learningActivity: stripOwnership(
      (raw.learningActivity ?? []) as unknown as LearningActivity[],
    ),
    readingDocuments: stripOwnership(
      (raw.readingDocuments ?? []) as unknown as ReadingDocument[],
    ),
    writingDocuments: stripOwnership(
      (raw.writingDocuments ?? []) as unknown as WritingDocument[],
    ),
    settings: settingsRow
      ? (stripOwnership([settingsRow])[0] ?? null)
      : null,
  };

  const counts = {
    vocabulary: data.vocabulary.length,
    collections: data.collections.length,
    collectionWords: data.collectionWords.length,
    flashcards: data.flashcards.length,
    reviewRecords: data.reviewRecords.length,
    quizSessions: data.quizSessions.length,
    quizAnswers: data.quizAnswers.length,
    learningActivity: data.learningActivity.length,
    readingDocuments: data.readingDocuments.length,
    writingDocuments: data.writingDocuments.length,
  };

  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);

  return {
    file: {
      app: "Divergent",
      backupVersion: 3,
      exportedAt: new Date().toISOString(),
      profile: {
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        preferred_language: profile.preferred_language,
        learning_level: profile.learning_level,
        daily_goal: profile.daily_goal,
        pronunciation_accent: profile.pronunciation_accent,
      },
      data,
    },
    counts,
    total,
  };
}

export function vocabularyToCsv(vocabulary: BackupRecord<VocabularyWord>[]): string {
  const escape = (value: unknown) => {
    const text = value == null ? "" : String(value);
    return `"${text.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
  };

  const header = [
    "word",
    "phonetic",
    "translation",
    "status",
    "mastery_level",
    "difficulty",
    "tags",
    "notes",
    "created_at",
    "next_review_at",
  ];

  const lines = vocabulary.map((word) =>
    [
      word.word,
      word.phonetic,
      word.translation,
      word.status,
      word.mastery_level,
      word.difficulty,
      word.tags.join("; "),
      word.personal_notes,
      word.created_at,
      word.next_review_at,
    ]
      .map(escape)
      .join(","),
  );

  return `\uFEFF${header.join(",")}\n${lines.join("\n")}`;
}

export function backupFilename(scope: string, extension: "json" | "csv"): string {
  const date = new Date().toISOString().slice(0, 10);
  return `divergent-${scope}-${date}.${extension}`;
}

export interface ImportResult {
  summary: ImportSummary;
  mode: BackupMode;
}

export async function importBackup(
  userId: string,
  profile: UserProfile,
  raw: unknown,
  mode: BackupMode,
): Promise<ImportResult> {
  const backup = normalizeBackup(raw, profile);

  const payload = {
    ...backup.data,
    profile: backup.profile,
  };

  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("import_backup", {
    payload,
    mode,
  });

  if (error) throw new Error(error.message);

  const result = (data ?? {}) as Record<string, number>;
  const imported: ImportSummary["imported"] = {};
  let total = 0;
  for (const [key, value] of Object.entries(result)) {
    if (typeof value === "number") {
      imported[key as keyof BackupData] = value;
      total += value;
    }
  }

  return {
    mode,
    summary: {
      imported,
      skipped: 0,
      failed: 0,
    },
  };
}

export async function markBackupCreated(userId: string): Promise<string> {
  const now = new Date().toISOString();
  try {
    const supabase = getSupabaseBrowserClient();
    await supabase
      .from("user_settings")
      .update({ last_backup_at: now })
      .eq("user_id", userId);
  } catch {
    // The downloaded file is what matters; the timestamp is a convenience.
  }
  return now;
}

export async function readBackupFile(file: File): Promise<unknown> {
  if (!file.name.toLowerCase().endsWith(".json") && file.type !== "application/json") {
    throw new Error("invalid_file");
  }
  const text = await file.text();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    const { BackupValidationError } = await import("@/lib/validation/backup");
    throw new BackupValidationError("invalid_json");
  }
}
