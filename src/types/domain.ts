export type LearningLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type InterfaceLanguage = "fa" | "en";
export type PronunciationAccent = "us" | "uk";
export type ThemePreference = "light" | "dark" | "system";

export type VocabularyStatus = "new" | "learning" | "reviewing" | "familiar" | "mastered";

export type CardType =
  | "en_fa"
  | "fa_en"
  | "word_definition"
  | "word_example"
  | "audio_word"
  | "fill_blank";

export type QuizType =
  | "multiple_choice"
  | "true_false"
  | "matching"
  | "fill_blank"
  | "definition_matching"
  | "listening"
  | "spelling"
  | "synonym"
  | "antonym";

export type ActivityType =
  | "word_added"
  | "review"
  | "quiz"
  | "flashcard"
  | "reading"
  | "writing"
  | "study";

export type SrsRating = 1 | 3 | 4 | 5;

export interface Definition {
  definition: string;
  example?: string;
  synonyms: string[];
  antonyms: string[];
}

export interface Meaning {
  partOfSpeech: string;
  definitions: Definition[];
  synonyms: string[];
  antonyms: string[];
}

export interface DictionaryPhonetic {
  text?: string;
  audio?: string;
  sourceUrl?: string;
}

export interface DictionaryDefinition {
  definition: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}

export interface DictionaryMeaning {
  partOfSpeech: string;
  definitions: DictionaryDefinition[];
  synonyms?: string[];
  antonyms?: string[];
}

export interface DictionaryEntry {
  word: string;
  phonetic?: string;
  phonetics: DictionaryPhonetic[];
  meanings: DictionaryMeaning[];
  /** Persian translation fetched from a free en→fa source, when available. */
  translation?: string;
  origin?: string;
  sourceUrls?: string[];
}

export interface UserProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  preferred_language: InterfaceLanguage;
  learning_level: LearningLevel;
  daily_goal: number;
  pronunciation_accent: PronunciationAccent;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  user_id: string;
  theme: ThemePreference;
  speech_rate: number;
  search_history_enabled: boolean;
  notifications_enabled: boolean;
  last_backup_at: string | null;
  updated_at: string;
}

export interface VocabularyWord {
  id: string;
  user_id: string;
  word: string;
  normalized_word: string;
  phonetic: string | null;
  meanings: Meaning[];
  translation: string | null;
  personal_notes: string | null;
  examples: string[];
  synonyms: string[];
  antonyms: string[];
  tags: string[];
  status: VocabularyStatus;
  difficulty: number;
  mastery_level: number;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  created_at: string;
  updated_at: string;
  last_reviewed_at: string | null;
  next_review_at: string | null;
}

export interface Collection {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  icon: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface CollectionWord {
  id: string;
  user_id: string;
  collection_id: string;
  vocabulary_id: string;
  created_at: string;
}

export interface Flashcard {
  id: string;
  user_id: string;
  vocabulary_id: string;
  card_type: CardType;
  front: string;
  back: string;
  created_at: string;
}

export interface ReviewRecord {
  id: string;
  user_id: string;
  vocabulary_id: string;
  quality: SrsRating;
  reviewed_at: string;
  next_review_at: string;
  interval_days: number;
  ease_factor: number;
  repetitions: number;
}

export interface QuizConfig {
  types: QuizType[];
  count: number;
  collectionId: string | null;
  timed: boolean;
  difficulty: number | null;
}

export interface QuizSession {
  id: string;
  user_id: string;
  quiz_type: string;
  config: QuizConfig;
  question_count: number;
  correct_count: number;
  duration_seconds: number;
  completed_at: string;
  created_at: string;
}

export interface QuizAnswer {
  id: string;
  user_id: string;
  session_id: string;
  vocabulary_id: string | null;
  question_type: QuizType;
  prompt: string;
  user_answer: string;
  correct_answer: string;
  is_correct: boolean;
  created_at: string;
}

export interface LearningActivity {
  id: string;
  user_id: string;
  activity_type: ActivityType;
  activity_date: string;
  count: number;
  study_seconds: number;
  created_at: string;
}

export interface DailyGoal {
  id: string;
  user_id: string;
  goal_date: string;
  goal_words: number;
  new_words: number;
  reviewed_words: number;
  study_seconds: number;
  created_at: string;
  updated_at: string;
}

export interface ReadingDocument {
  id: string;
  user_id: string;
  title: string;
  content: string;
  word_count: number;
  unique_word_count: number;
  unknown_word_count: number;
  created_at: string;
  updated_at: string;
}

export interface WritingDocument {
  id: string;
  user_id: string;
  title: string;
  content: string;
  word_count: number;
  created_at: string;
  updated_at: string;
}

export interface SearchHistoryEntry {
  id: string;
  userId: string;
  query: string;
  normalizedQuery: string;
  status: "found" | "not_found" | "error";
  count: number;
  searchedAt: string;
}

export type BackupRecord<T extends { user_id: string }> = Omit<T, "user_id"> & {
  user_id?: string;
};

export interface BackupData {
  vocabulary: BackupRecord<VocabularyWord>[];
  collections: BackupRecord<Collection>[];
  collectionWords: BackupRecord<CollectionWord>[];
  flashcards: BackupRecord<Flashcard>[];
  reviewRecords: BackupRecord<ReviewRecord>[];
  quizSessions: BackupRecord<QuizSession>[];
  quizAnswers: BackupRecord<QuizAnswer>[];
  learningActivity: BackupRecord<LearningActivity>[];
  readingDocuments: BackupRecord<ReadingDocument>[];
  writingDocuments: BackupRecord<WritingDocument>[];
  settings: BackupRecord<UserSettings> | null;
}

export interface BackupFile {
  app: "Divergent";
  backupVersion: number;
  exportedAt: string;
  profile: Pick<
    UserProfile,
    | "display_name"
    | "avatar_url"
    | "preferred_language"
    | "learning_level"
    | "daily_goal"
    | "pronunciation_accent"
  >;
  data: BackupData;
}

export type BackupMode = "merge" | "replace";

export interface ImportSummary {
  imported: Partial<Record<keyof BackupData, number>>;
  skipped: number;
  failed: number;
}

export interface SrsResult {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
  status: VocabularyStatus;
  masteryLevel: number;
}

export interface DashboardStats {
  total: number;
  mastered: number;
  learning: number;
  newWords: number;
  due: number;
  streak: number;
  studySeconds: number;
  averageQuizScore: number;
  reviewsToday: number;
  newToday: number;
  reviewAccuracy: number;
  quizSessions: number;
}
