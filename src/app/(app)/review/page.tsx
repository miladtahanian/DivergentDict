"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Flame,
  History,
  Layers,
  Play,
  Repeat2,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import { useDueWords, useLearningSnapshot, useSubmitReview } from "@/features/learning/api";
import { Button } from "@/components/ui/button";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  Progress,
  Skeleton,
  StatTile,
} from "@/components/ui/card";
import { formatDateKey, formatNumber, formatPercent, getDateKey, localizedCollator } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { SrsRating, VocabularyWord } from "@/types/domain";
import { cn } from "@/lib/utils";

const RATINGS: { value: SrsRating; labelKey: string; hintKey: string; className: string }[] = [
  { value: 1, labelKey: "review.again", hintKey: "flashcards.againHint", className: "border-danger/30 bg-danger/5 text-danger hover:bg-danger/10" },
  { value: 3, labelKey: "review.hard", hintKey: "flashcards.hardHint", className: "border-warning/30 bg-warning/5 text-warning hover:bg-warning/10" },
  { value: 4, labelKey: "review.good", hintKey: "flashcards.goodHint", className: "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10" },
  { value: 5, labelKey: "review.easy", hintKey: "flashcards.easyHint", className: "border-success/30 bg-success/5 text-success hover:bg-success/10" },
];

