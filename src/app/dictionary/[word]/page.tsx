"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookmarkPlus,
  Check,
  Copy,
  FolderPlus,
  Globe2,
  Layers,
  Link2,
  Loader2,
  Pencil,
  Quote,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { useOptionalSession } from "@/components/providers/session-provider";
import { GUEST_USER_ID } from "@/lib/guest";
import { WordSearch } from "@/components/dictionary/word-search";
import { Pronunciation } from "@/components/dictionary/pronunciation";
import { SaveWordDialog } from "@/components/dictionary/save-word-dialog";
import { AddToCollectionDialog } from "@/components/dictionary/add-to-collection-dialog";
import { useVocabulary } from "@/features/vocabulary/api";
import { DictionaryError, lookupWord } from "@/lib/api/dictionary";
import { addSearchHistory } from "@/lib/offline/cache";
import { normalizeWord } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const KNOWN_POS = new Set([
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "preposition",
  "conjunction",
  "interjection",
  "determiner",
  "auxiliary verb",
]);

function PartOfSpeech({ value }: { value: string }) {
  const t = useTranslations("pos");
  const key = KNOWN_POS.has(value.toLowerCase()) ? value.toLowerCase() : null;
  return (
    <Badge variant="secondary" className="font-normal">
      {key ? t(key === "auxiliary verb" ? "auxiliary" : (key as never)) : value}
    </Badge>
  );
}

function WordSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-52 w-full" />
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Skeleton className="h-96" />
        <div className="space-y-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-48" />
        </div>
      </div>
    </div>
  );
}

