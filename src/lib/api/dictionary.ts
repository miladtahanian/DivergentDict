"use client";

import { z } from "zod";
import { getLocalDb, CACHE_TTL } from "@/lib/offline/db";
import type { CachedDictionaryEntry } from "@/lib/offline/db";
import type { DictionaryEntry, Meaning } from "@/types/domain";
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
      const [dictionaryPayload, related, wiki] = await Promise.all([
        requestJson(
          `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
        ),
        fetchRelated(word, "related"),
        fetchWiki(word),
      ]);

      const parsed = freeDictionarySchema.safeParse(dictionaryPayload);
      if (!parsed.success) {
        throw new DictionaryError("invalid_response");
      }

      const first = parsed.data[0]!;
      const phonetic =
        first.phonetic ??
        first.phonetics.find((item) => item.text)?.text ??
        undefined;

      const entry: DictionaryEntry = {
        word: first.word,
        phonetic,
        phonetics: first.phonetics,
        meanings: mapMeanings(first.meanings),
        origin: first.origin,
        sourceUrls: first.sourceUrls,
      };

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
