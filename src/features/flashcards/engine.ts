import type { CardType, VocabularyWord } from "@/types/domain";
import { shuffle as shuffleArray } from "@/lib/utils";

export interface StudyCard {
  id: string;
  word: VocabularyWord;
  cardType: CardType;
  front: string;
  back: string;
}

function firstDefinition(word: VocabularyWord): string | null {
  return word.meanings[0]?.definitions[0]?.definition ?? null;
}

function firstExample(word: VocabularyWord): string | null {
  if (word.examples[0]) return word.examples[0];
  for (const meaning of word.meanings) {
    for (const definition of meaning.definitions) {
      if (definition.example) return definition.example;
    }
  }
  return null;
}

export function cardIsAvailable(word: VocabularyWord, cardType: CardType): boolean {
  switch (cardType) {
    case "en_fa":
    case "fa_en":
      return Boolean(word.translation?.trim());
    case "word_definition":
      return Boolean(firstDefinition(word));
    case "word_example":
    case "fill_blank":
      return Boolean(firstExample(word));
    case "audio_word":
      return Boolean(word.word);
  }
}

function blankWord(example: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${escaped}\\w*\\b`, "gi");
  if (pattern.test(example)) return example.replace(pattern, "____");
  return `${example}`;
}

export function buildCard(word: VocabularyWord, cardType: CardType): StudyCard | null {
  if (!cardIsAvailable(word, cardType)) return null;

  const base = {
    id: `${word.id}:${cardType}`,
    word,
    cardType,
  };

  switch (cardType) {
    case "en_fa":
      return { ...base, front: word.word, back: word.translation ?? "" };
    case "fa_en":
      return { ...base, front: word.translation ?? "", back: word.word };
    case "word_definition":
      return { ...base, front: word.word, back: firstDefinition(word) ?? "" };
    case "word_example":
      return { ...base, front: word.word, back: firstExample(word) ?? "" };
    case "audio_word":
      return { ...base, front: word.word, back: word.word };
    case "fill_blank": {
      const example = firstExample(word) ?? "";
      return { ...base, front: blankWord(example, word.word), back: word.word };
    }
  }
}

export function generateStudyCards(
  vocabulary: VocabularyWord[],
  cardType: CardType,
  options: { count?: number; shuffle?: boolean; collectionIds?: Set<string> } = {},
): StudyCard[] {
  const pool = options.collectionIds
    ? vocabulary.filter((word) => options.collectionIds!.has(word.id))
    : vocabulary;

  const cards = pool
    .map((word) => buildCard(word, cardType))
    .filter((card): card is StudyCard => Boolean(card));

  const ordered = options.shuffle === false ? cards : shuffleArray(cards);
  return options.count ? ordered.slice(0, options.count) : ordered;
}

export function availableCount(vocabulary: VocabularyWord[], cardType: CardType): number {
  return vocabulary.filter((word) => cardIsAvailable(word, cardType)).length;
}
