import { describe, expect, it } from "vitest";
import {
  CURATED_WORDS,
  curatedWordToEntry,
  isCuratedWord,
  previousWords,
  wordForDate,
} from "@/lib/content/word-of-the-day";

describe("word of the day content", () => {
  it("has enough curated words for a varied editorial cycle", () => {
    expect(CURATED_WORDS.length).toBeGreaterThanOrEqual(30);
    const unique = new Set(CURATED_WORDS.map((item) => item.word.toLowerCase()));
    expect(unique.size).toBe(CURATED_WORDS.length);
  });

  it("keeps every curated entry complete", () => {
    for (const item of CURATED_WORDS) {
      expect(item.word.trim().length).toBeGreaterThan(0);
      expect(item.phonetic.startsWith("/")).toBe(true);
      expect(item.definition.trim().length).toBeGreaterThan(10);
      expect(item.example.trim().length).toBeGreaterThan(10);
      expect(item.translation.trim().length).toBeGreaterThan(0);
      expect(item.difficulty).toBeGreaterThanOrEqual(1);
      expect(item.difficulty).toBeLessThanOrEqual(5);
    }
  });

  it("is deterministic for a given date", () => {
    const first = wordForDate("2026-07-14");
    const second = wordForDate("2026-07-14");
    expect(first.word).toBe(second.word);
    expect(wordForDate("2026-07-15").word).not.toBe(first.word);
  });

  it("lists previous days in reverse chronological order", () => {
    const rows = previousWords(7, new Date("2026-07-14T12:00:00.000Z"));
    expect(rows).toHaveLength(7);
    expect(rows[0]!.dateKey).toBe("2026-07-13");
    expect(new Set(rows.map((row) => row.dateKey)).size).toBe(7);
    expect(rows[0]!.word.word).toBe(wordForDate("2026-07-13").word);
  });

  it("converts curated content into a dictionary entry", () => {
    const item = CURATED_WORDS[0]!;
    const entry = curatedWordToEntry(item);
    expect(entry.word).toBe(item.word);
    expect(entry.meanings[0]!.partOfSpeech).toBe(item.partOfSpeech);
    expect(entry.meanings[0]!.definitions[0]!.definition).toBe(item.definition);
  });

  it("recognizes curated words regardless of case", () => {
    expect(isCuratedWord(CURATED_WORDS[0]!.word.toUpperCase())).toBe(true);
    expect(isCuratedWord("not-a-curated-word")).toBe(false);
  });
});
