import type {
  CardType,
  LearningLevel,
  QuizType,
  VocabularyStatus,
} from "@/types/domain";

export const LEARNING_LEVELS: LearningLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const VOCABULARY_STATUSES: VocabularyStatus[] = [
  "new",
  "learning",
  "reviewing",
  "familiar",
  "mastered",
];

export const STATUS_LABEL_KEY: Record<VocabularyStatus, string> = {
  new: "status.new",
  learning: "status.learning",
  reviewing: "status.reviewing",
  familiar: "status.familiar",
  mastered: "status.mastered",
};

export const CARD_TYPES: { value: CardType; labelKey: string }[] = [
  { value: "en_fa", labelKey: "flashcards.cardTypeEnFa" },
  { value: "fa_en", labelKey: "flashcards.cardTypeFaEn" },
  { value: "word_definition", labelKey: "flashcards.cardTypeWordDefinition" },
  { value: "word_example", labelKey: "flashcards.cardTypeWordExample" },
  { value: "audio_word", labelKey: "flashcards.cardTypeAudioWord" },
  { value: "fill_blank", labelKey: "flashcards.cardTypeFillBlank" },
];

export const QUIZ_TYPES: {
  value: QuizType;
  labelKey: string;
  descKey: string;
  needs: "translation" | "definition" | "example" | "synonym" | "antonym" | "audio";
}[] = [
  { value: "multiple_choice", labelKey: "quizzes.typeMultipleChoice", descKey: "quizzes.typeMultipleChoiceDesc", needs: "translation" },
  { value: "true_false", labelKey: "quizzes.typeTrueFalse", descKey: "quizzes.typeTrueFalseDesc", needs: "definition" },
  { value: "matching", labelKey: "quizzes.typeMatching", descKey: "quizzes.typeMatchingDesc", needs: "translation" },
  { value: "fill_blank", labelKey: "quizzes.typeFillBlank", descKey: "quizzes.typeFillBlankDesc", needs: "example" },
  { value: "definition_matching", labelKey: "quizzes.typeDefinitionMatching", descKey: "quizzes.typeDefinitionMatchingDesc", needs: "definition" },
  { value: "listening", labelKey: "quizzes.typeListening", descKey: "quizzes.typeListeningDesc", needs: "audio" },
  { value: "spelling", labelKey: "quizzes.typeSpelling", descKey: "quizzes.typeSpellingDesc", needs: "audio" },
  { value: "synonym", labelKey: "quizzes.typeSynonym", descKey: "quizzes.typeSynonymDesc", needs: "synonym" },
  { value: "antonym", labelKey: "quizzes.typeAntonym", descKey: "quizzes.typeAntonymDesc", needs: "antonym" },
];

export const COLLECTION_COLORS = [
  "#6558E8",
  "#26A269",
  "#E8A23B",
  "#E35D6A",
  "#3B82F6",
  "#8B5CF6",
  "#0EA5E9",
  "#EC4899",
  "#14B8A6",
  "#64748B",
];

export const COLLECTION_ICONS = [
  "book-open",
  "graduation-cap",
  "briefcase",
  "plane",
  "code",
  "film",
  "flame",
  "globe",
  "sparkles",
  "leaf",
];

export const SPEECH_RATES = [
  { value: 0.75, key: "settings.speechRateSlow" },
  { value: 1, key: "settings.speechRateNormal" },
  { value: 1.25, key: "settings.speechRateFast" },
];

export const DEFAULT_DAILY_GOAL = 10;
export const MAX_DAILY_GOAL = 100;
export const PAGE_SIZES = { vocabulary: 200 } as const;
