"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ListChecks,
  RefreshCw,
  Repeat2,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import { useLearningSnapshot } from "@/features/learning/api";
import { useQuizAnswers } from "@/features/quizzes/api";
import { useVocabulary } from "@/features/vocabulary/api";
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
} from "@/components/ui/card";
import { QUIZ_TYPES } from "@/lib/constants";
import {
  formatDate,
  formatDurationShort,
  formatNumber,
  formatPercent,
} from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export default function QuizResultPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <QuizResultContent />
    </Suspense>
  );
}

function QuizResultContent() {
  const searchParams = useSearchParams();
  const params = { id: searchParams.get("id") ?? "" };
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const snapshot = useLearningSnapshot();
  const answersQuery = useQuizAnswers(params?.id ?? null);
  const vocabularyQuery = useVocabulary();

  const session = snapshot.data?.quizSessions.find((item) => item.id === params?.id);
  const answers = answersQuery.data ?? [];
  const vocabulary = vocabularyQuery.data ?? [];
  const wordById = new Map(vocabulary.map((word) => [word.id, word]));

  if (snapshot.isLoading || answersQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-56" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="space-y-6 animate-fade-up">
        <Button asChild variant="ghost" size="sm" className="-ms-2 w-fit">
          <Link href="/quizzes">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {t("quizzes.backToQuizzes")}
          </Link>
        </Button>
        <EmptyState
          icon={<ListChecks className="size-5" />}
          title={t("quizzes.noHistory")}
          description={t("quizzes.noHistoryDesc")}
          action={
            <Button asChild size="sm">
              <Link href="/quizzes">{t("quizzes.newQuizCta")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const score = session.question_count
    ? Math.round((session.correct_count / session.question_count) * 100)
    : 0;
  const incorrect = answers.filter((answer) => !answer.is_correct);
  const unanswered = answers.filter((answer) => !answer.user_answer.trim()).length;
  const correct = answers.filter((answer) => answer.is_correct).length;
  const tone = score >= 80 ? "success" : score >= 50 ? "warning" : "danger";
  const toneClass =
    tone === "success"
      ? "bg-success/10 text-success"
      : tone === "warning"
        ? "bg-warning/10 text-warning"
        : "bg-danger/10 text-danger";

  const typeKeys = String(session.quiz_type ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ms-2">
          <Link href="/quizzes">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {t("quizzes.backToQuizzes")}
          </Link>
        </Button>
        <span className="text-[11px] text-muted">
          {t("quizzes.completedOn", {
            date: formatDate(session.completed_at, locale, {
              day: "numeric",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
          })}
        </span>
      </div>

      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 mesh-bg opacity-50" aria-hidden />
        <CardContent className="relative flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <PageHeader
              title={t("quizzes.resultsTitle")}
              description={t("quizzes.resultsSubtitle")}
            />
            <div className="flex flex-wrap gap-1.5">
              {typeKeys.map((key) => {
                const type = QUIZ_TYPES.find((item) => item.value === key);
                return type ? (
                  <Badge key={key} variant="secondary">
                    {t(type.labelKey as never)}
                  </Badge>
                ) : null;
              })}
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div
              className={cn(
                "flex size-32 shrink-0 flex-col items-center justify-center rounded-full border-4",
                tone === "success"
                  ? "border-success/25"
                  : tone === "warning"
                    ? "border-warning/25"
                    : "border-danger/25",
              )}
            >
              <span className={cn("text-3xl font-semibold tabular-nums", toneClass.split(" ")[1])}>
                {formatPercent(score, locale)}
              </span>
              <span className="text-[10px] uppercase tracking-[0.12em] text-muted">
                {t("quizzes.score")}
              </span>
            </div>

            <div className="space-y-3">
              {[
                {
                  icon: CheckCircle2,
                  label: t("quizzes.correct"),
                  value: formatNumber(correct, locale),
                  className: "text-success",
                },
                {
                  icon: XCircle,
                  label: t("quizzes.incorrect"),
                  value: formatNumber(answers.length - correct, locale),
                  className: "text-danger",
                },
                {
                  icon: Clock,
                  label: t("quizzes.time"),
                  value: formatDurationShort(session.duration_seconds, locale),
                  className: "text-muted",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-center gap-2 text-sm">
                    <Icon className={cn("size-4", item.className)} />
                    <span className="text-muted">{item.label}</span>
                    <span className="ms-auto font-semibold tabular-nums">{item.value}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>{t("quizzes.answerReview")}</CardTitle>
              <p className="mt-1 text-xs text-muted">
                {t("quizzes.questionOf", {
                  current: formatNumber(answers.length, locale),
                  total: formatNumber(session.question_count, locale),
                })}
              </p>
            </div>
            <Badge variant={tone === "success" ? "success" : tone === "warning" ? "warning" : "danger"}>
              {formatNumber(session.correct_count, locale)}/{formatNumber(session.question_count, locale)}
            </Badge>
          </CardHeader>
          <CardContent>
            {answers.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">{t("common.noData")}</p>
            ) : (
              <div className="divide-y divide-border">
                {answers.map((answer, index) => {
                  const word = answer.vocabulary_id
                    ? wordById.get(answer.vocabulary_id)
                    : null;
                  const type = QUIZ_TYPES.find(
                    (item) => item.value === answer.question_type,
                  );
                  return (
                    <div key={answer.id} className="space-y-2 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "flex size-6 items-center justify-center rounded-md text-[10px] font-semibold",
                            answer.is_correct
                              ? "bg-success/10 text-success"
                              : "bg-danger/10 text-danger",
                          )}
                        >
                          {index + 1}
                        </span>
                        {type ? (
                          <Badge variant="outline" className="text-[10px]">
                            {t(type.labelKey as never)}
                          </Badge>
                        ) : null}
                        {word ? (
                          <Link
                            href={`/dictionary/word/?w=${encodeURIComponent(word.normalized_word)}`}
                            className="text-sm font-medium hover:text-primary hover:underline"
                          >
                            {word.word}
                          </Link>
                        ) : null}
                      </div>
                      {answer.prompt && answer.prompt !== word?.word ? (
                        <p className="line-clamp-2 text-xs leading-5 text-muted">{answer.prompt}</p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-lg bg-accent/60 px-2 py-1" dir="auto">
                          {t("quizzes.yourAnswer")}:{" "}
                          <span className={answer.is_correct ? "text-success" : "text-danger"}>
                            {answer.user_answer || t("quizzes.unanswered")}
                          </span>
                        </span>
                        {!answer.is_correct ? (
                          <span className="rounded-lg bg-success/10 px-2 py-1 text-success" dir="auto">
                            {t("quizzes.correctAnswerIs", { answer: answer.correct_answer })}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{t("quizzes.incorrectWords")}</CardTitle>
              <Badge variant={incorrect.length > 0 ? "warning" : "success"}>
                {formatNumber(incorrect.length, locale)}
              </Badge>
            </CardHeader>
            <CardContent>
              {incorrect.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-6 text-center">
                  <Sparkles className="size-7 text-success" />
                  <p className="text-sm font-medium">{t("common.correct")}</p>
                  <p className="text-xs text-muted">{t("quizzes.reviewHint")}</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {Array.from(
                    new Map(
                      incorrect.map((answer) => [
                        answer.vocabulary_id ?? answer.prompt,
                        answer,
                      ]),
                    ).values(),
                  )
                    .slice(0, 10)
                    .map((answer) => {
                      const word = answer.vocabulary_id
                        ? wordById.get(answer.vocabulary_id)
                        : null;
                      return (
                        <div
                          key={answer.id}
                          className="flex items-center gap-2 rounded-xl border border-border bg-background px-2.5 py-2"
                        >
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger">
                            <Target className="size-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {word?.word ?? answer.prompt}
                            </p>
                            <p className="truncate text-[10px] text-muted">
                              {t("quizzes.correctAnswerIs", { answer: answer.correct_answer })}
                            </p>
                          </div>
                          {word ? (
                            <Link
                              href={`/dictionary/word/?w=${encodeURIComponent(word.normalized_word)}`}
                              className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-accent hover:text-foreground"
                              aria-label={t("common.open")}
                            >
                              <ArrowRight className="size-3.5 rtl:rotate-180" />
                            </Link>
                          ) : null}
                        </div>
                      );
                    })}
                </div>
              )}
              <Button asChild variant="secondary" size="sm" className="mt-3 w-full">
                <Link href="/review">
                  <Repeat2 className="size-4" />
                  {t("quizzes.reviewNow")}
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-dashed bg-surface/50">
            <CardContent className="space-y-2 p-4 text-xs leading-5 text-muted">
              <p className="flex items-center gap-2 font-medium text-foreground">
                <Target className="size-3.5 text-primary" />
                {t("quizzes.summary")}
              </p>
              <p>{t("quizzes.retryHint")}</p>
              <p>{t("quizzes.reviewHint")}</p>
              {unanswered > 0 ? (
                <p>
                  {t("quizzes.unanswered")}: {formatNumber(unanswered, locale)}
                </p>
              ) : null}
              <div className="pt-1">
                <Progress value={score} />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2">
            <Button asChild>
              <Link href="/quizzes">
                <RefreshCw className="size-4" />
                {t("quizzes.retryQuiz")}
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/dashboard">
                {t("common.backHome")}
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
