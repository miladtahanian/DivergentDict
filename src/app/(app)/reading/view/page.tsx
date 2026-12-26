"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookmarkPlus,
  Check,
  Eye,
  EyeOff,
  Globe2,
  Loader2,
  Quote,
  Sparkles,
  Volume2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
  Progress,
  Skeleton,
  StatTile,
} from "@/components/ui/card";
import { SaveWordDialog } from "@/components/dictionary/save-word-dialog";
import { useSession } from "@/components/providers/session-provider";
import { useReadingDocuments } from "@/features/documents/api";
import { useVocabulary } from "@/features/vocabulary/api";
import {
  analyzeText,
  isKnownWord,
  splitParagraphs,
} from "@/features/reading/analyze";
import {
  DictionaryError,
  lookupWord,
} from "@/lib/api/dictionary";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { DictionaryEntry } from "@/types/domain";

export default function ReadingDocumentPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <ReadingDocumentContent />
    </Suspense>
  );
}

function ReadingDocumentContent() {
  const searchParams = useSearchParams();
  const params = { id: searchParams.get("id") ?? "" };
  const t = useTranslations("reading");
  const common = useTranslations("common");
  const dictT = useTranslations("dictionary");
  const locale = useLocale() as Locale;
  const { profile, settings } = useSession();
  const documentsQuery = useReadingDocuments();
  const vocabularyQuery = useVocabulary();

  const [selected, setSelected] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [pendingEntry, setPendingEntry] = useState<DictionaryEntry | null>(null);
  const [highlightUnknown, setHighlightUnknown] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const articleRef = useRef<HTMLDivElement>(null);

  const document = documentsQuery.data?.find((item) => item.id === params?.id);
  const vocabulary = vocabularyQuery.data ?? [];

  const analysis = useMemo(
    () => (document ? analyzeText(document.content, vocabulary) : null),
    [document, vocabulary],
  );

  const lookup = useQuery({
    queryKey: ["dictionary", selected],
    queryFn: () => lookupWord(selected ?? ""),
    enabled: Boolean(selected && selected.length > 1),
    retry: 0,
    staleTime: 1000 * 60 * 10,
  });

  const savedWord = useMemo(
    () =>
      vocabulary.find(
        (word) =>
          word.normalized_word ===
          (lookup.data?.entry.word.toLowerCase() ?? selected?.toLowerCase()),
      ) ?? null,
    [vocabulary, lookup.data?.entry.word, selected],
  );

  useEffect(() => {
    const handleScroll = () => {
      const element = articleRef.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      if (total <= 0) {
        setScrollProgress(100);
        return;
      }
      const passed = window.innerHeight * 0.35 - rect.top;
      setScrollProgress(Math.min(100, Math.max(0, (passed / total) * 100)));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [document?.id]);

  const openWord = (normalized: string) => {
    setSelected(normalized);
  };

  const startSave = () => {
    const entry: DictionaryEntry =
      lookup.data?.entry ?? {
        word: selected ?? "",
        phonetics: [],
        meanings: [],
      };
    setPendingEntry(entry);
    setSelected(null);
    setSaveOpen(true);
  };

  if (documentsQuery.isLoading || vocabularyQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!document || !analysis) {
    return (
      <div className="space-y-6 animate-fade-up">
        <Button asChild variant="ghost" size="sm" className="-ms-2 w-fit">
          <Link href="/reading">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {t("backToReading")}
          </Link>
        </Button>
        <EmptyState
          icon={<BookOpen className="size-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button asChild size="sm">
              <Link href="/reading">{t("newText")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const paragraphs = splitParagraphs(document.content);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ms-2">
          <Link href="/reading">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {t("backToReading")}
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-muted">
            {t("readingProgress", { value: formatNumber(Math.round(scrollProgress), locale) })}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setHighlightUnknown((value) => !value)}
          >
            {highlightUnknown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            {t("highlightUnknown")}
          </Button>
        </div>
      </div>

      <Progress value={scrollProgress} className="h-1.5" />

      <PageHeader
        title={document.title}
        description={t("savedAt", {
          date: new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
            calendar: locale === "fa" ? "persian" : "gregory",
            day: "numeric",
            month: "long",
            year: "numeric",
          }).format(new Date(document.updated_at)),
        })}
        actions={
          <Badge variant="secondary" className="gap-1.5">
            <Quote className="size-3" />
            {t("readingTimeValue", { count: analysis.readingMinutes })}
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={t("totalWords")}
          value={formatNumber(analysis.totalWords, locale)}
          icon={<BookOpen className="size-4" />}
          tone="primary"
        />
        <StatTile
          label={t("uniqueWords")}
          value={formatNumber(analysis.uniqueWords, locale)}
          icon={<Sparkles className="size-4" />}
        />
        <StatTile
          label={t("knownWords")}
          value={formatNumber(analysis.knownWords, locale)}
          icon={<Check className="size-4" />}
          tone="success"
        />
        <StatTile
          label={t("unknownWords")}
          value={formatNumber(analysis.unknownWords, locale)}
          icon={<Globe2 className="size-4" />}
          tone="warning"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
        <Card>
          <CardContent className="p-6 sm:p-8">
            <div ref={articleRef} className="space-y-5" dir="ltr" lang="en">
              {paragraphs.map((paragraph, paragraphIndex) => (
                <p
                  key={paragraphIndex}
                  className="text-[15px] leading-9 text-foreground/90"
                >
                  {paragraph.split(/(\s+)/).map((chunk, chunkIndex) => {
                    const match = chunk.match(/^([A-Za-z]+(?:['’\-][A-Za-z]+)*)(.*)$/s);
                    if (!match) return <span key={chunkIndex}>{chunk}</span>;
                    const [, wordText, trailing] = match;
                    if (!wordText) return <span key={chunkIndex}>{chunk}</span>;
                    const normalized = wordText.toLowerCase();
                    const known = isKnownWord(normalized, analysis);
                    const shouldMark = highlightUnknown && !known;
                    return (
                      <span key={chunkIndex}>
                        <button
                          type="button"
                          onClick={() => openWord(normalized)}
                          className={cn(
                            "rounded px-0.5 transition-colors hover:bg-primary/10 hover:text-primary",
                            shouldMark &&
                              "bg-warning/[0.12] underline decoration-warning/50 decoration-dotted underline-offset-4",
                          )}
                        >
                          {wordText}
                        </button>
                        {trailing}
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-border pt-4 text-[10px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-success" />
                {t("legendKnown")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-warning" />
                {t("legendUnknown")}
              </span>
              <span className="ms-auto">{t("clickHint")}</span>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 p-5">
              <p className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="size-4 text-primary" />
                {t("savedWords", { count: analysis.knownWords })}
              </p>
              <p className="text-xs leading-5 text-muted">{t("unknownCount", { count: analysis.unknownWords })}</p>
              <Progress
                value={
                  analysis.uniqueWords > 0
                    ? (analysis.knownWords / analysis.uniqueWords) * 100
                    : 0
                }
              />
            </CardContent>
          </Card>

          <Card className="border-dashed bg-surface/50">
            <CardContent className="space-y-2 p-4 text-xs leading-5 text-muted">
              <p className="font-medium text-foreground">{t("notInDictionary")}</p>
              <p>{t("clickHint")}</p>
              <Button asChild variant="secondary" size="sm" className="mt-1 w-full">
                <Link href="/vocabulary">{t("saveToVocabulary")}</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="text-2xl">{lookup.data?.entry.word ?? selected}</span>
              {lookup.isFetching ? <Loader2 className="size-4 animate-spin text-muted" /> : null}
            </DialogTitle>
            <DialogDescription>
              {savedWord ? (
                <Badge variant="success" className="gap-1">
                  <Check className="size-3" />
                  {dictT("youSavedThis")}
                </Badge>
              ) : (
                t("wordInfoTitle")
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {lookup.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : lookup.data ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {lookup.data.entry.phonetic ? (
                    <span className="ipa rounded-lg bg-accent px-2 py-0.5 text-xs text-muted">
                      {lookup.data.entry.phonetic}
                    </span>
                  ) : null}
                  {lookup.data.entry.meanings[0]?.partOfSpeech ? (
                    <Badge variant="secondary" className="font-normal">
                      {lookup.data.entry.meanings[0].partOfSpeech}
                    </Badge>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      speak(lookup.data.entry.word, {
                        accent: profile.pronunciation_accent,
                        rate: settings.speech_rate,
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-foreground"
                  >
                    <Volume2 className="size-3.5" />
                    {dictT("browserVoiceNote")}
                  </button>
                </div>
                {lookup.data.entry.meanings[0]?.definitions[0]?.definition ? (
                  <p className="text-sm leading-7">
                    {lookup.data.entry.meanings[0].definitions[0].definition}
                  </p>
                ) : null}
                {savedWord?.translation ? (
                  <p className="rounded-xl border border-border bg-background p-3 text-base leading-7" dir="rtl" lang="fa">
                    {savedWord.translation}
                  </p>
                ) : null}
                {lookup.data.wiki ? (
                  <p className="line-clamp-3 rounded-xl bg-accent/40 p-3 text-xs leading-5 text-muted">
                    {lookup.data.wiki.extract}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" onClick={startSave}>
                    {savedWord ? <Check className="size-4" /> : <BookmarkPlus className="size-4" />}
                    {savedWord ? common("edit") : t("saveWord")}
                  </Button>
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/dictionary/word/?w=${encodeURIComponent(lookup.data.entry.word)}`}>
                      {t("openDictionary")}
                      <ArrowRight className="size-3.5 rtl:rotate-180" />
                    </Link>
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm leading-7 text-muted">
                  {lookup.error instanceof DictionaryError
                    ? lookup.error.code === "not_found"
                      ? t("notInDictionary")
                      : dictT("offlineDesc")
                    : t("notInDictionary")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={startSave}>
                    <BookmarkPlus className="size-4" />
                    {t("saveWord")}
                  </Button>
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/dictionary/word/?w=${encodeURIComponent(selected ?? "")}`}>
                      {t("openDictionary")}
                      <ArrowRight className="size-3.5 rtl:rotate-180" />
                    </Link>
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {pendingEntry ? (
        <SaveWordDialog
          entry={pendingEntry}
          existing={savedWord}
          open={saveOpen}
          onOpenChange={(open) => {
            setSaveOpen(open);
            if (!open) setPendingEntry(null);
          }}
        />
      ) : null}
    </div>
  );
}
