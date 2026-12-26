"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  ListChecks,
  Loader2,
  Play,
  Sparkles,
  Timer,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import { useLearningSnapshot } from "@/features/learning/api";
import { useSaveQuiz } from "@/features/quizzes/api";
import {
  buildQuestions,
  checkAnswer,
  questionTypesAvailable,
  type QuizQuestion,
} from "@/features/quizzes/engine";
import { useVocabulary } from "@/features/vocabulary/api";
import { useCollections } from "@/features/collections/api";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Progress,
  Skeleton,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { QUIZ_TYPES } from "@/lib/constants";
import { formatDate, formatNumber, formatPercent, getDateKey } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { speak } from "@/lib/speech";
import { cn, normalizeWord } from "@/lib/utils";
import type { QuizAnswer, QuizSession, QuizType } from "@/types/domain";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export default function QuizzesView() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { userId, profile, settings } = useSession();
  const vocabularyQuery = useVocabulary();
  const collectionsQuery = useCollections();
  const snapshot = useLearningSnapshot();
  const saveQuiz = useSaveQuiz();

  const [selectedTypes, setSelectedTypes] = useState<QuizType[]>(["multiple_choice"]);
  const [count, setCount] = useState("10");
  const [collectionId, setCollectionId] = useState("all");
  const [timed, setTimed] = useState(false);

  const [phase, setPhase] = useState<"setup" | "running">("setup");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState("");
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [seconds, setSeconds] = useState(30);
  const [exitOpen, setExitOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const submittingRef = useRef(false);

  const vocabulary = vocabularyQuery.data ?? [];
  const collections = collectionsQuery.data?.collections ?? [];
  const links = collectionsQuery.data?.links ?? [];
  const history = snapshot.data?.quizSessions ?? [];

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

  const availableTypes = useMemo(() => questionTypesAvailable(vocabulary), [vocabulary]);
  const pool = useMemo(
    () =>
      collectionWordIds
        ? vocabulary.filter((word) => collectionWordIds.has(word.id))
        : vocabulary,
    [vocabulary, collectionWordIds],
  );

  const current = questions[index] ?? null;
  const correctCount = answers.filter((answer) => answer.is_correct).length;

  useEffect(() => {
    if (phase !== "running" || feedback !== null) return;
    setSeconds(30);
    const timer = window.setInterval(() => {
      setSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, index, feedback]);

  useEffect(() => {
    if (phase !== "running" || feedback !== null || seconds > 0) return;
    if (submittingRef.current) return;
    const answer = selected;
    toast.info(t("quizzes.timedOut"));
    void submitAnswer(answer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, phase, feedback]);

  const toggleType = (type: QuizType) => {
    setSelectedTypes((types) =>
      types.includes(type) ? types.filter((item) => item !== type) : [...types, type],
    );
  };

  const start = () => {
    if (selectedTypes.length === 0) {
      toast.error(t("quizzes.selectAtLeast"));
      return;
    }
    const generated = buildQuestions(vocabulary, {
      types: selectedTypes,
      count: Number(count),
      collectionIds: collectionWordIds,
    });
    if (generated.length === 0) {
      toast.error(t("quizzes.notEnoughTitle"));
      return;
    }
    if (generated.length < Number(count)) {
      toast.info(t("quizzes.tooManyQuestions"));
    }
    setQuestions(generated);
    setIndex(0);
    setSelected("");
    setFeedback(null);
    setAnswers([]);
    setSessionId(crypto.randomUUID());
    setStartedAt(new Date());
    setSeconds(30);
    setPhase("running");
    submittingRef.current = false;
  };

  const submitAnswer = async (answer: string) => {
    if (!current || feedback !== null || submittingRef.current) return;
    submittingRef.current = true;
    const isCorrect = answer.trim() ? checkAnswer(current, answer) : false;
    const row: QuizAnswer = {
      id: crypto.randomUUID(),
      user_id: userId,
      session_id: sessionId,
      vocabulary_id: current.vocabularyId,
      question_type: current.type,
      prompt: current.prompt || current.statement || current.word,
      user_answer: answer,
      correct_answer: current.correctAnswer,
      is_correct: isCorrect,
      created_at: new Date().toISOString(),
    };
    setAnswers((values) => [...values, row]);
    setSelected(answer);
    setFeedback(isCorrect);
    setSeconds((value) => value);
    submittingRef.current = false;
  };

  const finish = async (finalAnswers: QuizAnswer[]) => {
    if (!startedAt) return;
    setSaving(true);
    const completedAt = new Date();
    const session: QuizSession = {
      id: sessionId,
      user_id: userId,
      quiz_type: selectedTypes.join(","),
      config: {
        types: selectedTypes,
        count: questions.length,
        collectionId: collectionId === "all" ? null : collectionId,
        timed,
        difficulty: null,
      },
      question_count: questions.length,
      correct_count: finalAnswers.filter((answer) => answer.is_correct).length,
      duration_seconds: Math.max(0, Math.round((completedAt.getTime() - startedAt.getTime()) / 1000)),
      completed_at: completedAt.toISOString(),
      created_at: startedAt.toISOString(),
    };

    try {
      await saveQuiz.mutateAsync({ session, answers: finalAnswers });
      toast.success(t("notifications.quizComplete"));
      router.push(`/quizzes/view/?id=${sessionId}`);
    } catch {
      toast.error(t("errors.saveFailed"));
      setSaving(false);
    }
  };

  const next = () => {
    if (feedback === null) return;
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setSelected("");
      setFeedback(null);
      setSeconds(30);
    } else {
      void finish(answers);
    }
  };

  const playWord = () => {
    if (!current) return;
    speak(current.word, {
      accent: profile.pronunciation_accent,
      rate: settings.speech_rate,
    });
  };

  if (vocabularyQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (phase === "running" && current) {
    const isTrueFalse = current.type === "true_false";
    const isSpelling = current.type === "spelling";
    const labels =
      current.type === "multiple_choice" || current.type === "matching"
        ? t("quizzes.matchingPrompt", { word: current.word })
        : null;
    const isCorrect = feedback === true;

    return (
      <div className="mx-auto max-w-3xl animate-fade-up">
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" className="-ms-2" onClick={() => setExitOpen(true)}>
            <X className="size-4" />
            {t("quizzes.exitConfirm")}
          </Button>
          <div className="flex items-center gap-2">
            {timed ? (
              <Badge variant={seconds <= 5 ? "danger" : "secondary"} className="gap-1 tabular-nums">
                <Clock className="size-3" />
                {t("quizzes.timeLeft", { seconds: formatNumber(seconds, locale) })}
              </Badge>
            ) : null}
            <span className="text-xs tabular-nums text-muted">
              {t("quizzes.questionOf", {
                current: formatNumber(index + 1, locale),
                total: formatNumber(questions.length, locale),
              })}
            </span>
          </div>
        </div>

        <Progress value={(index / questions.length) * 100} className="mt-3" />

        <Card className="mt-5">
          <CardHeader className="border-b border-border">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="secondary">
                {t(QUIZ_TYPES.find((item) => item.value === current.type)!.labelKey as never)}
              </Badge>
              <span className="text-[11px] text-muted">
                {t("quizzes.questionProgress", { answered: formatNumber(answers.length, locale) })}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 p-6 sm:p-8">
            {current.type === "listening" || current.type === "spelling" ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Volume2 className="size-8" />
                </span>
                <p className="text-sm text-muted">
                  {current.type === "listening" ? t("quizzes.listeningPrompt") : t("quizzes.spellPrompt")}
                </p>
                <Button type="button" size="sm" variant="secondary" onClick={playWord}>
                  <Play className="size-3.5" />
                  {t("quizzes.playAgain")}
                </Button>
              </div>
            ) : null}

            {current.type === "definition_matching" ? (
              <div className="text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {t("quizzes.definitionPrompt")}
                </p>
                <p className="mt-3 text-lg font-medium leading-8">{current.prompt}</p>
              </div>
            ) : null}

            {current.type === "fill_blank" ? (
              <div className="text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {t("quizzes.fillBlankPrompt")}
                </p>
                <p className="force-ltr mx-auto mt-3 max-w-xl text-lg font-medium leading-8">
                  {current.prompt}
                </p>
              </div>
            ) : null}

            {current.type === "synonym" ? (
              <div className="text-center">
                <p className="text-lg font-medium leading-8">
                  {t("quizzes.synonymPrompt", { word: current.prompt })}
                </p>
              </div>
            ) : null}

            {current.type === "antonym" ? (
              <div className="text-center">
                <p className="text-lg font-medium leading-8">
                  {t("quizzes.antonymPrompt", { word: current.prompt })}
                </p>
              </div>
            ) : null}

            {current.type === "true_false" ? (
              <div className="text-center">
                <h2 className="text-3xl font-semibold tracking-tight">{current.word}</h2>
                <p className="mt-3 text-sm leading-7 text-muted">{current.statement}</p>
              </div>
            ) : null}

            {current.type === "multiple_choice" || current.type === "matching" || current.type === "listening" ? (
              <h2
                className={cn(
                  "text-center font-semibold tracking-tight",
                  current.type === "listening" ? "text-lg text-muted" : "text-3xl",
                )}
              >
                {current.type === "listening" ? labels : current.prompt}
              </h2>
            ) : null}

            {isSpelling ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (feedback === null) void submitAnswer(selected);
                }}
                className="mx-auto max-w-sm space-y-3"
              >
                <Input
                  value={selected}
                  onChange={(event) => setSelected(event.target.value)}
                  disabled={feedback !== null}
                  autoFocus
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={t("quizzes.spellingPlaceholder")}
                  className="force-ltr text-center text-lg tracking-wide"
                  aria-label={t("quizzes.spellingPrompt")}
                />
                {feedback === null ? (
                  <Button type="submit" className="w-full">
                    {t("quizzes.submitAnswer")}
                  </Button>
                ) : null}
              </form>
            ) : (
              <div
                className={cn(
                  "grid gap-2",
                  isTrueFalse || current.options.length <= 2 ? "sm:grid-cols-2" : "sm:grid-cols-2",
                )}
              >
                {current.options.map((option, optionIndex) => {
                  const isSelected = selected === option;
                  const showCorrect = feedback !== null && option === current.correctAnswer;
                  const showWrong = feedback !== null && isSelected && !isCorrect;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={feedback !== null}
                      onClick={() => setSelected(option)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-start text-sm transition-colors",
                        showCorrect
                          ? "border-success/50 bg-success/10 text-success"
                          : showWrong
                            ? "border-danger/50 bg-danger/10 text-danger"
                            : isSelected
                              ? "border-primary bg-primary/[0.07] text-primary"
                              : "border-border bg-surface text-foreground hover:bg-accent/60",
                      )}
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-current/20 text-[10px] font-semibold">
                        {showCorrect ? (
                          <Check className="size-3.5" />
                        ) : showWrong ? (
                          <X className="size-3.5" />
                        ) : (
                          LETTERS[optionIndex]
                        )}
                      </span>
                      <span dir="auto" className="min-w-0 flex-1">
                        {isTrueFalse
                          ? option === "true"
                            ? t("quizzes.trueLabel")
                            : t("quizzes.falseLabel")
                          : option}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {feedback !== null ? (
              <div
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-3 text-sm",
                  isCorrect
                    ? "border-success/30 bg-success/8 text-success"
                    : "border-danger/30 bg-danger/8 text-danger",
                )}
              >
                {isCorrect ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0" />
                )}
                <div className="space-y-1">
                  <p className="font-medium">{isCorrect ? t("common.correct") : t("common.incorrect")}</p>
                  {!isCorrect ? (
                    <p className="text-xs opacity-90">
                      {t("quizzes.correctAnswerIs", { answer: current.correctAnswer })}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              {feedback === null && !isSpelling ? (
                <Button
                  onClick={() => void submitAnswer(selected)}
                  disabled={!selected || seconds === 0}
                >
                  {t("quizzes.submitAnswer")}
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Button>
              ) : feedback !== null ? (
                <Button onClick={next} disabled={saving}>
                  {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                  {index + 1 >= questions.length ? t("quizzes.finish") : t("quizzes.nextQuestion")}
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <ConfirmDialog
          open={exitOpen}
          onOpenChange={setExitOpen}
          title={t("quizzes.exitConfirm")}
          description={t("quizzes.confirmExit")}
          confirmLabel={t("quizzes.exitConfirm")}
          onConfirm={() => {
            setExitOpen(false);
            setPhase("setup");
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={t("quizzes.title")}
        description={t("quizzes.subtitle")}
        actions={
          <Badge variant="secondary" className="gap-1.5">
            <ListChecks className="size-3" />
            {t("quizzes.historyTitle")}
          </Badge>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("quizzes.setupTitle")}</CardTitle>
            <p className="text-sm text-muted">{t("quizzes.setupDesc")}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{t("quizzes.typesLabel")}</p>
                <span className="text-[11px] text-muted">
                  {formatNumber(selectedTypes.length, locale)}
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {QUIZ_TYPES.map((type) => {
                  const available = availableTypes.includes(type.value);
                  const checked = selectedTypes.includes(type.value);
                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => toggleType(type.value)}
                      disabled={!available}
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-start transition-colors",
                        checked
                          ? "border-primary bg-primary/[0.06]"
                          : "border-border bg-surface hover:bg-accent/60",
                        !available && "cursor-not-allowed opacity-45",
                      )}
                      aria-pressed={checked}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border",
                          checked ? "border-primary bg-primary text-primary-foreground" : "border-border",
                        )}
                      >
                        {checked ? <Check className="size-3" /> : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12px] font-medium">{t(type.labelKey as never)}</span>
                        <span className="mt-0.5 block text-[10px] leading-4 text-muted">
                          {t(type.descKey as never)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("quizzes.questionCount")} htmlFor="quiz-count">
                <Select id="quiz-count" value={count} onChange={(event) => setCount(event.target.value)}>
                  {[5, 10, 15, 20].map((value) => (
                    <option key={value} value={value}>
                      {formatNumber(value, locale)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("quizzes.collection")} htmlFor="quiz-collection">
                <Select
                  id="quiz-collection"
                  value={collectionId}
                  onChange={(event) => setCollectionId(event.target.value)}
                >
                  <option value="all">{t("quizzes.untimed")}</option>
                  {collections.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.title}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Timer className="size-4 text-muted" />
                <div>
                  <p className="text-sm font-medium">{t("quizzes.timedMode")}</p>
                  <p className="text-[11px] text-muted">{t("quizzes.timedDesc")}</p>
                </div>
              </div>
              <Switch checked={timed} onCheckedChange={setTimed} aria-label={t("quizzes.timedMode")} />
            </div>

            {pool.length < 4 ? (
              <div className="rounded-xl border border-warning/30 bg-warning/8 p-3 text-xs leading-5 text-warning">
                {t("quizzes.notEnoughDesc")}
              </div>
            ) : null}
            {selectedTypes.some((type) => !availableTypes.includes(type)) ? (
              <p className="text-[11px] leading-5 text-muted">{t("quizzes.dataNeeded")}</p>
            ) : null}

            <Button
              className="w-full"
              size="lg"
              onClick={start}
              disabled={selectedTypes.length === 0 || pool.length < 4}
            >
              <Sparkles className="size-4" />
              {t("quizzes.generateQuiz")}
            </Button>
            <p className="text-center text-[10px] text-muted">{t("quizzes.retryHint")}</p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t("quizzes.historyTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <div className="py-6 text-center">
                  <ListChecks className="mx-auto size-7 text-muted" />
                  <p className="mt-2 text-sm font-medium">{t("quizzes.noHistory")}</p>
                  <p className="mt-1 text-xs text-muted">{t("quizzes.noHistoryDesc")}</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {history.slice(0, 8).map((session) => {
                    const score = session.question_count
                      ? Math.round((session.correct_count / session.question_count) * 100)
                      : 0;
                    return (
                      <Link
                        key={session.id}
                        href={`/quizzes/view/?id=${session.id}`}
                        className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-accent/60"
                      >
                        <span
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold tabular-nums",
                            score >= 80
                              ? "bg-success/10 text-success"
                              : score >= 50
                                ? "bg-warning/10 text-warning"
                                : "bg-danger/10 text-danger",
                          )}
                        >
                          {score}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium">
                            {formatDate(session.completed_at, locale)}
                          </span>
                          <span className="block text-[10px] text-muted">
                            {t("quizzes.historyScore")}: {session.correct_count}/{session.question_count}
                          </span>
                        </span>
                        <ArrowRight className="size-3.5 text-muted rtl:rotate-180" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-dashed bg-surface/50">
            <CardContent className="space-y-2 p-4 text-xs leading-5 text-muted">
              <p className="flex items-center gap-2 font-medium text-foreground">
                <CheckCircle2 className="size-3.5 text-success" />
                {t("quizzes.summary")}
              </p>
              <p>{t("quizzes.retryHint")}</p>
              <p>{t("quizzes.dataNeeded")}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
