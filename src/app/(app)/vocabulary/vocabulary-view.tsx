"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  CalendarClock,
  Check,
  Filter,
  Library,
  ListFilter,
  Pencil,
  Plus,
  Repeat2,
  Search,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import { useDeleteVocabulary, useVocabulary } from "@/features/vocabulary/api";
import { WordFormDialog } from "@/components/vocabulary/word-form-dialog";
import { WordDetailsDialog } from "@/components/vocabulary/word-details-dialog";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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
import { getDueVocabulary } from "@/lib/analytics";
import { formatRelativeTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { STATUS_LABEL_KEY, VOCABULARY_STATUSES } from "@/lib/constants";
import type { VocabularyStatus, VocabularyWord } from "@/types/domain";
import { localizedCollator } from "@/lib/format";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";

type SortKey = "recent" | "alphabetical" | "mastery" | "difficulty" | "nextReview";

export default function VocabularyView() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, settings } = useSession();
  const vocabularyQuery = useVocabulary();
  const deleteWord = useDeleteVocabulary();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<VocabularyStatus | "all">("all");
  const [tag, setTag] = useState("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VocabularyWord | null>(null);
  const [details, setDetails] = useState<VocabularyWord | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VocabularyWord | null>(null);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditing(null);
      setFormOpen(true);
      router.replace("/vocabulary/");
    }
  }, [searchParams, router]);

  const words = vocabularyQuery.data ?? [];

  const counts = useMemo(
    () => ({
      total: words.length,
      mastered: words.filter((word) => word.status === "mastered").length,
      learning: words.filter((word) => ["learning", "reviewing", "familiar"].includes(word.status)).length,
      due: getDueVocabulary(words).length,
    }),
    [words],
  );

  const allTags = useMemo(
    () => Array.from(new Set(words.flatMap((word) => word.tags))).sort(),
    [words],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const collator = localizedCollator(locale);
    const result = words.filter((word) => {
      if (status !== "all" && word.status !== status) return false;
      if (tag !== "all" && !word.tags.includes(tag)) return false;
      if (!term) return true;
      return (
        word.word.toLowerCase().includes(term) ||
        word.normalized_word.includes(term) ||
        (word.translation ?? "").includes(search.trim()) ||
        word.tags.some((item) => item.toLowerCase().includes(term)) ||
        word.personal_notes?.toLowerCase().includes(term) === true
      );
    });

    return result.sort((a, b) => {
      switch (sort) {
        case "alphabetical":
          return collator.compare(a.word, b.word);
        case "mastery":
          return a.mastery_level - b.mastery_level;
        case "difficulty":
          return b.difficulty - a.difficulty;
        case "nextReview": {
          const aTime = a.next_review_at ? new Date(a.next_review_at).getTime() : 0;
          const bTime = b.next_review_at ? new Date(b.next_review_at).getTime() : 0;
          return aTime - bTime;
        }
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });
  }, [words, search, status, tag, sort, locale]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (word: VocabularyWord) => {
    setDetailsOpen(false);
    setEditing(word);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteWord.mutateAsync(deleteTarget.id);
      toast.success(t("notifications.wordDeleted"));
      setDeleteTarget(null);
      setDetailsOpen(false);
    } catch {
      toast.error(t("errors.deleteFailed"));
    }
  };

  if (vocabularyQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={t("vocabulary.title")}
        description={t("vocabulary.subtitle")}
        actions={
          <>
            {counts.due > 0 ? (
              <Button asChild variant="secondary" size="sm">
                <Link href="/review">
                  <Repeat2 className="size-4" />
                  {t("vocabulary.dueCount", { count: counts.due })}
                </Link>
              </Button>
            ) : null}
            <Button onClick={openCreate} size="sm">
              <Plus className="size-4" />
              {t("vocabulary.addWord")}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={t("vocabulary.totalSaved")}
          value={counts.total}
          icon={<Library className="size-4" />}
          tone="primary"
        />
        <StatTile
          label={t("vocabulary.masteredCount")}
          value={counts.mastered}
          icon={<Check className="size-4" />}
          tone="success"
        />
        <StatTile
          label={t("dashboard.statsLearning")}
          value={counts.learning}
          icon={<ListFilter className="size-4" />}
          tone="warning"
        />
        <StatTile
          label={t("dashboard.statsDue")}
          value={counts.due}
          icon={<CalendarClock className="size-4" />}
        />
      </div>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-2 lg:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("vocabulary.searchPlaceholder")}
                className="ps-9"
                aria-label={t("common.search")}
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute inset-y-0 end-2 my-auto flex size-7 items-center justify-center rounded-lg text-muted hover:bg-accent"
                  aria-label={t("common.clear")}
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <Select
                value={status}
                onChange={(event) => setStatus(event.target.value as VocabularyStatus | "all")}
                className="w-full sm:w-40"
                aria-label={t("vocabulary.allStatuses")}
              >
                <option value="all">{t("vocabulary.allStatuses")}</option>
                {VOCABULARY_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {t(STATUS_LABEL_KEY[item] as never)}
                  </option>
                ))}
              </Select>

              <Select
                value={tag}
                onChange={(event) => setTag(event.target.value)}
                className="w-full sm:w-40"
                aria-label={t("vocabulary.tagsFilter")}
              >
                <option value="all">{t("vocabulary.allTags")}</option>
                {allTags.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>

              <Select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="w-full sm:w-44"
                aria-label={t("common.sort")}
              >
                <option value="recent">{t("vocabulary.sortRecent")}</option>
                <option value="alphabetical">{t("vocabulary.sortAlphabetical")}</option>
                <option value="mastery">{t("vocabulary.sortMastery")}</option>
                <option value="difficulty">{t("vocabulary.sortDifficulty")}</option>
                <option value="nextReview">{t("vocabulary.sortNextReview")}</option>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>
              {search || status !== "all" || tag !== "all"
                ? t("vocabulary.filteredCount", { shown: filtered.length, total: words.length })
                : t("vocabulary.count", { count: words.length })}
            </span>
            {search || status !== "all" || tag !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatus("all");
                  setTag("all");
                }}
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                <Filter className="size-3" />
                {t("vocabulary.clearFilters")}
              </button>
            ) : null}
          </div>

          {words.length === 0 ? (
            <EmptyState
              icon={<Library className="size-5" />}
              title={t("vocabulary.emptyTitle")}
              description={t("vocabulary.emptyDesc")}
              action={
                <div className="flex gap-2">
                  <Button asChild size="sm">
                    <Link href="/dictionary">{t("vocabulary.emptyAction")}</Link>
                  </Button>
                  <Button size="sm" variant="secondary" onClick={openCreate}>
                    <Plus className="size-4" />
                    {t("vocabulary.addManually")}
                  </Button>
                </div>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="size-5" />}
              title={t("vocabulary.noResultsTitle")}
              description={t("vocabulary.noResultsDesc")}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setStatus("all");
                    setTag("all");
                  }}
                >
                  {t("vocabulary.clearFilters")}
                </Button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-border">
              <div className="hidden grid-cols-[minmax(0,2.2fr)_1fr_1fr_0.7fr_auto] gap-3 border-b border-border bg-background px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted lg:grid">
                <span>{t("common.word")}</span>
                <span>{t("common.translation")}</span>
                <span>{t("vocabulary.masteryLevel")}</span>
                <span>{t("vocabulary.nextReview")}</span>
                <span className="w-16" />
              </div>
              <div className="divide-y divide-border">
                {filtered.map((word) => (
                  <div
                    key={word.id}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40 lg:grid-cols-[minmax(0,2.2fr)_1fr_1fr_0.7fr_auto]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDetails(word);
                        setDetailsOpen(true);
                      }}
                      className="flex min-w-0 items-center gap-3 text-start"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                        {word.word.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium">{word.word}</span>
                          {word.phonetic ? (
                            <span className="ipa hidden shrink-0 text-[10px] text-muted sm:inline">
                              {word.phonetic}
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5">
                          <Badge
                            variant={
                              word.status === "mastered"
                                ? "success"
                                : word.status === "new"
                                  ? "secondary"
                                  : "default"
                            }
                            className="px-1.5 py-0 text-[9px]"
                          >
                            {t(`status.${word.status}`)}
                          </Badge>
                          {word.tags.slice(0, 2).map((item) => (
                            <span key={item} className="truncate text-[10px] text-muted">
                              #{item}
                            </span>
                          ))}
                        </span>
                      </span>
                    </button>

                    <span className="hidden min-w-0 truncate text-sm text-muted lg:block" dir="auto">
                      {word.translation || "—"}
                    </span>

                    <span className="hidden items-center gap-2 lg:flex">
                      <Progress value={word.mastery_level} className="h-1.5 max-w-24" />
                      <span className="text-[11px] tabular-nums text-muted">{word.mastery_level}%</span>
                    </span>

                    <span className="hidden text-[11px] text-muted lg:block">
                      {word.next_review_at
                        ? formatRelativeTime(word.next_review_at, locale)
                        : t("review.newWord")}
                    </span>

                    <span className="flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          speak(word.word, {
                            accent: profile.pronunciation_accent,
                            rate: settings.speech_rate,
                          })
                        }
                        className="flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-accent hover:text-foreground"
                        aria-label={t("dictionary.listen")}
                      >
                        <Volume2 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(word)}
                        className="flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-accent hover:text-foreground"
                        aria-label={t("common.edit")}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(word)}
                        className="flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                        aria-label={t("common.delete")}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDetails(word);
                          setDetailsOpen(true);
                        }}
                        className={cn(
                          "flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-accent hover:text-foreground",
                        )}
                        aria-label={t("common.view")}
                      >
                        <ArrowRight className="size-3.5 rtl:rotate-180" />
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <WordFormDialog open={formOpen} onOpenChange={setFormOpen} existing={editing} />
      <WordDetailsDialog
        word={details}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        onEdit={() => details && openEdit(details)}
        onDelete={() => {
          if (details) setDeleteTarget(details);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("common.confirmDeleteTitle")}
        description={
          deleteTarget
            ? t("vocabulary.deleteConfirm", { word: deleteTarget.word })
            : t("common.confirmDeleteDesc")
        }
        confirmLabel={t("common.delete")}
        onConfirm={() => void confirmDelete()}
        loading={deleteWord.isPending}
      />
    </div>
  );
}
