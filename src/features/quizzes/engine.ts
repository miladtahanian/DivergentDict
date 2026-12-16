import type { QuizType, VocabularyWord } from "@/types/domain";
import { normalizeWord, pickRandom, shuffle, unique } from "@/lib/utils";

export interface QuizQuestion {
  id: string;
  vocabularyId: string;
  type: QuizType;
  prompt: string;
  statement?: string;
  options: string[];
  correctAnswer: string;
  word: string;
  translation?: string | null;
  definition?: string | null;
  example?: string | null;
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

function translationOptions(word: VocabularyWord, pool: VocabularyWord[]): string[] | null {
  const others = unique(
    pool
      .filter((item) => item.id !== word.id && item.translation)
      .map((item) => item.translation!.trim()),
  ).filter((value) => value && value !== word.translation?.trim());

  if (others.length < 2) return null;
  return shuffle([word.translation!.trim(), ...pickRandom(others, 3)]);
}

function wordOptions(word: VocabularyWord, pool: VocabularyWord[]): string[] | null {
  const others = unique(
    pool.filter((item) => item.id !== word.id).map((item) => item.word),
  );
  if (others.length < 2) return null;
  return shuffle([word.word, ...pickRandom(others, 3)]);
}

function blankExample(example: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${escaped}\\w*\\b`, "gi");
  return pattern.test(example) ? example.replace(pattern, "____") : example;
}

function buildQuestion(
  word: VocabularyWord,
  type: QuizType,
  pool: VocabularyWord[],
): QuizQuestion | null {
  const base = {
    id: crypto.randomUUID(),
    vocabularyId: word.id,
    type,
    word: word.word,
    translation: word.translation,
    definition: firstDefinition(word),
    example: firstExample(word),
  };

  switch (type) {
    case "multiple_choice":
    case "matching": {
      if (!word.translation) return null;
      const options = translationOptions(word, pool);
      if (!options) return null;
      return {
        ...base,
        prompt: word.word,
        options,
        correctAnswer: word.translation,
      };
    }
    case "true_false": {
      const correctDef = firstDefinition(word);
      if (!correctDef) return null;
      const others = pool.filter(
        (item) => item.id !== word.id && firstDefinition(item),
      );
      if (others.length === 0) return null;
      const isTrue = Math.random() > 0.5;
      const statement = isTrue
        ? correctDef
        : firstDefinition(pickRandom(others, 1)[0]!)!;
      return {
        ...base,
        prompt: word.word,
        statement,
        options: ["true", "false"],
        correctAnswer: isTrue ? "true" : "false",
      };
    }
    case "fill_blank": {
      const example = firstExample(word);
      if (!example) return null;
      const options = wordOptions(word, pool);
      if (!options) return null;
      return {
        ...base,
        prompt: blankExample(example, word.word),
        options,
        correctAnswer: word.word,
      };
    }
    case "definition_matching": {
      const definition = firstDefinition(word);
      if (!definition) return null;
      const options = wordOptions(word, pool);
      if (!options) return null;
      return {
        ...base,
        prompt: definition,
        options,
        correctAnswer: word.word,
      };
    }
    case "listening": {
      const options = wordOptions(word, pool);
      if (!options) return null;
      return {
        ...base,
        prompt: "",
        options,
        correctAnswer: word.word,
      };
    }
    case "spelling": {
      return {
        ...base,
        prompt: "",
        options: [],
        correctAnswer: word.word,
      };
    }
    case "synonym": {
      const synonyms = unique(word.synonyms).filter(
        (synonym) => normalizeWord(synonym) !== normalizeWord(word.word),
      );
      if (synonyms.length === 0) return null;
      const correct = synonyms[0]!;
      const others = unique(
        word.antonyms.length > 0 ? word.antonyms : [],
      ).filter((item) => item !== correct);
      const poolWords = pool
        .filter((item) => item.id !== word.id)
        .flatMap((item) => item.synonyms)
        .filter((item) => item && item !== correct);
      const distractors = unique([...others, ...poolWords]).slice(0, 3);
      if (distractors.length < 2) return null;
      return {
        ...base,
        prompt: word.word,
        options: shuffle([correct, ...pickRandom(distractors, 3)]),
        correctAnswer: correct,
      };
    }
    case "antonym": {
      const antonyms = unique(word.antonyms).filter(
        (antonym) => normalizeWord(antonym) !== normalizeWord(word.word),
      );
      if (antonyms.length === 0) return null;
      const correct = antonyms[0]!;
      const poolWords = pool
        .filter((item) => item.id !== word.id)
        .flatMap((item) => item.antonyms)
        .filter((item) => item && item !== correct);
      const distractors = unique(poolWords).slice(0, 3);
      if (distractors.length < 2) return null;
      return {
        ...base,
        prompt: word.word,
        options: shuffle([correct, ...pickRandom(distractors, 3)]),
        correctAnswer: correct,
      };
    }
  }
}

export function canBuildType(vocabulary: VocabularyWord[], type: QuizType): boolean {
  return vocabulary.some((word) => buildQuestion(word, type, vocabulary) !== null);
}

export function buildQuestions(
  vocabulary: VocabularyWord[],
  config: {
    types: QuizType[];
    count: number;
    collectionIds?: Set<string>;
  },
): QuizQuestion[] {
  const pool = config.collectionIds
    ? vocabulary.filter((word) => config.collectionIds!.has(word.id))
    : vocabulary;

  const activeTypes = config.types.filter((type) => canBuildType(pool, type));
  if (activeTypes.length === 0) return [];

  const queues = new Map<QuizType, VocabularyWord[]>();
  activeTypes.forEach((type) => {
    queues.set(type, shuffle(pool.filter((word) => buildQuestion(word, type, pool) !== null)));
  });

  const questions: QuizQuestion[] = [];
  let cursor = 0;
  let safety = 0;

  while (questions.length < config.count && safety < config.count * 12) {
    safety += 1;
    const type = activeTypes[cursor % activeTypes.length]!;
    cursor += 1;
    const queue = queues.get(type)!;
    if (queue.length === 0) {
      if ([...queues.values()].every((items) => items.length === 0)) break;
      continue;
    }
    const word = queue.shift()!;
    const question = buildQuestion(word, type, pool);
    if (question) questions.push(question);
  }

  return questions;
}

export function checkAnswer(question: QuizQuestion, answer: string): boolean {
  if (question.type === "spelling") {
    return normalizeWord(answer) === normalizeWord(question.correctAnswer);
  }
  return answer.trim() === question.correctAnswer.trim();
}

export function questionTypesAvailable(vocabulary: VocabularyWord[]): QuizType[] {
  return (
    [
      "multiple_choice",
      "true_false",
      "matching",
      "fill_blank",
      "definition_matching",
      "listening",
      "spelling",
      "synonym",
      "antonym",
    ] as QuizType[]
  ).filter((type) => canBuildType(vocabulary, type));
}
