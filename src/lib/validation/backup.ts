import { z } from "zod";
import type { BackupFile, UserProfile } from "@/types/domain";

const statusSchema = z.enum(["new", "learning", "reviewing", "familiar", "mastered"]);
const questionTypeSchema = z.enum([
  "multiple_choice",
  "true_false",
  "matching",
  "fill_blank",
  "definition_matching",
  "listening",
  "spelling",
  "synonym",
  "antonym",
]);

const definitionSchema = z
  .object({
    definition: z.string().min(1),
    example: z.string().optional(),
    synonyms: z.array(z.string()).default([]),
    antonyms: z.array(z.string()).default([]),
  })
  .passthrough();

const meaningSchema = z
  .object({
    partOfSpeech: z.string(),
    definitions: z.array(definitionSchema).default([]),
    synonyms: z.array(z.string()).default([]),
    antonyms: z.array(z.string()).default([]),
  })
  .passthrough();

const vocabularySchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    word: z.string().min(1),
    normalized_word: z.string().min(1),
    phonetic: z.string().nullish(),
    meanings: z.array(meaningSchema).default([]),
    translation: z.string().nullish(),
    personal_notes: z.string().nullish(),
    examples: z.array(z.string()).default([]),
    synonyms: z.array(z.string()).default([]),
    antonyms: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    status: statusSchema.default("new"),
    difficulty: z.number().int().min(1).max(5).default(3),
    mastery_level: z.number().int().min(0).max(100).default(0),
    ease_factor: z.number().min(1.3).max(5).default(2.5),
    interval_days: z.number().int().min(0).default(0),
    repetitions: z.number().int().min(0).default(0),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
    last_reviewed_at: z.string().nullish(),
    next_review_at: z.string().nullish(),
  })
  .passthrough();

const collectionSchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    title: z.string().min(1),
    description: z.string().nullish(),
    icon: z.string().default("book-open"),
    color: z.string().default("#6558E8"),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough();

const collectionWordSchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    collection_id: z.string().min(1),
    vocabulary_id: z.string().min(1),
    created_at: z.string().min(1),
  })
  .passthrough();

const flashcardSchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    vocabulary_id: z.string().min(1),
    card_type: z.string(),
    front: z.string(),
    back: z.string(),
    created_at: z.string().min(1),
  })
  .passthrough();

const reviewSchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    vocabulary_id: z.string().min(1),
    quality: z.number().int().min(0).max(5),
    reviewed_at: z.string().min(1),
    next_review_at: z.string().min(1),
    interval_days: z.number().int().min(0),
    ease_factor: z.number().min(1.3).max(5),
    repetitions: z.number().int().min(0),
  })
  .passthrough();

const quizSessionSchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    quiz_type: z.string(),
    config: z.record(z.unknown()).default({}),
    question_count: z.number().int().min(0),
    correct_count: z.number().int().min(0),
    duration_seconds: z.number().int().min(0),
    completed_at: z.string().min(1),
    created_at: z.string().min(1),
  })
  .passthrough();

const quizAnswerSchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    session_id: z.string().min(1),
    vocabulary_id: z.string().nullish(),
    question_type: questionTypeSchema,
    prompt: z.string(),
    user_answer: z.string(),
    correct_answer: z.string(),
    is_correct: z.boolean(),
    created_at: z.string().min(1),
  })
  .passthrough();

const activitySchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    activity_type: z.enum([
      "word_added",
      "review",
      "quiz",
      "flashcard",
      "reading",
      "writing",
      "study",
    ]),
    activity_date: z.string().min(1),
    count: z.number().int().min(0),
    study_seconds: z.number().int().min(0),
    created_at: z.string().min(1),
  })
  .passthrough();

const readingSchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    title: z.string(),
    content: z.string(),
    word_count: z.number().int().min(0),
    unique_word_count: z.number().int().min(0),
    unknown_word_count: z.number().int().min(0),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough();

