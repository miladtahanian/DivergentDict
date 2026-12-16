import { normalizeWord } from "@/lib/utils";
import type { VocabularyWord } from "@/types/domain";

export interface TextToken {
  text: string;
  isWord: boolean;
  normalized?: string;
}

const TOKEN_PATTERN = /[A-Za-z]+(?:['’\-][A-Za-z]+)*|[^A-Za-z]+/g;

export function tokenizeText(text: string): TextToken[] {
  const tokens: TextToken[] = [];
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const value = match[0];
    if (!value) continue;
    const isWord = /^[A-Za-z]/.test(value);
    tokens.push({
      text: value,
      isWord,
      normalized: isWord ? normalizeWord(value) : undefined,
    });
  }
  return tokens;
}

export function countWords(text: string): number {
  return (text.match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g) ?? []).length;
}

export interface TextAnalysis {
  totalWords: number;
  uniqueWords: number;
  knownWords: number;
  unknownWords: number;
  readingMinutes: number;
  tokens: TextToken[];
  uniqueKnown: Set<string>;
}

export function analyzeText(
  text: string,
  vocabulary: Pick<VocabularyWord, "normalized_word">[],
): TextAnalysis {
  const known = new Set(vocabulary.map((word) => word.normalized_word));
  const tokens = tokenizeText(text);
  const unique = new Set<string>();
  const uniqueKnown = new Set<string>();

  tokens.forEach((token) => {
    if (!token.isWord || !token.normalized) return;
    unique.add(token.normalized);
    if (known.has(token.normalized)) uniqueKnown.add(token.normalized);
  });

  const totalWords = tokens.filter((token) => token.isWord).length;

  return {
    totalWords,
    uniqueWords: unique.size,
    knownWords: uniqueKnown.size,
    unknownWords: Math.max(0, unique.size - uniqueKnown.size),
    readingMinutes: Math.max(1, Math.round(totalWords / 200)),
    tokens,
    uniqueKnown,
  };
}

export function splitParagraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function isKnownWord(
  normalized: string | undefined,
  analysis: TextAnalysis,
): boolean {
  if (!normalized) return true;
  return analysis.uniqueKnown.has(normalized);
}
