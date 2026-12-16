"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import { useVocabulary } from "@/features/vocabulary/api";
import { useCollections } from "@/features/collections/api";
import {
  persistFlashcards,
  useSubmitReview,
} from "@/features/learning/api";
import {
  availableCount,
  buildCard,
  generateStudyCards,
  type StudyCard,
} from "@/features/flashcards/engine";
import { Button } from "@/components/ui/button";
import { Field, Select, Switch } from "@/components/ui/form";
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
} from "@/components/ui/card";
import { CARD_TYPES } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { useLocale } from "next-intl";
import type { Locale } from "@/lib/i18n/config";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { CardType, SrsRating, VocabularyWord } from "@/types/domain";

const RATINGS: {
  value: SrsRating;
  labelKey: string;
  hintKey: string;
  className: string;
}[] = [
  {
    value: 1,
    labelKey: "flashcards.again",
    hintKey: "flashcards.againHint",
    className: "border-danger/30 bg-danger/5 text-danger hover:bg-danger/10",
  },
  {
    value: 3,
    labelKey: "flashcards.hard",
    hintKey: "flashcards.hardHint",
    className: "border-warning/30 bg-warning/5 text-warning hover:bg-warning/10",
  },
  {
    value: 4,
    labelKey: "flashcards.good",
    hintKey: "flashcards.goodHint",
    className: "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10",
  },
  {
    value: 5,
    labelKey: "flashcards.easy",
    hintKey: "flashcards.easyHint",
    className: "border-success/30 bg-success/5 text-success hover:bg-success/10",
  },
];

