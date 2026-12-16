import { describe, expect, it } from "vitest";
import {
  analyzeText,
  countWords,
  isKnownWord,
  splitParagraphs,
  tokenizeText,
} from "@/features/reading/analyze";

describe("tokenizeText", () => {
  it("keeps punctuation attached to word tokens", () => {
    const tokens = tokenizeText("The cat's toy—broken!");
    expect(tokens.filter((token) => token.isWord).map((token) => token.text)).toEqual([
      "The",
      "cat's",
      "toy",
      "broken",
    ]);
    const words = tokens.filter((token) => token.isWord);
    expect(words[1]!.normalized).toBe("cat's");
  });

  it("counts only alphabetic words", () => {
    expect(countWords("One, two; THREE! 42 times?")).toBe(4);
    expect(countWords("")).toBe(0);
  });
});

describe("analyzeText", () => {
  const vocabulary = [{ normalized_word: "the" }, { normalized_word: "cat" }];

  it("computes totals, unique coverage, and reading time", () => {
    const text = "The cat sat on the mat. The cat slept.";
    const analysis = analyzeText(text, vocabulary);
    expect(analysis.totalWords).toBe(9);
    expect(analysis.uniqueWords).toBe(6);
    expect(analysis.knownWords).toBe(2);
    expect(analysis.unknownWords).toBe(4);
    expect(analysis.readingMinutes).toBe(1);
    expect(isKnownWord("cat", analysis)).toBe(true);
    expect(isKnownWord("sat", analysis)).toBe(false);
    expect(isKnownWord(undefined, analysis)).toBe(true);
  });

  it("treats a 400-word text as a two-minute read", () => {
    const text = Array.from({ length: 400 }, () => "word").join(" ");
    const analysis = analyzeText(text, []);
    expect(analysis.totalWords).toBe(400);
    expect(analysis.uniqueWords).toBe(1);
    expect(analysis.readingMinutes).toBe(2);
  });
});

describe("splitParagraphs", () => {
  it("splits on blank lines and trims content", () => {
    const paragraphs = splitParagraphs("First line\r\ncontinues.\n\n  Second  \n\n\nThird");
    expect(paragraphs).toEqual(["First line\ncontinues.", "Second", "Third"]);
  });
});
