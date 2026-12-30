"use client";

import { z } from "zod";
import { getLocalDb, CACHE_TTL } from "@/lib/offline/db";
import type { CachedDictionaryEntry } from "@/lib/offline/db";
import type { DictionaryEntry, DictionaryMeaning, Meaning } from "@/types/domain";
import { normalizeWord } from "@/lib/utils";

const phoneticSchema = z
  .object({
    text: z.string().optional(),
    audio: z.string().optional(),
    sourceUrl: z.string().optional(),
  })
  .passthrough();

const definitionSchema = z
  .object({
    definition: z.string(),
    example: z.string().optional(),
    synonyms: z.array(z.string()).optional(),
    antonyms: z.array(z.string()).optional(),
  })
  .passthrough();

const meaningSchema = z
  .object({
    partOfSpeech: z.string(),
    definitions: z.array(definitionSchema).min(1),
    synonyms: z.array(z.string()).optional(),
    antonyms: z.array(z.string()).optional(),
  })
  .passthrough();

const freeDictionarySchema = z
  .array(
    z
      .object({
        word: z.string(),
        phonetic: z.string().optional(),
        phonetics: z.array(phoneticSchema).default([]),
        meanings: z.array(meaningSchema).default([]),
        origin: z.string().optional(),
        sourceUrls: z.array(z.string()).optional(),
      })
      .passthrough(),
  )
  .min(1);

const wikiSchema = z
  .object({
    title: z.string(),
    extract: z.string().optional(),
    type: z.string().optional(),
    content_urls: z
      .object({
        desktop: z.object({ page: z.string().optional() }).optional(),
      })
      .optional(),
  })
  .passthrough();

const datamuseSchema = z.array(
  z
    .object({
      word: z.string(),
      score: z.number().optional(),
    })
    .passthrough(),
);

const mwCollegiateSchema = z
  .object({
    hwi: z
      .object({
        hw: z.string(),
        prs: z
          .array(
            z
              .object({
                mw: z.string().optional(),
                sound: z
                  .object({ audio: z.string().optional() })
                  .passthrough()
                  .optional(),
              })
              .passthrough(),
          )
          .optional(),
      })
      .passthrough(),
    fl: z.string().optional(),
    shortdef: z.array(z.string()).optional(),
    et: z.array(z.array(z.unknown())).optional(),
  })
  .passthrough();

