"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Flame,
  Layers,
  ListChecks,
  Library,
  Plus,
  Repeat2,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useSession } from "@/components/providers/session-provider";
import { useDueWords, useLearningSnapshot } from "@/features/learning/api";
import {
  buildDailySeries,
  buildGrowthSeries,
  buildMasteryDistribution,
  computeDashboardStats,
  computeWeakWords,
} from "@/lib/analytics";
import {
  formatDate,
  formatDateKey,
  formatNumber,
  formatPercent,
  getDateKey,
  getWeekdayShort,
  greetingKey,
} from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  Progress,
  Skeleton,
  StatTile,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChartTip } from "@/components/charts/chart-tip";

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const status = useTranslations("status");
  const nav = useTranslations("navigation");
  const common = useTranslations("common");
  const locale = useLocale() as Locale;
  const { profile } = useSession();
  const snapshot = useLearningSnapshot();
  const dueQuery = useDueWords();

  const todayKey = getDateKey();
  const now = new Date();

  if (snapshot.isLoading) return <DashboardSkeleton />;

  if (snapshot.isError) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("greetingMorning")} description={t("subtitle")} />
        <EmptyState
          icon={<BookOpen className="size-5" />}
          title={common("error")}
          description={t("customizeHint")}
          action={
            <Button onClick={() => void snapshot.refetch()} variant="secondary">
              {common("retry")}
            </Button>
          }
        />
      </div>
    );
  }

  const data = snapshot.data;
  const vocabulary = data?.vocabulary ?? [];
  const reviews = data?.reviews ?? [];
  const quizzes = data?.quizSessions ?? [];
  const activity = data?.activity ?? [];

  const stats = computeDashboardStats(vocabulary, reviews, quizzes, activity, todayKey);
  const daily = buildDailySeries(vocabulary, reviews, quizzes, activity, 7, now);
  const growth = buildGrowthSeries(vocabulary, 30, now);
  const mastery = buildMasteryDistribution(vocabulary);
  const weakWords = computeWeakWords(vocabulary, 5);
  const dueWords = dueQuery.data ?? [];
  const recentlySaved = vocabulary.slice(0, 5);
  const goal = Math.max(1, profile.daily_goal);
  const doneToday = stats.newToday + stats.reviewsToday;
  const goalProgress = Math.min(100, Math.round((doneToday / goal) * 100));
  const remaining = Math.max(0, goal - doneToday);

  const weekly = daily.map((point) => ({
    ...point,
    day: getWeekdayShort(point.date, locale),
  }));

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow={`${formatDate(now, locale, { weekday: "long", day: "numeric", month: "long" })}`}
        title={`${t(greetingKey(now) as never)}, ${profile.display_name}`}
        description={t("subtitle")}
        actions={
          <>
            <Badge variant="secondary" className="gap-1.5">
              <Target className="size-3" />
              {t("levelLabel", { level: profile.learning_level })}
            </Badge>
            <Button asChild size="sm">
              <Link href="/vocabulary?new=1">
                <Plus className="size-4" />
                {nav("vocabulary")}
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={t("statsDue")}
          value={formatNumber(stats.due, locale)}
          hint={t("dueNowCount", { count: stats.due })}
          icon={<Repeat2 className="size-4" />}
          tone="primary"
        />
        <StatTile
          label={t("statsStreak")}
          value={t("streakDays", { count: stats.streak })}
          hint={t("todayProgress")}
          icon={<Flame className="size-4" />}
          tone="warning"
        />
        <StatTile
          label={t("statsTotal")}
          value={formatNumber(stats.total, locale)}
          hint={t("masteredProgress", {
            mastered: stats.mastered,
            total: stats.total,
          })}
          icon={<Library className="size-4" />}
        />
        <StatTile
          label={t("statsMastered")}
          value={formatNumber(stats.mastered, locale)}
          hint={t("percentComplete", { value: stats.total ? Math.round((stats.mastered / stats.total) * 100) : 0 })}
          icon={<Sparkles className="size-4" />}
          tone="success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>{t("todayProgress")}</CardTitle>
              <CardDescription>{t("goalLabel", { goal })}</CardDescription>
            </div>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary tabular-nums">
              {formatPercent(goalProgress, locale)}
            </span>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Progress value={goalProgress} label={t("todayProgress")} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted">{t("goalOf", { done: doneToday, goal })}</span>
                <span className={remaining === 0 ? "font-medium text-success" : "text-muted"}>
                  {remaining === 0 ? t("goalReached") : t("keepGoing", { remaining })}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: t("newWordsToday"), value: stats.newToday },
                { label: t("reviewsToday"), value: stats.reviewsToday },
                { label: t("totalReviews"), value: reviews.length },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-border bg-background p-3">
                  <p className="text-[11px] text-muted">{item.label}</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {formatNumber(item.value, locale)}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button asChild size="sm">
                <Link href="/review">
                  <Repeat2 className="size-4" />
                  {t("startReview")}
                </Link>
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link href="/flashcards">
                  <Layers className="size-4" />
                  {t("startFlashcards")}
                </Link>
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link href="/quizzes">
                  <ListChecks className="size-4" />
                  {t("startQuiz")}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("dueNow")}</CardTitle>
            <CardDescription>{t("dueNowCount", { count: stats.due })}</CardDescription>
          </CardHeader>
          <CardContent>
            {dueWords.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-success/10 text-success">
                  <Sparkles className="size-5" />
                </div>
                <p className="text-sm font-medium">{t("allCaughtUp")}</p>
                <p className="max-w-[220px] text-xs leading-5 text-muted">{t("allCaughtUpDesc")}</p>
                <Button asChild variant="secondary" size="sm" className="mt-2">
                  <Link href="/word-of-the-day">
                    <CalendarDays className="size-4" />
                    {nav("wordOfTheDay")}
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-1.5">
                {dueWords.slice(0, 5).map((word) => (
                  <Link
                    key={word.id}
                    href={`/dictionary/word/?w=${encodeURIComponent(word.normalized_word)}`}
                    className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-accent"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{word.word}</span>
                      <span className="block truncate text-[11px] text-muted">
                        {word.translation || word.phonetic || status(word.status)}
                      </span>
                    </span>
                    <ArrowRight className="size-3.5 shrink-0 text-muted rtl:rotate-180" />
                  </Link>
                ))}
                <Button asChild variant="secondary" size="sm" className="mt-2 w-full">
                  <Link href="/review">{t("startReview")}</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t("weeklyActivity")}</CardTitle>
            <CardDescription>{t("weeklyActivityDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {vocabulary.length === 0 && reviews.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center text-sm text-muted">
                {t("chartEmpty")}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weekly} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashNew" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="dashReview" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--success))" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="hsl(var(--success))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted))" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTip labelFormatter={(label) => String(label)} />} />
                  <Area
                    type="monotone"
                    dataKey="newWords"
                    name={t("newWordsChart")}
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#dashNew)"
                  />
                  <Area
                    type="monotone"
                    dataKey="reviews"
                    name={t("reviewedChart")}
                    stroke="hsl(var(--success))"
                    strokeWidth={2}
                    fill="url(#dashReview)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("masteryDistribution")}</CardTitle>
            <CardDescription>{t("masteryDistributionDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            {mastery.length === 0 ? (
              <p className="flex h-48 items-center justify-center text-center text-sm text-muted">
                {t("chartEmpty")}
              </p>
            ) : (
              <>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={mastery}
                        dataKey="value"
                        nameKey="labelKey"
                        innerRadius={44}
                        outerRadius={64}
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
                            valueFormatter={(value) =>
                              `${formatNumber(value, locale)} Â· ${formatPercent(
                                stats.total ? (value / stats.total) * 100 : 0,
                                locale,
                              )}`
                            }
                          />
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {mastery.map((entry) => (
                    <div key={entry.key} className="flex items-center gap-1.5 text-[11px]">
                      <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span className="truncate text-muted">{status(entry.key as never)}</span>
                      <span className="ms-auto font-semibold tabular-nums">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>{t("recentlySaved")}</CardTitle>
              <CardDescription>{t("noRecentActivity")}</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/vocabulary">
                {common("viewAll")}
                <ArrowRight className="size-3.5 rtl:rotate-180" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentlySaved.length === 0 ? (
              <EmptyState
                icon={<Library className="size-5" />}
                title={t("emptyDashboard")}
                description={t("emptyDashboardDesc")}
                action={
                  <Button asChild size="sm">
                    <Link href="/dictionary">{t("exploreDictionary")}</Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-border">
                {recentlySaved.map((word) => (
                  <Link
                    key={word.id}
                    href={`/dictionary/word/?w=${encodeURIComponent(word.normalized_word)}`}
                    className="flex items-center gap-3 py-3 transition-colors hover:bg-accent/40"
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                      {word.word.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{word.word}</p>
                      <p className="truncate text-[11px] text-muted">
                        {word.translation || word.phonetic || status(word.status)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        word.status === "mastered"
                          ? "success"
                          : word.status === "new"
                            ? "secondary"
                            : "default"
                      }
                    >
                      {status(word.status)}
                    </Badge>
                    <span className="hidden text-[11px] text-muted sm:block">
                      {formatDateKey(getDateKey(new Date(word.created_at)), locale)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("weakWords")}</CardTitle>
            <CardDescription>{t("weakWordsDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            {weakWords.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">{t("noSaved", {})}</p>
            ) : (
              <div className="space-y-3">
                {weakWords.map((word) => (
                  <Link
                    key={word.id}
                    href={`/dictionary/word/?w=${encodeURIComponent(word.normalized_word)}`}
                    className="block space-y-1.5 rounded-xl p-1 transition-colors hover:bg-accent/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{word.word}</span>
                      <span className="text-[11px] tabular-nums text-muted">{word.mastery_level}%</span>
                    </div>
                    <Progress value={word.mastery_level} className="h-1.5" />
                  </Link>
                ))}
                <Button asChild variant="secondary" size="sm" className="mt-1 w-full">
                  <Link href="/review">
                    <TrendingUp className="size-4" />
                    {t("startReview")}
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

