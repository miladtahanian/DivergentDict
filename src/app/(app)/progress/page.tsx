"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flame,
  Library,
  ListChecks,
  Repeat2,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useLearningSnapshot } from "@/features/learning/api";
import { ChartTip } from "@/components/charts/chart-tip";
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
import {
  buildActivityHeatmap,
  buildDailySeries,
  buildGrowthSeries,
  buildMasteryDistribution,
  buildQuizTrend,
  computeRangeStats,
  computeWeakWords,
} from "@/lib/analytics";
import {
  dateKeyOffset,
  daysBetweenKeys,
  formatDateKey,
  formatDurationShort,
  formatNumber,
  formatPercent,
  getDateKey,
  getWeekdayShort,
} from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Range = 7 | 30 | 90 | "all";

function longestStreak(dates: string[]): number {
  const unique = Array.from(new Set(dates)).sort();
  if (unique.length === 0) return 0;
  let best = 1;
  let current = 1;
  for (let i = 1; i < unique.length; i += 1) {
    const gap = daysBetweenKeys(unique[i - 1]!, unique[i]!);
    if (gap === 1) {
      current += 1;
      best = Math.max(best, current);
    } else if (gap > 1) {
      current = 1;
    }
  }
  return best;
}

function heatLevel(count: number): string {
  if (count <= 0) return "bg-accent/50";
  if (count < 3) return "bg-primary/25";
  if (count < 6) return "bg-primary/45";
  if (count < 12) return "bg-primary/65";
  return "bg-primary";
}

