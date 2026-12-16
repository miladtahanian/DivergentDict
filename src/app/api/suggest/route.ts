import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/api/rate-limit";

const MODES = ["suggest", "related", "synonym", "antonym"] as const;
type Mode = (typeof MODES)[number];

const datamuseSchema = z.array(
  z
    .object({
      word: z.string(),
      score: z.number().optional(),
    })
    .passthrough(),
);

const cache = new Map<string, { words: string[]; expiresAt: number }>();

function endpointFor(mode: Mode, query: string, key: string | undefined): string {
  const params = new URLSearchParams();
  if (mode === "suggest") {
    params.set("s", query);
    params.set("max", "8");
    if (key) params.set("key", key);
    return `https://api.datamuse.com/sug?${params.toString()}`;
  }

  const relation: Record<Exclude<Mode, "suggest">, string> = {
    related: "rel_trg",
    synonym: "rel_syn",
    antonym: "rel_ant",
  };
  params.set(relation[mode], query);
  params.set("max", "16");
  if (key) params.set("key", key);
  return `https://api.datamuse.com/words?${params.toString()}`;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim();
  const modeParam = searchParams.get("mode") ?? "suggest";
  const mode: Mode = (MODES as readonly string[]).includes(modeParam)
    ? (modeParam as Mode)
    : "suggest";

  if (!query || query.length > 64) {
    return NextResponse.json({ words: [] }, { status: 200 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "local";
  const limitResult = rateLimit(`suggest:${ip}`, 60, 60_000);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { words: [], error: "rate_limited" },
      { status: 429, headers: { "Retry-After": `${limitResult.retryAfter}` } },
    );
  }

  const cacheKey = `${mode}:${query.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(
      { words: cached.words },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  }

  const apiKey = process.env.DATAMUSE_API_KEY;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(endpointFor(mode, query, apiKey), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        { words: [], error: "upstream_unavailable" },
        { status: 200, headers: { "Cache-Control": "no-store" } },
      );
    }

    const parsed = datamuseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return NextResponse.json({ words: [], error: "invalid_response" }, { status: 200 });
    }

    const words = Array.from(new Set(parsed.data.map((item) => item.word))).slice(0, 16);
    cache.set(cacheKey, { words, expiresAt: Date.now() + 86_400_000 });
    if (cache.size > 500) {
      const firstKey = cache.keys().next().value;
      if (firstKey) cache.delete(firstKey);
    }

    return NextResponse.json(
      { words },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch {
    return NextResponse.json({ words: [], error: "timeout" }, { status: 200 });
  } finally {
    clearTimeout(timeout);
  }
}