export default function WordPage() {
  const params = useParams<{ word: string }>();
  const router = useRouter();
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const session = useOptionalSession();
  const isGuest = !session;
  const userId = session?.userId ?? GUEST_USER_ID;
  const searchHistoryEnabled = session?.settings.search_history_enabled ?? true;
  const rawWord = params?.word ? decodeURIComponent(params.word) : "";
  const word = normalizeWord(rawWord);
  const loginHref = `/login?next=${encodeURIComponent(`/dictionary/${encodeURIComponent(word)}`)}`;

  const query = useQuery({
    queryKey: ["dictionary", word],
    queryFn: () => lookupWord(word),
    enabled: Boolean(word),
    retry: (count, error) => {
      if (error instanceof DictionaryError && error.code === "not_found") return false;
      return count < 1;
    },
    staleTime: 1000 * 60 * 10,
  });

  const vocabularyQuery = useVocabulary({ enabled: Boolean(session) });
  const saved = useMemo(
    () =>
      (vocabularyQuery.data ?? []).find(
        (item) => item.normalized_word === normalizeWord(query.data?.entry.word ?? word),
      ) ?? null,
    [vocabularyQuery.data, query.data?.entry.word, word],
  );

  const [saveOpen, setSaveOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const historyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!word) return;
    const key = `${word}:${query.status}`;
    if (historyRef.current === key) return;

    if (query.data) {
      historyRef.current = key;
      if (searchHistoryEnabled) void addSearchHistory(userId, word, "found");
      return;
    }

    if (query.error) {
      historyRef.current = key;
      if (searchHistoryEnabled) {
        const code = query.error instanceof DictionaryError ? query.error.code : "unavailable";
        void addSearchHistory(userId, word, code === "not_found" ? "not_found" : "error");
      }
    }
  }, [word, query.data, query.error, query.status, searchHistoryEnabled, userId]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("dictionary.linkCopied"));
    } catch {
      toast.error(t("common.error"));
    }
  };

  if (!word) {
    router.replace("/dictionary");
    return null;
  }

  if (query.isLoading) {
    return (
      <div className="space-y-5 animate-fade-up">
        <WordSearch initialValue={word} compact className="max-w-xl" />
        <WordSkeleton />
      </div>
    );
  }

  if (query.isError && !query.data) {
    const code = query.error instanceof DictionaryError ? query.error.code : "unavailable";
    const offline = code === "network";
    const notFound = code === "not_found";
    const description =
      offline
        ? t("dictionary.offlineDesc")
        : notFound
          ? t("dictionary.noResultsDesc", { word })
          : code === "rate_limited"
            ? t("errors.rateLimited")
            : t("dictionary.searchErrorDesc");

    return (
      <div className="space-y-5 animate-fade-up">
        <WordSearch initialValue={word} compact className="max-w-xl" />
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-warning/10 text-warning">
              {offline ? <WifiOff className="size-7" /> : <BookOpen className="size-7" />}
            </div>
            <h1 className="text-xl font-semibold tracking-tight">
              {offline
                ? t("dictionary.offlineTitle")
                : notFound
                  ? t("dictionary.wordNotFoundFor", { word })
                  : t("dictionary.searchErrorTitle")}
            </h1>
            <p className="max-w-md text-sm leading-7 text-muted">{description}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Button onClick={() => void query.refetch()} variant="secondary">
                {t("dictionary.retrySearch")}
              </Button>
              <Button asChild variant="ghost">
                <Link href="/dictionary">{t("common.back")}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!query.data) return null;
  const { entry, related, wiki, cached, stale, fetchedAt } = query.data;
  const allSynonyms = Array.from(new Set(entry.meanings.flatMap((meaning) => meaning.synonyms ?? []))).slice(0, 20);
  const allAntonyms = Array.from(new Set(entry.meanings.flatMap((meaning) => meaning.antonyms ?? []))).slice(0, 20);
  const primaryDefinition = entry.meanings[0]?.definitions[0]?.definition;

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button asChild variant="ghost" size="sm" className="-ms-2 w-fit">
          <Link href="/dictionary">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {t("dictionary.title")}
          </Link>
        </Button>
        <WordSearch initialValue={word} compact className="w-full sm:ms-auto sm:max-w-sm" />
      </div>

      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 mesh-bg opacity-60" aria-hidden />
        <CardContent className="relative p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {cached ? (
                  <Badge variant={stale ? "warning" : "secondary"}>
                    {stale ? t("dictionary.cachedResult") : t("offline.cached")}
                  </Badge>
                ) : null}
                {saved ? (
                  <Badge variant="success" className="gap-1">
                    <Check className="size-3" />
                    {t("dictionary.youSavedThis")}
                  </Badge>
                ) : null}
              </div>
              <h1 className="mt-3 break-words text-4xl font-semibold tracking-tight sm:text-5xl">
                {entry.word}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {entry.phonetic ? (
                  <span className="ipa rounded-lg bg-accent px-2.5 py-1 text-sm text-foreground/80">
                    {entry.phonetic}
                  </span>
                ) : null}
                {entry.meanings[0]?.partOfSpeech ? (
                  <PartOfSpeech value={entry.meanings[0].partOfSpeech} />
                ) : null}
              </div>
              <Pronunciation entry={entry} word={entry.word} className="mt-4" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isGuest ? (
                <Button asChild size="sm">
                  <Link href={loginHref}>
                    <BookmarkPlus className="size-4" />
                    {t("dictionary.signInToSave")}
                  </Link>
                </Button>
              ) : (
                <Button onClick={() => setSaveOpen(true)} size="sm">
                  {saved ? <Pencil className="size-4" /> : <BookmarkPlus className="size-4" />}
                  {saved ? t("common.edit") : t("dictionary.saveToVocabulary")}
                </Button>
              )}
              {saved ? (
                <Button variant="secondary" size="sm" onClick={() => setCollectionOpen(true)}>
                  <FolderPlus className="size-4" />
                  {t("dictionary.addToCollection")}
                </Button>
              ) : null}
              <Button variant="ghost" size="icon-sm" onClick={() => void copyLink()} aria-label={t("dictionary.copyLink")}>
                <Copy className="size-4" />
              </Button>
            </div>
          </div>

          {primaryDefinition ? (
            <p className="mt-6 max-w-3xl text-[15px] leading-8 text-foreground/85">
              {primaryDefinition}
            </p>
          ) : null}

          {saved ? (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <Button asChild variant="ghost" size="sm">
                <Link href="/vocabulary">
                  <Layers className="size-4" />
                  {t("dictionary.openInVocabulary")}
                </Link>
              </Button>
              <span className="text-[11px] text-muted">
                {t("dictionary.statusLabel")}: {t(`status.${saved.status}`)}
              </span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{t("dictionary.definitionsTitle")}</CardTitle>
              <span className="text-[11px] text-muted">
                {t("dictionary.meaningCount", { count: entry.meanings.length })}
              </span>
            </CardHeader>
            <CardContent className="space-y-7">
              {entry.meanings.length === 0 ? (
                <p className="text-sm text-muted">{t("dictionary.noDefinitions")}</p>
              ) : (
                entry.meanings.map((meaning, meaningIndex) => (
                  <section key={`${meaning.partOfSpeech}-${meaningIndex}`} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <PartOfSpeech value={meaning.partOfSpeech} />
                      <span className="text-[11px] text-muted">
                        {t("dictionary.definitionCount", { count: meaning.definitions.length })}
                      </span>
                    </div>
                    <ol className="space-y-4">
                      {meaning.definitions.map((definition, index) => (
                        <li key={index} className="flex gap-3">
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-accent text-[10px] font-semibold text-muted">
                            {index + 1}
                          </span>
                          <div className="min-w-0 space-y-1.5">
                            <p className="text-sm leading-7 text-foreground/90">{definition.definition}</p>
                            {definition.example ? (
                              <p className="flex gap-2 rounded-lg border-s-2 border-primary/30 bg-accent/40 px-3 py-2 text-xs italic leading-6 text-muted">
                                <Quote className="mt-1 size-3 shrink-0 opacity-60" />
                                {definition.example}
                              </p>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                ))
              )}
            </CardContent>
          </Card>

          {allSynonyms.length > 0 || allAntonyms.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{t("dictionary.relatedTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {allSynonyms.length > 0 ? (
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      {t("dictionary.synonymsTitle")}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {allSynonyms.map((item) => (
                        <Link
                          key={item}
                          href={`/dictionary/${encodeURIComponent(item)}`}
                          className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted transition-colors hover:border-primary/40 hover:text-primary"
                        >
                          {item}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}
                {allAntonyms.length > 0 ? (
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      {t("dictionary.antonymsTitle")}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {allAntonyms.map((item) => (
                        <Link
                          key={item}
                          href={`/dictionary/${encodeURIComponent(item)}`}
                          className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted transition-colors hover:border-primary/40 hover:text-primary"
                        >
                          {item}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {related.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{t("dictionary.relatedWords")}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {related.map((item) => (
                  <Link
                    key={item}
                    href={`/dictionary/${encodeURIComponent(item)}`}
                    className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    {item}
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card className={saved ? "border-primary/30" : undefined}>
            <CardHeader>
              <CardTitle>{t("dictionary.translationTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              {saved?.translation ? (
                <p className="text-lg leading-8" dir="rtl" lang="fa">
                  {saved.translation}
                </p>
              ) : (
                <p className="text-sm leading-6 text-muted">{t("dictionary.noTranslation")}</p>
              )}
              <p className="mt-3 text-[11px] leading-5 text-muted">
                {saved ? t("dictionary.addNoteHint") : t("dictionary.translationHint")}
              </p>
              {saved?.personal_notes ? (
                <div className="mt-3 rounded-xl border border-border bg-background p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    {t("dictionary.personalNote")}
                  </p>
                  <p className="mt-1 text-sm leading-6">{saved.personal_notes}</p>
                </div>
              ) : null}
              {!saved ? (
                isGuest ? (
                  <Button asChild className="mt-4 w-full" size="sm">
                    <Link href={loginHref}>
                      <BookmarkPlus className="size-4" />
                      {t("dictionary.signInToSave")}
                    </Link>
                  </Button>
                ) : (
                  <Button className="mt-4 w-full" size="sm" onClick={() => setSaveOpen(true)}>
                    <BookmarkPlus className="size-4" />
                    {t("dictionary.saveToVocabulary")}
                  </Button>
                )
              ) : null}
            </CardContent>
          </Card>

          {wiki ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe2 className="size-4 text-primary" />
                  {wiki.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-7 text-muted">{wiki.extract}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-muted">{t("dictionary.wikipediaSource")}</span>
                  {wiki.url ? (
                    <a
                      href={wiki.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      Wikipedia
                      <Link2 className="size-3" />
                    </a>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {entry.origin ? (
            <Card>
              <CardHeader>
                <CardTitle>{t("dictionary.etymologyTitle")}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-7 text-muted">{entry.origin}</p>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                {t("dictionary.sourceAttribution")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-[11px] leading-5 text-muted">{t("dictionary.sourceNote")}</p>
              <p className="text-[10px] text-muted">
                {formatDate(fetchedAt, locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </p>
              {entry.sourceUrls?.[0] ? (
                <a
                  href={entry.sourceUrls[0]}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  {t("common.source")}
                  <ArrowRight className="size-3 rtl:rotate-180" />
                </a>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      {session ? (
        <>
          <SaveWordDialog
            entry={entry}
            existing={saved}
            open={saveOpen}
            onOpenChange={setSaveOpen}
          />
          {saved ? (
            <AddToCollectionDialog word={saved} open={collectionOpen} onOpenChange={setCollectionOpen} />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
