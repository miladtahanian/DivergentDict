import type { DictionaryEntry, Meaning, VocabularyWord } from "@/types/domain";
import { normalizeWord, unique } from "@/lib/utils";

export interface BuildWordInput {
  entry: DictionaryEntry;
  userId: string;
  translation?: string | null;
  notes?: string | null;
  tags?: string[];
}

export function meaningsFromEntry(entry: DictionaryEntry): Meaning[] {
  return entry.meanings.map((meaning) => ({
    partOfSpeech: meaning.partOfSpeech,
    synonyms: meaning.synonyms ?? [],
    antonyms: meaning.antonyms ?? [],
    definitions: meaning.definitions.map((definition) => ({
      definition: definition.definition,
      example: definition.example,
      synonyms: definition.synonyms ?? [],
      antonyms: definition.antonyms ?? [],
    })),
  }));
}

export function buildWordFromEntry({
  entry,
  userId,
  translation,
  notes,
  tags = [],
}: BuildWordInput): VocabularyWord {
  const now = new Date().toISOString();
  const meanings = meaningsFromEntry(entry);
  const examples = unique(
    meanings.flatMap((meaning) =>
      meaning.definitions.map((definition) => definition.example).filter(Boolean) as string[],
    ),
  ).slice(0, 8);
  const synonyms = unique(meanings.flatMap((meaning) => meaning.synonyms)).slice(0, 24);
  const antonyms = unique(meanings.flatMap((meaning) => meaning.antonyms)).slice(0, 24);

  return {
    id: crypto.randomUUID(),
    user_id: userId,
    word: entry.word,
    normalized_word: normalizeWord(entry.word),
    phonetic: entry.phonetic ?? null,
    meanings,
    translation: translation?.trim() || null,
    personal_notes: notes?.trim() || null,
    examples,
    synonyms,
    antonyms,
    tags: unique(tags.map((tag) => tag.trim()).filter(Boolean)),
    status: "new",
    difficulty: 3,
    mastery_level: 0,
    ease_factor: 2.5,
    interval_days: 0,
    repetitions: 0,
    created_at: now,
    updated_at: now,
    last_reviewed_at: null,
    next_review_at: null,
  };
}

export function buildManualWord({
  userId,
  word,
  translation,
  phonetic,
  notes,
  examples = [],
  tags = [],
  status = "new",
  difficulty = 3,
}: {
  userId: string;
  word: string;
  translation?: string | null;
  phonetic?: string | null;
  notes?: string | null;
  examples?: string[];
  tags?: string[];
  status?: VocabularyWord["status"];
  difficulty?: number;
}): VocabularyWord {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    user_id: userId,
    word: word.trim(),
    normalized_word: normalizeWord(word),
    phonetic: phonetic?.trim() || null,
    meanings: [],
    translation: translation?.trim() || null,
    personal_notes: notes?.trim() || null,
    examples: unique(examples.map((example) => example.trim()).filter(Boolean)),
    synonyms: [],
    antonyms: [],
    tags: unique(tags.map((tag) => tag.trim()).filter(Boolean)),
    status,
    difficulty,
    mastery_level: 0,
    ease_factor: 2.5,
    interval_days: 0,
    repetitions: 0,
    created_at: now,
    updated_at: now,
    last_reviewed_at: null,
    next_review_at: null,
  };
}

export function mergeEntryIntoWord(
  word: VocabularyWord,
  entry: DictionaryEntry,
): VocabularyWord {
  const meanings = meaningsFromEntry(entry);
  const examples = unique([
    ...word.examples,
    ...meanings.flatMap((meaning) =>
      meaning.definitions.map((definition) => definition.example).filter(Boolean) as string[],
    ),
  ]).slice(0, 12);

  return {
    ...word,
    word: entry.word,
    normalized_word: normalizeWord(entry.word),
    phonetic: entry.phonetic ?? word.phonetic,
    meanings: word.meanings.length > 0 ? word.meanings : meanings,
    examples,
    synonyms: unique([...word.synonyms, ...meanings.flatMap((meaning) => meaning.synonyms)]),
    antonyms: unique([...word.antonyms, ...meanings.flatMap((meaning) => meaning.antonyms)]),
    updated_at: new Date().toISOString(),
  };
}
