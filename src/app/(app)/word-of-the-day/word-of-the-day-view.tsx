"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Lightbulb,
  Quote,
  Sparkles,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  StatTile,
} from "@/components/ui/card";
import { Pronunciation } from "@/components/dictionary/pronunciation";
import { SaveWordDialog } from "@/components/dictionary/save-word-dialog";
import { useVocabulary } from "@/features/vocabulary/api";
import {
  curatedWordToEntry,
  previousWords,
  wordForDate,
  todayWord,
} from "@/lib/content/word-of-the-day";
import { formatDate, formatDateKey, getDateKey } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { cn, normalizeWord } from "@/lib/utils";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export default function WordOfTheDayView() {
  const t = useTranslations("wordOfTheDay");
  const common = useTranslations("common");
  const nav = useTranslations("navigation");
  const statusT = useTranslations("status");
  const difficultyT = useTranslations("difficulty");
  const locale = useLocale() as Locale;
  const searchParams = useSearchParams();
  const vocabularyQuery = useVocabulary();
  const [saveOpen, setSaveOpen] = useState(false);

  const todayKey = getDateKey();
  const requested = searchParams.get("date");
  const selectedKey =
    requested && DATE_PATTERN.test(requested) ? requested : todayKey;
  const word = useMemo(
    () => (selectedKey === todayKey ? todayWord() : wordForDate(selectedKey)),
    [selectedKey, todayKey],
  );
  const entry = useMemo(() => curatedWordToEntry(word), [word]);
  const past = useMemo(() => previousWords(7), []);
  const vocabulary = vocabularyQuery.data ?? [];
  const saved = vocabulary.find(
    (item) => item.normalized_word === normalizeWord(word.word),
  );
  const isToday = selectedKey === todayKey;

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <Badge variant="secondary" className="gap-1.5">
            <Sparkles className="size-3" />
            {t("sourceNote")}
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile
          label={t("todaysWord")}
          value={isToday ? formatDate(new Date(), locale, { day: "numeric", month: "long" }) : formatDateKey(selectedKey, locale, { day: "numeric", month: "long" })}
          icon={<CalendarDays className="size-4" />}
          tone="primary"
        />
        <StatTile
          label={difficultyT("label")}
          value={
            word.difficulty <= 2
              ? difficultyT("easy")
              : word.difficulty === 3
                ? difficultyT("medium")
                : difficultyT("hard")
          }
          icon={<Tag className="size-4" />}
          tone="warning"
        />
        <StatTile
          label={common("status")}
          value={saved ? statusT(saved.status) : common("notSet")}
          icon={saved ? <Check className="size-4" /> : <BookOpen className="size-4" />}
          tone={saved ? "success" : "default"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 mesh-bg opacity-60" aria-hidden />
          <CardContent className="relative p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                {isToday ? t("todaysWord") : t("dayLabel", { date: formatDateKey(selectedKey, locale, { day: "numeric", month: "long", year: "numeric" }) })}
              </p>
              {saved ? (
                <Badge variant="success" className="gap-1">
                  <Check className="size-3" />
                  {t("saved")}
                </Badge>
              ) : null}
            </div>

            <h1 className="mt-4 break-words text-4xl font-semibold tracking-tight sm:text-6xl">
              {word.word}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="ipa rounded-lg bg-accent px-2.5 py-1 text-sm text-foreground/80">
                {word.phonetic}
              </span>
              <Badge variant="secondary" className="font-normal">
                {word.partOfSpeech}
              </Badge>
            </div>

            <Pronunciation entry={entry} word={word.word} className="mt-4" />

            <div className="mt-6 space-y-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {t("definition")}
                </p>
                <p className="mt-1.5 text-base leading-8 text-foreground/90">
                  {word.definition}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {t("example")}
                </p>
                <p className="mt-1.5 flex gap-2 rounded-xl border-s-2 border-primary/30 bg-accent/40 px-3 py-2.5 text-sm italic leading-7 text-muted">
                  <Quote className="mt-1 size-3 shrink-0 opacity-60" />
                  {word.example}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {t("translation")}
                </p>
                <p className="mt-1.5 text-lg leading-8" dir="rtl" lang="fa">
                  {word.translation}
                </p>
              </div>

              {word.synonyms.length > 0 || word.antonyms.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {word.synonyms.length > 0 ? (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                        {common("synonyms")}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {word.synonyms.map((item) => (
                          <Link
                            key={item}
                            href={`/dictionary/word/?w=${encodeURIComponent(item)}`}
                            className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted transition-colors hover:border-primary/40 hover:text-primary"
                          >
                            {item}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {word.antonyms.length > 0 ? (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                        {common("antonyms")}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {word.antonyms.map((item) => (
                          <Link
                            key={item}
                            href={`/dictionary/word/?w=${encodeURIComponent(item)}`}
                            className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted transition-colors hover:border-primary/40 hover:text-primary"
                          >
                            {item}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-4">
              <Button size="sm" onClick={() => setSaveOpen(true)}>
                {saved ? <Check className="size-4" /> : <BookOpen className="size-4" />}
                {saved ? common("edit") : t("saveWord")}
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link href={`/dictionary/word/?w=${encodeURIComponent(word.word)}`}>
                  {t("openDictionary")}
                  <ArrowRight className="size-3.5 rtl:rotate-180" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="size-4 text-primary" />
                {t("previousWords")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                {past.map((item) => {
                  const active = item.dateKey === selectedKey;
                  return (
                    <Link
                      key={item.dateKey}
                      href={`/word-of-the-day?date=${item.dateKey}`}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border px-2.5 py-2 transition-colors",
                        active
                          ? "border-primary/30 bg-primary/[0.06]"
                          : "border-border bg-background hover:bg-accent/60",
                      )}
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[10px] font-semibold text-primary">
                        {item.word.word.slice(0, 2)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{item.word.word}</span>
                        <span className="block text-[10px] text-muted">
                          {formatDateKey(item.dateKey, locale)}
                        </span>
                      </span>
                      <ArrowRight className="size-3.5 text-muted rtl:rotate-180" />
                    </Link>
                  );
                })}
              </div>
              {selectedKey !== todayKey ? (
                <Button asChild variant="secondary" size="sm" className="mt-3 w-full">
                  <Link href="/word-of-the-day">{t("todaysWord")}</Link>
                </Button>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-dashed bg-surface/50">
            <CardContent className="space-y-2 p-4 text-xs leading-5 text-muted">
              <p className="flex items-center gap-2 font-medium text-foreground">
                <Lightbulb className="size-3.5 text-warning" />
                {t("curatedNote")}
              </p>
              <p>{t("browseDesc")}</p>
              <Link
                href="/progress"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {nav("progress")}
                <ArrowRight className="size-3 rtl:rotate-180" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {saved ? (
        <SaveWordDialog
          entry={entry}
          existing={saved}
          open={saveOpen}
          onOpenChange={setSaveOpen}
        />
      ) : (
        <SaveWordDialog
          entry={entry}
          open={saveOpen}
          onOpenChange={setSaveOpen}
        />
      )}
    </div>
  );
}