const writingSchema = z
  .object({
    id: z.string().min(1),
    user_id: z.string().optional(),
    title: z.string(),
    content: z.string(),
    word_count: z.number().int().min(0),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough();

const settingsSchema = z
  .object({
    user_id: z.string().optional(),
    theme: z.enum(["light", "dark", "system"]).default("system"),
    speech_rate: z.number().min(0.5).max(1.5).default(1),
    search_history_enabled: z.boolean().default(true),
    notifications_enabled: z.boolean().default(false),
    last_backup_at: z.string().nullish(),
    updated_at: z.string().optional(),
  })
  .passthrough();

export const backupDataSchema = z
  .object({
    vocabulary: z.array(vocabularySchema).default([]),
    collections: z.array(collectionSchema).default([]),
    collectionWords: z.array(collectionWordSchema).default([]),
    flashcards: z.array(flashcardSchema).default([]),
    reviewRecords: z.array(reviewSchema).default([]),
    quizSessions: z.array(quizSessionSchema).default([]),
    quizAnswers: z.array(quizAnswerSchema).default([]),
    learningActivity: z.array(activitySchema).default([]),
    readingDocuments: z.array(readingSchema).default([]),
    writingDocuments: z.array(writingSchema).default([]),
    settings: settingsSchema.nullish(),
  })
  .passthrough();

const profileSchema = z
  .object({
    display_name: z.string().min(1).max(60).default("Learner"),
    avatar_url: z.string().nullish(),
    preferred_language: z.enum(["fa", "en"]).default("fa"),
    learning_level: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).default("B1"),
    daily_goal: z.number().int().min(1).max(100).default(10),
    pronunciation_accent: z.enum(["us", "uk"]).default("us").catch("us"),
  })
  .passthrough();

const fileSchema = z
  .object({
    app: z.literal("Divergent"),
    backupVersion: z.number().int().positive().optional(),
    version: z.string().optional(),
    exportedAt: z.string().optional(),
    profile: profileSchema.optional(),
    data: backupDataSchema.optional(),
    profiles: z
      .array(
        z.object({
          profile: profileSchema.optional(),
          data: backupDataSchema,
        }),
      )
      .optional(),
  })
  .passthrough();

export type BackupValidationCode =
  | "invalid_json"
  | "invalid_backup"
  | "unsupported_version"
  | "empty";

export class BackupValidationError extends Error {
  code: BackupValidationCode;
  issues: string[];

  constructor(code: BackupValidationCode, issues: string[] = []) {
    super(code);
    this.name = "BackupValidationError";
    this.code = code;
    this.issues = issues;
  }
}

export const SUPPORTED_BACKUP_VERSION = 3;

export function normalizeBackup(
  input: unknown,
  fallbackProfile: UserProfile,
): BackupFile {
  const parsed = fileSchema.safeParse(input);

  if (!parsed.success) {
    throw new BackupValidationError(
      "invalid_backup",
      parsed.error.issues.slice(0, 8).map((issue) => `${issue.path.join(".")}: ${issue.message}`),
    );
  }

  const file = parsed.data;
  const version = file.backupVersion ?? 1;

  if (version > SUPPORTED_BACKUP_VERSION) {
    throw new BackupValidationError("unsupported_version");
  }

  const data = file.data ?? file.profiles?.[0]?.data;
  if (!data) {
    throw new BackupValidationError("invalid_backup", ["data"]);
  }

  const total =
    data.vocabulary.length +
    data.collections.length +
    data.collectionWords.length +
    data.flashcards.length +
    data.reviewRecords.length +
    data.quizSessions.length +
    data.quizAnswers.length +
    data.learningActivity.length +
    data.readingDocuments.length +
    data.writingDocuments.length;

  if (total === 0 && !data.settings) {
    throw new BackupValidationError("empty");
  }

  const profile = {
    display_name: file.profile?.display_name ?? fallbackProfile.display_name,
    avatar_url: file.profile?.avatar_url ?? fallbackProfile.avatar_url,
    preferred_language: file.profile?.preferred_language ?? fallbackProfile.preferred_language,
    learning_level: file.profile?.learning_level ?? fallbackProfile.learning_level,
    daily_goal: file.profile?.daily_goal ?? fallbackProfile.daily_goal,
    pronunciation_accent:
      file.profile?.pronunciation_accent ?? fallbackProfile.pronunciation_accent,
  };

  return {
    app: "Divergent",
    backupVersion: SUPPORTED_BACKUP_VERSION,
    exportedAt: file.exportedAt ?? new Date().toISOString(),
    profile,
    data: data as unknown as BackupFile["data"],
  };
}