export default function ReviewPage() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const { profile } = useSession();
  const snapshot = useLearningSnapshot();
  const dueQuery = useDueWords();
  const submitReview = useSubmitReview();

  const [queue, setQueue] = useState<VocabularyWord[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratings, setRatings] = useState<SrsRating[]>([]);
  const [pending, setPending] = useState(false);

  const vocabulary = snapshot.data?.vocabulary ?? [];
  const reviews = snapshot.data?.reviews ?? [];
  const todayKey = getDateKey();

  const stats = useMemo(() => {
    const now = Date.now();
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);
    const due = vocabulary.filter(
      (word) => !word.next_review_at || new Date(word.next_review_at).getTime() <= now,
    );
    const overdue = vocabulary.filter(
      (word) => word.next_review_at && new Date(word.next_review_at).getTime() < startToday.getTime(),
    );
    const newWords = vocabulary.filter((word) => !word.next_review_at);
    const todayReviews = reviews.filter(
      (review) => getDateKey(new Date(review.reviewed_at)) === todayKey,
    );
    const recent = reviews.slice(0, 100);
    const correct = recent.filter((review) => review.quality >= 3).length;
    return {
      due: due.length,
      overdue: overdue.length,
      newWords: newWords.length,
      completedToday: todayReviews.length,
      accuracy: recent.length ? Math.round((correct / recent.length) * 100) : 0,
    };
  }, [vocabulary, reviews, todayKey]);

  const dueWords = useMemo(() => {
    const source = dueQuery.data ?? vocabulary;
    return [...source]
      .filter((word) => !word.next_review_at || new Date(word.next_review_at).getTime() <= Date.now())
      .sort((a, b) => {
        const aTime = a.next_review_at ? new Date(a.next_review_at).getTime() : 0;
        const bTime = b.next_review_at ? new Date(b.next_review_at).getTime() : 0;
        return aTime - bTime;
      });
  }, [dueQuery.data, vocabulary]);

  const upcoming = useMemo(() => {
    const now = Date.now();
    return vocabulary
      .filter((word) => word.next_review_at && new Date(word.next_review_at).getTime() > now)
      .sort(
        (a, b) =>
          new Date(a.next_review_at!).getTime() - new Date(b.next_review_at!).getTime(),
      )
      .slice(0, 8);
  }, [vocabulary]);

  const recentHistory = useMemo(
    () =>
      [...reviews]
        .sort((a, b) => new Date(b.reviewed_at).getTime() - new Date(a.reviewed_at).getTime())
        .slice(0, 10),
    [reviews],
  );

  const wordById = useMemo(
    () => new Map(vocabulary.map((word) => [word.id, word])),
    [vocabulary],
  );

  const start = () => {
    if (dueWords.length === 0) return;
    setQueue(dueWords);
    setIndex(0);
    setFlipped(false);
    setRatings([]);
  };

  const rate = async (rating: SrsRating) => {
    if (!queue || pending) return;
    const word = queue[index];
    if (!word) return;
    setPending(true);
    try {
      await submitReview.mutateAsync({ word, rating });
      setRatings((values) => [...values, rating]);
      if (index + 1 < queue.length) {
        setIndex(index + 1);
        setFlipped(false);
      } else {
        setIndex(index + 1);
        toast.success(t("notifications.reviewComplete"));
      }
    } catch {
      toast.error(t("errors.saveFailed"));
    } finally {
      setPending(false);
    }
  };

  if (snapshot.isLoading || dueQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (queue && index >= queue.length) {
    const reviewed = queue.length;
    const recalls = ratings.filter((rating) => rating !== 1).length;
    const accuracy = reviewed ? Math.round((recalls / reviewed) * 100) : 0;
    return (
      <div className="mx-auto max-w-2xl animate-fade-up">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 px-6 py-14 text-center">
            <div className="flex size-16 items-center justify-center rounded-3xl bg-success/10 text-success">
              <CheckCircle2 className="size-8" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">{t("review.completeTitle")}</h1>
            <p className="max-w-md text-sm leading-7 text-muted">{t("review.completeDesc")}</p>
            <div className="mt-2 grid w-full max-w-sm grid-cols-2 gap-2">
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[10px] text-muted">{t("review.reviewed")}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{formatNumber(reviewed, locale)}</p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[10px] text-muted">{t("review.correctRate")}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{formatPercent(accuracy, locale)}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button onClick={() => setQueue(null)}>
                <Repeat2 className="size-4" />
                {t("review.backToReview")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (queue && queue[index]) {
    const word = queue[index]!;
    const definition = word.meanings[0]?.definitions[0]?.definition;
    return (
      <div className="mx-auto max-w-2xl animate-fade-up">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" className="-ms-2" onClick={() => setQueue(null)}>
            <X className="size-4" />
            {t("common.close")}
          </Button>
          <span className="text-xs tabular-nums text-muted">
            {t("review.sessionOf", { current: index + 1, total: queue.length })}
          </span>
        </div>
        <Progress
          value={(index / queue.length) * 100}
          className="mt-3"
          label={t("review.sessionTitle")}
        />

        <Card className="mt-5 overflow-hidden">
          <div className="border-b border-border bg-background/60 px-6 py-3">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">{t("review.sessionTitle")}</Badge>
              <span className="text-[11px] text-muted">
                {t("review.interval")}: {t("review.intervalDays", { count: word.interval_days })}
              </span>
            </div>
          </div>
          <CardContent className="flex min-h-72 flex-col items-center justify-center gap-4 p-6 text-center sm:p-10">
            <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">{word.word}</h2>
            {word.phonetic ? <p className="ipa text-sm text-muted">{word.phonetic}</p> : null}
            {flipped ? (
              <div className="mt-3 w-full max-w-md space-y-3 border-t border-border pt-5">
                {word.translation ? (
                  <p className="text-xl leading-8 sm:text-2xl" dir="rtl" lang="fa">
                    {word.translation}
                  </p>
                ) : null}
                {definition ? (
                  <p className="text-sm leading-7 text-muted">{definition}</p>
                ) : null}
                {word.personal_notes ? (
                  <p className="rounded-lg bg-accent/50 px-3 py-2 text-xs leading-5 text-muted">
                    {word.personal_notes}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">{t("review.showAnswer")}</p>
            )}
          </CardContent>
        </Card>

        <div className="mt-4">
          {flipped ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {RATINGS.map((rating) => (
                <button
                  key={rating.value}
                  type="button"
                  disabled={pending}
                  onClick={() => void rate(rating.value)}
                  className={cn(
                    "flex flex-col items-center rounded-xl border px-3 py-2.5 transition-colors disabled:opacity-60",
                    rating.className,
                  )}
                >
                  <span className="text-sm font-semibold">{t(rating.labelKey as never)}</span>
                  <span className="text-[10px] opacity-80">{t(rating.hintKey as never)}</span>
                </button>
              ))}
            </div>
          ) : (
            <Button size="lg" className="w-full" onClick={() => setFlipped(true)}>
              {t("review.showAnswer")}
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Button>
          )}
        </div>
        <p className="mt-3 text-center text-[10px] text-muted">{t("review.reviewAgainHint")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={t("review.title")}
        description={t("review.subtitle")}
        actions={
          <Button size="sm" onClick={start} disabled={dueWords.length === 0}>
            <Play className="size-4" />
            {t("review.startReview")}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={t("review.totalOverdue")}
          value={formatNumber(stats.overdue, locale)}
          icon={<CalendarClock className="size-4" />}
          tone="danger"
        />
        <StatTile
          label={t("review.totalDue")}
          value={formatNumber(stats.due, locale)}
          icon={<Repeat2 className="size-4" />}
          tone="primary"
        />
        <StatTile
          label={t("review.totalNew")}
          value={formatNumber(stats.newWords, locale)}
          icon={<Sparkles className="size-4" />}
          tone="warning"
        />
        <StatTile
          label={t("review.completedToday")}
          value={formatNumber(stats.completedToday, locale)}
          icon={<CheckCircle2 className="size-4" />}
          tone="success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>{t("review.dueWordsTitle")}</CardTitle>
              <p className="mt-1 text-sm text-muted">
                {t("review.dueSubtitle", { count: dueWords.length })}
              </p>
            </div>
            <Badge variant="secondary" className="gap-1.5">
              <Target className="size-3" />
              {formatPercent(stats.accuracy, locale)}
            </Badge>
          </CardHeader>
          <CardContent>
            {dueWords.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="size-5" />}
                title={t("review.noDueTitle")}
                description={t("review.noDueDesc")}
                action={
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/word-of-the-day">{t("navigation.wordOfTheDay")}</Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-1">
                {dueWords.slice(0, 8).map((word) => (
                  <div
                    key={word.id}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-accent/40"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[11px] font-semibold text-primary">
                      {word.word.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{word.word}</p>
                      <p className="truncate text-[11px] text-muted">
                        {word.translation || word.phonetic || t(`status.${word.status}`)}
                      </p>
                    </div>
                    {word.next_review_at && new Date(word.next_review_at).getTime() < Date.now() - 86_400_000 ? (
                      <Badge variant="danger">{t("review.overdue")}</Badge>
                    ) : !word.next_review_at ? (
                      <Badge variant="secondary">{t("review.newWord")}</Badge>
                    ) : (
                      <Badge variant="warning">{t("review.todayLabel")}</Badge>
                    )}
                  </div>
                ))}
                {dueWords.length > 8 ? (
                  <p className="px-2 pt-2 text-[11px] text-muted">
                    {t("review.totalDue")}: {formatNumber(dueWords.length, locale)}
                  </p>
                ) : null}
                <Button className="mt-2 w-full" onClick={start}>
                  <Play className="size-4" />
                  {t("review.startReview")}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Flame className="size-4 text-warning" />
                {t("review.statsTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">{t("review.accuracy")}</span>
                <span className="font-semibold tabular-nums">{formatPercent(stats.accuracy, locale)}</span>
              </div>
              <Progress value={stats.accuracy} />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">{t("review.reviewCount", { count: reviews.length })}</span>
                <span className="font-semibold tabular-nums">{formatNumber(reviews.length, locale)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">{t("review.scheduledNext")}</span>
                <span className="font-semibold tabular-nums">{formatNumber(vocabulary.length - dueWords.length, locale)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                {t("review.upcomingTitle")}
              </CardTitle>
              <p className="text-xs text-muted">{t("review.upcomingDesc")}</p>
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <p className="text-xs text-muted">{t("review.emptyQueue")}</p>
              ) : (
                <div className="space-y-2">
                  {upcoming.map((word) => (
                    <div key={word.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium">{word.word}</span>
                      <span className="shrink-0 text-muted">
                        {formatDateKey(getDateKey(new Date(word.next_review_at!)), locale)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="size-4 text-primary" />
            {t("review.reviewHistory")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentHistory.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">{t("review.noHistory")}</p>
          ) : (
            <div className="divide-y divide-border">
              {recentHistory.map((review) => {
                const word = wordById.get(review.vocabulary_id);
                return (
                  <div key={review.id} className="flex items-center gap-3 py-2.5">
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-semibold",
                        review.quality >= 4
                          ? "bg-success/10 text-success"
                          : review.quality === 3
                            ? "bg-warning/10 text-warning"
                            : "bg-danger/10 text-danger",
                      )}
                    >
                      {review.quality}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {word?.word ?? t("common.unknown")}
                    </span>
                    <span className="text-[11px] text-muted">
                      {formatDateKey(getDateKey(new Date(review.reviewed_at)), locale)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