const mwThesaurusSchema = z
  .object({
    hwi: z.object({ hw: z.string() }).passthrough().optional(),
    fl: z.string().optional(),
    shortdef: z.array(z.string()).optional(),
    meta: z
      .object({
        id: z.string().optional(),
        syns: z.array(z.array(z.string())).optional(),
        ants: z.array(z.array(z.string())).optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

const myMemorySchema = z
  .object({
    responseData: z
      .object({
        translatedText: z.string().optional(),
      })
      .passthrough()
      .optional(),
    responseStatus: z.union([z.number(), z.string()]).optional(),
    quotaFinished: z.boolean().optional(),
  })
  .passthrough();

const wiktionaryTranslationsSchema = z
  .object({
    entries: z
      .array(
        z
          .object({
            senses: z
              .array(
                z
                  .object({
                    translations: z
                      .array(
                        z
                          .object({
                            language: z.object({ code: z.string() }).passthrough(),
                            word: z.string(),
                          })
                          .passthrough(),
                      )
                      .optional(),
                  })
                  .passthrough(),
              )
              .optional(),
          })
          .passthrough(),
      )
      .optional(),
  })
  .passthrough();

const MW_BASE = "https://dictionaryapi.com/api/v3/references";
const MW_COLLEGIATE_KEY = (process.env.NEXT_PUBLIC_MW_COLLEGIATE_KEY ?? "").trim();
const MW_THESAURUS_KEY = (process.env.NEXT_PUBLIC_MW_THESAURUS_KEY ?? "").trim();

const WORD_PATTERN = /^[a-zA-Z][a-zA-Z\s'’-]{0,63}$/;

export type DictionaryErrorCode =
  | "not_found"
  | "timeout"
  | "invalid_response"
  | "rate_limited"
  | "unavailable"
  | "network";

export class DictionaryError extends Error {
  code: DictionaryErrorCode;

  constructor(code: DictionaryErrorCode, message?: string) {
    super(message ?? code);
    this.name = "DictionaryError";
    this.code = code;
  }
}

export interface WordLookupResult {
  entry: DictionaryEntry;
  related: string[];
  wiki: { title: string; extract: string; url: string | null } | null;
  fetchedAt: string;
  cached: boolean;
  stale: boolean;
}

const inflight = new Map<string, Promise<WordLookupResult>>();

async function requestJson(url: string, timeoutMs = 8000, retries = 1): Promise<unknown> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (response.status === 404) throw new DictionaryError("not_found");
      if (response.status === 429) throw new DictionaryError("rate_limited");
      if (!response.ok) throw new DictionaryError("unavailable");

      return (await response.json()) as unknown;
    } catch (error) {
      if (error instanceof DictionaryError && error.code === "not_found") throw error;
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new DictionaryError("network");
  }

  throw lastError instanceof DictionaryError
    ? lastError
    : new DictionaryError("unavailable", undefined);
}

function cleanMwText(text: string): string {
  return text
    .replace(/\{bc\}/g, ": ")
    .replace(
      /\{(?:sx|a_link|d_link|dxt|dx|i_link|mat|ma_link|sup|sub|cx|cath)\b\|([^|}]*)[^}]*\}/g,
      "$1",
    )
    .replace(/\{\/?(?:it|wi|b|sc|sup|sub|em|i)\}/g, "")
    .replace(/\{[^}]*\}/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizePartOfSpeech(value: string | undefined): string {
  const pos = (value ?? "").trim().toLowerCase();
  if (pos === "transitive verb" || pos === "intransitive verb") return "verb";
  return pos;
}

function normalizeMwWord(value: string): string {
  return value.replace(/\*/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function mwAudioUrl(audio: string): string {
  const subdir = audio.startsWith("bix")
    ? "bix"
    : audio.startsWith("gg")
      ? "gg"
      : audio.charAt(0);
  return `https://media.merriam-webster.com/audio/prons/en/us/mp3/${subdir}/${audio}.mp3`;
}

function parseMwObjects<T extends z.ZodTypeAny>(payload: unknown, schema: T): z.infer<T>[] {
  if (!Array.isArray(payload)) return [];
  const result: z.infer<T>[] = [];
  for (const item of payload) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const parsed = schema.safeParse(item);
    if (parsed.success) result.push(parsed.data);
  }
  return result;
}

function flattenGroups(groups: string[][] | undefined): string[] {
  if (!groups) return [];
  return Array.from(new Set(groups.flat().map((word) => word.trim()).filter(Boolean)));
}

function mergeMeaning(
  meanings: DictionaryMeaning[],
  partOfSpeech: string,
  options: { definitions?: string[]; synonyms?: string[]; antonyms?: string[] },
): void {
  const pos = normalizePartOfSpeech(partOfSpeech) || "other";
  const definitions = (options.definitions ?? []).map(cleanMwText).filter(Boolean);
  const synonyms = options.synonyms ?? [];
  const antonyms = options.antonyms ?? [];

  let meaning = meanings.find((item) => item.partOfSpeech.toLowerCase() === pos);
  if (!meaning) {
    if (definitions.length === 0) return;
    meaning = { partOfSpeech: pos, definitions: [], synonyms: [], antonyms: [] };
    meanings.push(meaning);
  }

  for (const definition of definitions) {
    if (!meaning.definitions.some((item) => item.definition === definition)) {
      meaning.definitions.push({ definition, synonyms: [], antonyms: [], });
    }
  }
  meaning.synonyms = Array.from(new Set([...(meaning.synonyms ?? []), ...synonyms]));
  meaning.antonyms = Array.from(new Set([...(meaning.antonyms ?? []), ...antonyms]));
}

/**
 * Merriam-Webster Collegiate Dictionary (priority source for definitions).
 * Returns null when the key is missing, the word is unknown or the API fails.
 */
async function fetchMwCollegiate(word: string): Promise<DictionaryEntry | null> {
  if (!MW_COLLEGIATE_KEY) return null;
  try {
    const payload = await requestJson(
      `${MW_BASE}/collegiate/json/${encodeURIComponent(word)}?key=${encodeURIComponent(MW_COLLEGIATE_KEY)}`,
    );
    const needle = word.toLowerCase();
    const entries = parseMwObjects(payload, mwCollegiateSchema).filter(
      (item) => normalizeMwWord(item.hwi.hw) === needle,
    );
    if (entries.length === 0) return null;

    const meanings: DictionaryMeaning[] = [];
    const phonetics: DictionaryEntry["phonetics"] = [];
    let phonetic: string | undefined;
    let origin: string | undefined;
    const displayWord = entries[0]!.hwi.hw.replace(/\*/g, "").replace(/\s+/g, " ").trim() || word;

    for (const item of entries) {
      for (const pr of item.hwi.prs ?? []) {
        const audio = pr.sound?.audio ? mwAudioUrl(pr.sound.audio) : undefined;
        if (pr.mw) {
          if (!phonetic) phonetic = pr.mw;
          phonetics.push({ text: pr.mw, audio });
        } else if (audio) {
          phonetics.push({ audio });
        }
      }

      if (!origin && item.et) {
        const text = item.et
          .filter((pair) => pair[0] === "text" && typeof pair[1] === "string")
          .map((pair) => cleanMwText(pair[1] as string))
          .filter(Boolean)
          .join(" ");
        if (text) origin = text;
      }

      mergeMeaning(meanings, item.fl ?? "", {
        definitions: item.shortdef ?? [],
      });
    }

    if (meanings.length === 0) return null;

    return {
      word: displayWord,
      phonetic,
      phonetics,
      meanings,
      origin,
      sourceUrls: [`https://www.merriam-webster.com/dictionary/${encodeURIComponent(word)}`],
    };
  } catch {
    return null;
  }
}

/**
 * Merriam-Webster Thesaurus (priority source for synonyms/antonyms).
 * Returns per-part-of-speech synonym groups for the exact word.
 */
async function fetchMwThesaurus(
  word: string,
): Promise<{ partOfSpeech: string; definitions: string[]; synonyms: string[]; antonyms: string[] }[]> {
  if (!MW_THESAURUS_KEY) return [];
  try {
    const payload = await requestJson(
      `${MW_BASE}/thesaurus/json/${encodeURIComponent(word)}?key=${encodeURIComponent(MW_THESAURUS_KEY)}`,
    );
    const needle = word.toLowerCase();
    const entries = parseMwObjects(payload, mwThesaurusSchema).filter((item) => {
      const headword = item.hwi?.hw ?? item.meta?.id ?? "";
      return normalizeMwWord(headword) === needle;
    });

    return entries.map((item) => ({
      partOfSpeech: item.fl ?? "",
      definitions: item.shortdef ?? [],
      synonyms: flattenGroups(item.meta?.syns),
      antonyms: flattenGroups(item.meta?.ants),
    }));
  } catch {
    return [];
  }
}

/**
 * Merriam-Webster first (collegiate definitions + thesaurus synonyms),
 * then the free dictionary as fallback.
 */
async function fetchMerriamWebster(word: string): Promise<DictionaryEntry | null> {
  if (!MW_COLLEGIATE_KEY && !MW_THESAURUS_KEY) return null;

  const [collegiate, thesaurus] = await Promise.all([
    fetchMwCollegiate(word),
    fetchMwThesaurus(word),
  ]);

  if (!collegiate && thesaurus.length === 0) return null;

  const entry: DictionaryEntry = collegiate ?? {
    word,
    phonetics: [],
    meanings: [],
    sourceUrls: [],
  };

  for (const group of thesaurus) {
    mergeMeaning(entry.meanings, group.partOfSpeech, {
      definitions: group.definitions,
      synonyms: group.synonyms,
      antonyms: group.antonyms,
    });
  }

  if (entry.meanings.length === 0) return null;

  if (!collegiate) {
    entry.sourceUrls = [`https://www.merriam-webster.com/thesaurus/${encodeURIComponent(word)}`];
  }
  return entry;
}

const PERSIAN_SCRIPT = /[\u0600-\u06FF]/;
const TRANSLATION_WARNING = /MYMEMORY WARNING|NO QUERY SPECIFIED|PLEASE SELECT TWO DISTINCT LANGUAGES|QUERY LENGTH LIMIT/i;

function tidyTranslation(text: string): string {
  return text
    .replace(/^[\.\s,;:!?\-–—]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * MyMemory translation memory: free, no key, CORS enabled (en → fa).
 */
async function fetchMyMemoryPersian(word: string): Promise<string | null> {
  try {
    const response = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=${encodeURIComponent("en|fa")}`,
      { headers: { Accept: "application/json" } },
    );
    if (!response.ok) return null;
    const parsed = myMemorySchema.safeParse(await response.json());
    if (!parsed.success) return null;
    const status = Number(parsed.data.responseStatus ?? 0);
    if (status !== 200 || parsed.data.quotaFinished) return null;
    const raw = parsed.data.responseData?.translatedText ?? "";
    if (!raw || TRANSLATION_WARNING.test(raw)) return null;
    const text = tidyTranslation(raw);
    if (!text || !PERSIAN_SCRIPT.test(text)) return null;
    return text;
  } catch {
    return null;
  }
}

/**
 * Wiktionary translations through freedictionaryapi.com: free, no key, CORS enabled.
 * Used as a fallback when MyMemory gives no Persian result.
 */
async function fetchWiktionaryPersian(word: string): Promise<string | null> {
  try {
    const response = await fetch(
      `https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(word)}?translations=true`,
      { headers: { Accept: "application/json" } },
    );
    if (!response.ok) return null;
    const parsed = wiktionaryTranslationsSchema.safeParse(await response.json());
    if (!parsed.success) return null;
    const words: string[] = [];
    for (const entry of parsed.data.entries ?? []) {
      for (const sense of entry.senses ?? []) {
        for (const item of sense.translations ?? []) {
          if (item.language.code === "fa" && PERSIAN_SCRIPT.test(item.word)) {
            const cleaned = tidyTranslation(item.word);
            if (cleaned && !words.includes(cleaned)) words.push(cleaned);
          }
        }
      }
    }
    return words.length > 0 ? words.slice(0, 3).join("، ") : null;
  } catch {
    return null;
  }
}

async function fetchPersianTranslation(word: string): Promise<string | null> {
  const fromMyMemory = await fetchMyMemoryPersian(word);
  if (fromMyMemory) return fromMyMemory;
  return fetchWiktionaryPersian(word);
}

async function fetchFreeDictionary(word: string): Promise<DictionaryEntry> {
  const payload = await requestJson(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
  );
  const parsed = freeDictionarySchema.safeParse(payload);
  if (!parsed.success) {
    throw new DictionaryError("invalid_response");
  }

  const first = parsed.data[0]!;
  const phonetic =
    first.phonetic ?? first.phonetics.find((item) => item.text)?.text ?? undefined;

  return {
    word: first.word,
    phonetic,
    phonetics: first.phonetics,
    meanings: mapMeanings(first.meanings),
    origin: first.origin,
    sourceUrls: first.sourceUrls,
  };
}

async function fetchDictionaryEntry(word: string): Promise<DictionaryEntry> {
  const mwEntry = await fetchMerriamWebster(word);
  if (mwEntry) return mwEntry;
  return fetchFreeDictionary(word);
}

function mapMeanings(meanings: z.infer<typeof freeDictionarySchema>[number]["meanings"]): Meaning[] {
  return meanings.map((meaning) => {
    const synonyms = meaning.synonyms ?? [];
    const antonyms = meaning.antonyms ?? [];
    return {
      partOfSpeech: meaning.partOfSpeech,
      synonyms,
      antonyms,
      definitions: meaning.definitions.map((definition) => ({
        definition: definition.definition,
        example: definition.example,
        synonyms: definition.synonyms ?? [],
        antonyms: definition.antonyms ?? [],
      })),
    };
  });
}

type DatamuseMode = "suggest" | "related" | "synonym" | "antonym";

/**
 * Datamuse supports CORS, so the static build (GitHub Pages) calls it directly
 * from the browser. The free tier works without an API key.
 */
async function fetchDatamuse(mode: DatamuseMode, query: string): Promise<string[]> {
  const params = new URLSearchParams();
  let endpoint: string;
  if (mode === "suggest") {
    params.set("s", query);
    params.set("max", "8");
    endpoint = "https://api.datamuse.com/sug";
  } else {
    const relation = { related: "rel_trg", synonym: "rel_syn", antonym: "rel_ant" } as const;
    params.set(relation[mode], query);
    params.set("max", "16");
    endpoint = "https://api.datamuse.com/words";
  }

  try {
    const response = await fetch(`${endpoint}?${params.toString()}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return [];
    const parsed = datamuseSchema.safeParse(await response.json());
    if (!parsed.success) return [];
    return Array.from(new Set(parsed.data.map((item) => item.word)));
  } catch {
    return [];
  }
}

async function fetchRelated(
  word: string,
  mode: "related" | "synonym" | "antonym",
): Promise<string[]> {
  return fetchDatamuse(mode, word);
}

async function fetchWiki(word: string): Promise<WordLookupResult["wiki"]> {
  try {
    const response = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(word)}?redirect=true`,
      { headers: { Accept: "application/json" } },
    );
    if (!response.ok) return null;
    const parsed = wikiSchema.safeParse(await response.json());
    if (!parsed.success || !parsed.data.extract) return null;
    if (parsed.data.type === "disambiguation") return null;
    return {
      title: parsed.data.title,
      extract: parsed.data.extract,
      url: parsed.data.content_urls?.desktop?.page ?? null,
    };
  } catch {
    return null;
  }
}

export async function lookupWord(
  rawWord: string,
  options: { forceRefresh?: boolean } = {},
): Promise<WordLookupResult> {
  const word = normalizeWord(rawWord);
  if (!word || !WORD_PATTERN.test(word)) {
    throw new DictionaryError("not_found");
  }

  const dedupeKey = `${word}:${options.forceRefresh ? "refresh" : "normal"}`;
  const pending = inflight.get(dedupeKey);
  if (pending) return pending;

  const task = (async (): Promise<WordLookupResult> => {
    const db = getLocalDb();
    let cached: CachedDictionaryEntry | undefined = undefined;

    try {
      cached = await db.dictionary.get(word);
    } catch {
      cached = undefined;
    }

    const isFresh =
      cached && Date.now() - new Date(cached.fetchedAt).getTime() < CACHE_TTL.dictionary;

    if (cached && isFresh && !options.forceRefresh) {
      return {
        entry: cached.entry,
        related: cached.related,
        wiki: cached.wiki,
        fetchedAt: cached.fetchedAt,
        cached: true,
        stale: false,
      };
    }

    try {
      const [rawEntry, relatedRaw, wiki, translation] = await Promise.all([
        fetchDictionaryEntry(word),
        fetchRelated(word, "related"),
        fetchWiki(word),
        fetchPersianTranslation(word),
      ]);

      const entry: DictionaryEntry =
        translation && !rawEntry.translation
          ? { ...rawEntry, translation }
          : rawEntry;

      const related =
        relatedRaw.length > 0
          ? relatedRaw
          : Array.from(
              new Set(entry.meanings.flatMap((meaning) => meaning.synonyms ?? [])),
            ).slice(0, 16);

      const fetchedAt = new Date().toISOString();
      try {
        await db.dictionary.put({
          word,
          entry,
          related,
          wiki,
          fetchedAt,
        });
      } catch {
        // caching is best-effort
      }

      return { entry, related, wiki, fetchedAt, cached: false, stale: false };
    } catch (error) {
      if (cached) {
        return {
          entry: cached.entry,
          related: cached.related,
          wiki: cached.wiki,
          fetchedAt: cached.fetchedAt,
          cached: true,
          stale: true,
        };
      }
      throw error instanceof DictionaryError
        ? error
        : new DictionaryError("unavailable");
    }
  })().finally(() => inflight.delete(dedupeKey));

  inflight.set(dedupeKey, task);
  return task;
}

export async function fetchSuggestions(query: string): Promise<string[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const words = await fetchDatamuse("suggest", q);
  return words.slice(0, 8);
}

export async function getCachedDictionaryEntry(word: string) {
  try {
    return await getLocalDb().dictionary.get(normalizeWord(word));
  } catch {
    return undefined;
  }
}