export default function ProgressPage() {
  const t = useTranslations("analytics");
  const common = useTranslations("common");
  const nav = useTranslations("navigation");
  const statusT = useTranslations("status");
  const locale = useLocale() as Locale;
  const snapshot = useLearningSnapshot();
  const [range, setRange] = useState<Range>(30);

  const data = snapshot.data;
  const vocabulary = data?.vocabulary ?? [];
  const reviews = data?.reviews ?? [];
  const quizzes = data?.quizSessions ?? [];
  const activity = data?.activity ?? [];

  const stats = useMemo(() => {
    const allDates: string[] = [
      ...activity
        .filter((item) => item.count > 0 || item.study_seconds > 0)
        .map((item) => item.activity_date),
      ...reviews.map((review) => getDateKey(new Date(review.reviewed_at))),
      ...vocabulary.map((word) => getDateKey(new Date(word.created_at))),
    ];
    const rangeStats = computeRangeStats(
      reviews,
      activity,
      range === "all" ? null : range,
    );
    const studyToday = activity
      .filter((item) => item.activity_date === getDateKey())
      .reduce((sum, item) => sum + item.study_seconds, 0);
    const weekStart = dateKeyOffset(-6);
    const monthStart = dateKeyOffset(-29);
    const studyWeek = activity
      .filter((item) => item.activity_date >= weekStart)
      .reduce((sum, item) => sum + item.study_seconds, 0);
    const studyMonth = activity
      .filter((item) => item.activity_date >= monthStart)
      .reduce((sum, item) => sum + item.study_seconds, 0);
    return {
      ...rangeStats,
      studyToday,
      studyWeek,
      studyMonth,
      longest: longestStreak(allDates),
      totalStudy: activity.reduce((sum, item) => sum + item.study_seconds, 0),
      mastered: vocabulary.filter((word) => word.status === "mastered").length,
      learned: vocabulary.filter((word) => word.status !== "new").length,
    };
  }, [activity, reviews, vocabulary, range]);

  const days = range === "all" ? 90 : range;
  const daily = buildDailySeries(vocabulary, reviews, quizzes, activity, days);
  const growth = buildGrowthSeries(vocabulary, days);
  const mastery = buildMasteryDistribution(vocabulary);
  const quizTrend = buildQuizTrend(quizzes, days);
  const heatmap = buildActivityHeatmap(activity, reviews, 91);
  const weakWords = computeWeakWords(vocabulary, 8);
  const scoredQuizzes = quizzes.filter((session) => session.question_count > 0);
  const quizAverage = scoredQuizzes.length
    ? Math.round(
        scoredQuizzes.reduce(
          (sum, session) => sum + (session.correct_count / session.question_count) * 100,
          0,
        ) / scoredQuizzes.length,
      )
    : null;

  const activityData = daily.map((point) => ({
    ...point,
    label: formatDateKey(point.date, locale),
    day: getWeekdayShort(point.date, locale),
  }));
  const growthData = growth.map((point) => ({
    ...point,
    label: formatDateKey(point.date, locale),
  }));
  const quizData = quizTrend.map((point) => ({
    ...point,
    label: formatDateKey(point.date, locale),
  }));

  if (snapshot.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (snapshot.isError) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("title")} description={t("subtitle")} />
        <EmptyState
          icon={<BarChart3 className="size-5" />}
          title={common("error")}
          description={t("filterHint")}
          action={
            <Button variant="secondary" onClick={() => void snapshot.refetch()}>
              {common("retry")}
            </Button>
          }
        />
      </div>
    );
  }

  const empty = vocabulary.length === 0 && reviews.length === 0 && quizzes.length === 0;

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { value: 7, label: t("range7") },
                { value: 30, label: t("range30") },
                { value: 90, label: t("range90") },
                { value: "all", label: t("rangeAll") },
              ] as { value: Range; label: string }[]
            ).map((option) => (
              <button
                key={String(option.value)}
                type="button"
                onClick={() => setRange(option.value)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                  range === option.value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-surface text-muted hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        }
      />

      {empty ? (
        <EmptyState
          icon={<Activity className="size-5" />}
          title={t("noData")}
          description={t("noDataDesc")}
          action={
            <Button asChild size="sm">
              <Link href="/dictionary">{nav("dictionary")}</Link>
            </Button>
          }
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={t("totalWords")}
          value={formatNumber(vocabulary.length, locale)}
          hint={t("learned") + ": " + formatNumber(stats.learned, locale)}
          icon={<Library className="size-4" />}
          tone="primary"
        />
        <StatTile
          label={t("mastered")}
          value={formatNumber(stats.mastered, locale)}
          hint={t("reviewAccuracy") + ": " + formatPercent(stats.accuracy, locale)}
          icon={<Sparkles className="size-4" />}
          tone="success"
        />
        <StatTile
          label={t("quizPerformance")}
          value={quizAverage !== null ? formatPercent(quizAverage, locale) : "—"}
          hint={t("quizSessions", { count: quizzes.length })}
          icon={<ListChecks className="size-4" />}
          tone="warning"
        />
        <StatTile
          label={t("studyTime")}
          value={formatDurationShort(stats.totalStudy, locale)}
          hint={t("studyToday") + ": " + formatDurationShort(stats.studyToday, locale)}
          icon={<Clock className="size-4" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="size-4 text-primary" />
              {t("activityTitle")}
            </CardTitle>
            <p className="text-xs text-muted">{t("activityDesc")}</p>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="progressNew" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="progressReview" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--success))" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="hsl(var(--success))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis
                  dataKey={days <= 7 ? "day" : "label"}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted))" }}
                  axisLine={false}
                  tickLine={false}
                  interval={days > 30 ? Math.ceil(days / 8) : 0}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "hsl(var(--muted))" }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<ChartTip labelFormatter={(label) => String(label)} />} />
                <Area
                  type="monotone"
                  dataKey="newWords"
                  name={t("newWords")}
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  fill="url(#progressNew)"
                />
                <Area
                  type="monotone"
                  dataKey="reviews"
                  name={t("reviews")}
                  stroke="hsl(var(--success))"
                  strokeWidth={2}
                  fill="url(#progressReview)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("masteryTitle")}</CardTitle>
            <p className="text-xs text-muted">{t("masteryDesc")}</p>
          </CardHeader>
          <CardContent>
            {mastery.length === 0 ? (
              <p className="flex h-48 items-center justify-center text-sm text-muted">
                {t("noData")}
              </p>
            ) : (
              <>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={mastery}
                        dataKey="value"
                        nameKey="labelKey"
                        innerRadius={48}
                        outerRadius={70}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {mastery.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={
                          <ChartTip
                            valueFormatter={(value, name) =>
                              `${statusT((name.replace(/^status\./, "") || "new") as never)} · ${formatNumber(value, locale)}`
                            }
                          />
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-1 space-y-1.5">
                  {mastery.map((entry) => (
                    <div key={entry.key} className="flex items-center gap-2 text-[11px]">
                      <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span className="text-muted">{statusT(entry.key as never)}</span>
                      <span className="ms-auto font-semibold tabular-nums">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              {t("growthTitle")}
            </CardTitle>
            <p className="text-xs text-muted">{t("growthDesc")}</p>
          </CardHeader>
          <CardContent className="h-60">
            {vocabulary.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-muted">
                {t("noData")}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="progressGrowth" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted))" }}
                    axisLine={false}
                    tickLine={false}
                    interval={Math.ceil(days / 6)}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "hsl(var(--muted))" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    content={
                      <ChartTip
                        labelFormatter={(label) => String(label)}
                        valueFormatter={(value) => formatNumber(value, locale)}
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name={t("words")}
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#progressGrowth)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="size-4 text-warning" />
              {t("quizTitle")}
            </CardTitle>
            <p className="text-xs text-muted">{t("quizDesc")}</p>
          </CardHeader>
          <CardContent className="h-60">
            {quizData.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-muted">
                {t("noData")}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={quizData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted))" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: "hsl(var(--muted))" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={
                      <ChartTip
                        labelFormatter={(label) => String(label)}
                        valueFormatter={(value) => formatPercent(value, locale)}
                      />
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    name={t("avgScore")}
                    stroke="hsl(var(--primary))"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="size-4 text-primary" />
              {t("calendarTitle")}
            </CardTitle>
            <p className="text-xs text-muted">{t("calendarDesc")}</p>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-muted">
            {t("less")}
            {["bg-accent/50", "bg-primary/25", "bg-primary/45", "bg-primary/65", "bg-primary"].map(
              (level) => (
                <span key={level} className={cn("size-2.5 rounded-[3px]", level)} />
              ),
            )}
            {t("more")}
          </div>
        </CardHeader>
        <CardContent>
          {heatmap.length === 0 || heatmap.every((day) => day.count === 0) ? (
            <p className="py-4 text-center text-sm text-muted">{t("heatmapEmpty")}</p>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="grid grid-flow-col grid-rows-7 gap-1">
                {heatmap.map((day) => (
                  <div
                    key={day.date}
                    title={`${formatDateKey(day.date, locale)} · ${day.count}`}
                    className={cn("size-3 rounded-[3px]", heatLevel(day.count))}
                  />
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SadFaceIcon />
              {t("weakWords")}
            </CardTitle>
            <p className="text-xs text-muted">{t("weakWordsDesc")}</p>
          </CardHeader>
          <CardContent>
            {weakWords.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">{t("noWeakWords")}</p>
            ) : (
              <div className="space-y-3">
                {weakWords.map((word) => (
                  <Link
                    key={word.id}
                    href={`/dictionary/word/?w=${encodeURIComponent(word.normalized_word)}`}
                    className="block space-y-1.5 rounded-xl p-1 transition-colors hover:bg-accent/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{word.word}</span>
                      <span className="text-[11px] tabular-nums text-muted">
                        {word.mastery_level}%
                      </span>
                    </div>
                    <Progress value={word.mastery_level} className="h-1.5" />
                  </Link>
                ))}
              </div>
            )}
            <Button asChild variant="secondary" size="sm" className="mt-3 w-full">
              <Link href="/review">
                <Repeat2 className="size-4" />
                {nav("review")}
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("detailedStats")}</CardTitle>
            <p className="text-xs text-muted">{t("filterHint")}</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                icon: Clock,
                label: t("studyTime"),
                value: formatDurationShort(stats.studySeconds, locale),
              },
              {
                icon: Flame,
                label: t("streak"),
                value: t("streakDays", { count: stats.longest }),
              },
              {
                icon: Repeat2,
                label: t("reviews"),
                value: formatNumber(stats.reviews, locale),
              },
              {
                icon: CheckCircle2,
                label: t("reviewAccuracy"),
                value: formatPercent(stats.accuracy, locale),
              },
              {
                icon: BookOpen,
                label: t("thisWeek"),
                value: formatDurationShort(stats.studyWeek, locale),
              },
              {
                icon: CalendarDays,
                label: t("thisMonth"),
                value: formatDurationShort(stats.studyMonth, locale),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center gap-2.5 text-sm">
                  <Icon className="size-4 text-muted" />
                  <span className="text-muted">{item.label}</span>
                  <span className="ms-auto font-semibold tabular-nums">{item.value}</span>
                </div>
              );
            })}
            <div className="pt-1">
              <Badge variant="secondary" className="gap-1">
                <ArrowRight className="size-3 rtl:rotate-180" />
                {t("filterHint")}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function SadFaceIcon() {
  return <Activity className="size-4 text-warning" />;
}