export default function FlashcardsView() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const searchParams = useSearchParams();
  const { userId, profile, settings } = useSession();
  const vocabularyQuery = useVocabulary();
  const collectionsQuery = useCollections();
  const submitReview = useSubmitReview();

  const [cardType, setCardType] = useState<CardType>("en_fa");
  const [collectionId, setCollectionId] = useState("all");
  const [count, setCount] = useState("10");
  const [shuffle, setShuffle] = useState(true);

  const [session, setSession] = useState<StudyCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratings, setRatings] = useState<SrsRating[]>([]);
  const [ratingPending, setRatingPending] = useState(false);
  const startedAt = useRef<number>(0);
  const [duration, setDuration] = useState(0);

  const vocabulary = vocabularyQuery.data ?? [];
  const collections = collectionsQuery.data?.collections ?? [];
  const links = collectionsQuery.data?.links ?? [];

  useEffect(() => {
    const requested = searchParams.get("collection");
    if (requested) setCollectionId(requested);
  }, [searchParams]);

  const collectionWordIds = useMemo(
    () =>
      collectionId === "all"
        ? undefined
        : new Set(
            links
              .filter((link) => link.collection_id === collectionId)
              .map((link) => link.vocabulary_id),
          ),
    [collectionId, links],
  );

  const eligible = useMemo(() => {
    const pool = collectionWordIds
      ? vocabulary.filter((word) => collectionWordIds.has(word.id))
      : vocabulary;
    return availableCount(pool, cardType);
  }, [vocabulary, cardType, collectionWordIds]);

  const current = session?.[index] ?? null;

  useEffect(() => {
    if (!current || flipped) return;
    if (current.cardType === "audio_word") {
      speak(current.word.word, {
        accent: profile.pronunciation_accent,
        rate: settings.speech_rate,
      });
    }
  }, [current, flipped, profile.pronunciation_accent, settings.speech_rate]);

  const startSession = () => {
    const cards = generateStudyCards(vocabulary, cardType, {
      count: Number(count),
      shuffle,
      collectionIds: collectionWordIds,
    });
    if (cards.length === 0) {
      toast.error(t("flashcards.notEnoughTitle"));
      return;
    }
    setSession(cards);
    setIndex(0);
    setFlipped(false);
    setRatings([]);
    startedAt.current = Date.now();
    setDuration(0);
    void persistFlashcards(
      userId,
      cards.map((card) => ({
        vocabularyId: card.word.id,
        cardType: card.cardType,
        front: card.front,
        back: card.back,
      })),
    );
  };

  const rate = async (rating: SrsRating) => {
    if (!current || ratingPending) return;
    setRatingPending(true);
    try {
      await submitReview.mutateAsync({ word: current.word, rating });
      const nextRatings = [...ratings, rating];
      setRatings(nextRatings);
      if (session && index + 1 < session.length) {
        setIndex(index + 1);
        setFlipped(false);
      } else {
        setDuration(Math.round((Date.now() - startedAt.current) / 1000));
        setIndex(index + 1);
        toast.success(t("notifications.reviewComplete"));
      }
    } catch {
      toast.error(t("errors.saveFailed"));
    } finally {
      setRatingPending(false);
    }
  };

  useEffect(() => {
    if (!session || !current) return;
    const handler = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.code === "Space") {
        event.preventDefault();
        setFlipped((value) => !value);
      }
      if (flipped && ["1", "2", "3", "4"].includes(event.key)) {
        event.preventDefault();
        const rating = [1, 3, 4, 5][Number(event.key) - 1] as SrsRating;
        void rate(rating);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  if (vocabularyQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (session && index >= session.length) {
    const reviewed = session.length;
    const recalls = ratings.filter((rating) => rating !== 1).length;
    const accuracy = reviewed ? Math.round((recalls / reviewed) * 100) : 0;
    return (
      <div className="mx-auto max-w-2xl animate-fade-up">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 px-6 py-14 text-center">
            <div className="flex size-16 items-center justify-center rounded-3xl bg-success/10 text-success">
              <CheckCircle2 className="size-8" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">{t("flashcards.completeTitle")}</h1>
            <p className="max-w-md text-sm leading-7 text-muted">{t("flashcards.completeDesc")}</p>
            <div className="mt-2 grid w-full max-w-sm grid-cols-3 gap-2">
              {[
                { label: t("flashcards.reviewedCount"), value: formatNumber(reviewed, locale) },
                { label: t("flashcards.accuracy"), value: `${formatNumber(accuracy, locale)}%` },
                { label: t("flashcards.duration"), value: `${formatNumber(duration, locale)}s` },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-border bg-background p-3">
                  <p className="text-[10px] text-muted">{item.label}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{item.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button onClick={startSession}>
                <RotateCcw className="size-4" />
                {t("flashcards.restart")}
              </Button>
              <Button variant="secondary" onClick={() => setSession(null)}>
                {t("flashcards.backToSetup")}
              </Button>
              {ratings.some((rating) => rating <= 1) ? (
                <Button asChild variant="secondary">
                  <Link href="/review">{t("review.startReview")}</Link>
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (session && current) {
    const isFaFront = current.cardType === "fa_en";
    return (
      <div className="mx-auto max-w-3xl animate-fade-up">
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="-ms-2"
            onClick={() => setSession(null)}
          >
            <X className="size-4" />
            {t("flashcards.exit")}
          </Button>
          <span className="text-xs tabular-nums text-muted">
            {t("flashcards.progressLabel", { current: index + 1, total: session.length })}
          </span>
        </div>

        <Progress
          value={((index + (flipped ? 0.5 : 0)) / session.length) * 100}
          className="mt-3"
          label={t("flashcards.sessionTitle")}
        />

        <div className="mt-6">
          <div className="flashcard-scene h-[340px] sm:h-[380px]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setFlipped((value) => !value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") setFlipped((value) => !value);
              }}
              className={cn(
                "flashcard-inner block w-full cursor-pointer text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                flipped && "is-flipped",
              )}
              aria-label={t("flashcards.tapToFlip")}
            >
              <div className="flashcard-face flex h-full flex-col justify-between rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{t("flashcards.frontLabel")}</Badge>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-muted">
                    {t(CARD_TYPES.find((item) => item.value === current.cardType)!.labelKey as never)}
                  </span>
                </div>
                <div className="flex flex-1 items-center justify-center px-2 py-6">
                  {current.cardType === "audio_word" ? (
                    <div className="flex flex-col items-center gap-3 text-center">
                      <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Volume2 className="size-8" />
                      </span>
                      <p className="max-w-xs text-sm text-muted">{t("flashcards.audioHint")}</p>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={(event) => {
                          event.stopPropagation();
                          speak(current.word.word, {
                            accent: profile.pronunciation_accent,
                            rate: settings.speech_rate,
                          });
                        }}
                      >
                        <Play className="size-3.5" />
                        {t("quizzes.playAgain")}
                      </Button>
                    </div>
                  ) : current.cardType === "fill_blank" ? (
                    <div className="space-y-3 text-center">
                      <p className="force-ltr text-xl font-medium leading-relaxed sm:text-2xl">
                        {current.front}
                      </p>
                      <p className="text-xs text-muted">{t("flashcards.fillBlankHint")}</p>
                    </div>
                  ) : (
                    <p
                      dir={isFaFront ? "rtl" : "ltr"}
                      lang={isFaFront ? "fa" : "en"}
                      className={cn(
                        "text-center font-semibold tracking-tight",
                        isFaFront ? "text-2xl leading-relaxed sm:text-3xl" : "text-4xl sm:text-5xl",
                      )}
                    >
                      {current.front}
                    </p>
                  )}
                </div>
                <p className="text-center text-[11px] text-muted">{t("flashcards.flipHint")}</p>
              </div>

              <div
                className="flashcard-face flashcard-back flex h-full flex-col justify-between rounded-3xl border border-primary/30 bg-surface p-6 shadow-soft sm:p-8"
              >
                <div className="flex items-center justify-between">
                  <Badge>{t("flashcards.backLabel")}</Badge>
                  {current.word.phonetic ? (
                    <span className="ipa text-xs text-muted">{current.word.phonetic}</span>
                  ) : null}
                </div>
                <div className="flex flex-1 items-center justify-center px-2 py-6">
                  <div className="space-y-2 text-center">
                    <p
                      dir={current.cardType === "en_fa" ? "rtl" : "ltr"}
                      className={cn(
                        "font-semibold leading-relaxed tracking-tight",
                        current.cardType === "en_fa" ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl",
                      )}
                    >
                      {current.back}
                    </p>
                    {current.word.personal_notes ? (
                      <p className="mx-auto max-w-sm text-xs leading-5 text-muted">
                        {current.word.personal_notes}
                      </p>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    speak(current.word.word, {
                      accent: profile.pronunciation_accent,
                      rate: settings.speech_rate,
                    });
                  }}
                  className="mx-auto flex items-center gap-1.5 text-[11px] text-muted hover:text-foreground"
                >
                  <Volume2 className="size-3.5" />
                  {t("dictionary.browserVoiceNote")}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5">
          {flipped ? (
            <div className="space-y-3">
              <p className="text-center text-xs font-medium text-muted">{t("flashcards.rateTitle")}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {RATINGS.map((rating) => (
                  <button
                    key={rating.value}
                    type="button"
                    disabled={ratingPending}
                    onClick={() => void rate(rating.value)}
                    className={cn(
                      "flex flex-col items-center gap-0.5 rounded-xl border px-3 py-2.5 transition-colors disabled:opacity-60",
                      rating.className,
                    )}
                  >
                    <span className="text-sm font-semibold">{t(rating.labelKey as never)}</span>
                    <span className="text-[10px] opacity-80">{t(rating.hintKey as never)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <Button className="w-full" size="lg" onClick={() => setFlipped(true)}>
              {t("flashcards.showAnswer")}
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Button>
          )}
        </div>
        <p className="mt-3 text-center text-[10px] text-muted">{t("flashcards.historyHint")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={t("flashcards.title")}
        description={t("flashcards.subtitle")}
        actions={
          <Badge variant="secondary" className="gap-1.5">
            <Layers className="size-3" />
            {t("flashcards.questionCount", { count: eligible })}
          </Badge>
        }
      />

      {vocabulary.length === 0 ? (
        <EmptyState
          icon={<Layers className="size-5" />}
          title={t("flashcards.noWordsTitle")}
          description={t("flashcards.noWordsDesc")}
          action={
            <Button asChild size="sm">
              <Link href="/dictionary">{t("vocabulary.emptyAction")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>{t("flashcards.configureTitle")}</CardTitle>
              <p className="text-sm text-muted">{t("flashcards.configureDesc")}</p>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <p className="text-sm font-medium">{t("flashcards.cardTypesLabel")}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CARD_TYPES.map((item) => {
                    const available = availableCount(
                      collectionWordIds
                        ? vocabulary.filter((word) => collectionWordIds.has(word.id))
                        : vocabulary,
                      item.value,
                    );
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setCardType(item.value)}
                        className={cn(
                          "flex flex-col items-start gap-1 rounded-xl border px-3 py-2.5 text-start transition-colors",
                          cardType === item.value
                            ? "border-primary bg-primary/[0.07] text-primary"
                            : "border-border bg-surface text-muted hover:bg-accent",
                          available === 0 && "opacity-60",
                        )}
                      >
                        <span className="text-[12px] font-medium">{t(item.labelKey as never)}</span>
                        <span className="text-[10px] tabular-nums">
                          {formatNumber(available, locale)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("flashcards.collectionLabel")} htmlFor="collection">
                  <Select
                    id="collection"
                    value={collectionId}
                    onChange={(event) => setCollectionId(event.target.value)}
                  >
                    <option value="all">{t("flashcards.allCollections")}</option>
                    {collections.map((collection) => (
                      <option key={collection.id} value={collection.id}>
                        {collection.title}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label={t("flashcards.countLabel")} htmlFor="count">
                  <Select id="count" value={count} onChange={(event) => setCount(event.target.value)}>
                    {[5, 10, 20, 50].map((value) => (
                      <option key={value} value={value}>
                        {formatNumber(value, locale)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Shuffle className="size-4 text-muted" />
                  <div>
                    <p className="text-sm font-medium">{t("flashcards.shuffleLabel")}</p>
                    <p className="text-[11px] text-muted">
                      {shuffle ? t("flashcards.shuffleOn") : t("flashcards.shuffleOff")}
                    </p>
                  </div>
                </div>
                <Switch checked={shuffle} onCheckedChange={setShuffle} aria-label={t("flashcards.shuffleLabel")} />
              </div>

              {eligible === 0 ? (
                <div className="rounded-xl border border-warning/30 bg-warning/8 p-3 text-xs leading-5 text-warning">
                  {cardType === "en_fa" || cardType === "fa_en"
                    ? t("flashcards.needTranslation")
                    : cardType === "word_definition"
                      ? t("flashcards.needDefinitions")
                      : t("flashcards.needExamples")}
                </div>
              ) : null}

              <Button className="w-full" size="lg" onClick={startSession} disabled={eligible === 0}>
                <Play className="size-4" />
                {t("flashcards.startSession")}
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{t("flashcards.settingsLabel")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { icon: Layers, label: t("flashcards.progressLabel", { current: 0, total: Number(count) }) },
                  { icon: Timer, label: t("flashcards.historyHint") },
                  { icon: Sparkles, label: t("flashcards.completeDesc") },
                ].map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <div key={index} className="flex items-start gap-2.5 text-xs leading-5 text-muted">
                      <Icon className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      {item.label}
                    </div>
                  );
                })}
                <div className="rounded-xl bg-accent/50 p-3 text-[11px] leading-5 text-muted">
                  {t("review.subtitle")}
                </div>
              </CardContent>
            </Card>

            <Button asChild variant="secondary" className="w-full">
              <Link href="/review">
                <BookOpen className="size-4" />
                {t("flashcards.backToSetup")}
                <ArrowLeft className="ms-auto size-3.5 rtl:rotate-180" />
              </Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
