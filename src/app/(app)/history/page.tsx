"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  History,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
  Skeleton,
} from "@/components/ui/card";
import {
  clearSearchHistory,
  deleteSearchHistory,
  listSearchHistory,
} from "@/lib/offline/cache";
import { formatDate, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { SearchHistoryEntry } from "@/types/domain";
import { cn } from "@/lib/utils";

type Filter = "all" | "found" | "not_found";

export default function HistoryPage() {
  const t = useTranslations("history");
  const common = useTranslations("common");
  const locale = useLocale() as Locale;
  const { userId, settings } = useSession();
  const [rows, setRows] = useState<SearchHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [clearOpen, setClearOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listSearchHistory(userId, 500).then((entries) => {
      if (!active) return;
      setRows(entries);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const filtered = useMemo(() => {
    if (filter === "all") return rows;
    const wanted = filter === "not_found" ? ["not_found", "error"] : ["found"];
    return rows.filter((row) => wanted.includes(row.status));
  }, [rows, filter]);

  const remove = async (id: string) => {
    try {
      await deleteSearchHistory(id);
      setRows((entries) => entries.filter((entry) => entry.id !== id));
      toast.success(t("deleted"));
    } catch {
      toast.error(common("error"));
    }
  };

  const clearAll = async () => {
    try {
      await clearSearchHistory(userId);
      setRows([]);
      setClearOpen(false);
      toast.success(t("clearSuccess"));
    } catch {
      toast.error(common("error"));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!settings.search_history_enabled) {
    return (
      <div className="space-y-6 animate-fade-up">
        <PageHeader title={t("title")} description={t("subtitle")} />
        <EmptyState
          icon={<History className="size-5" />}
          title={t("disabledTitle")}
          description={t("disabledDesc")}
          action={
            <Button asChild size="sm">
              <Link href="/settings?tab=learning">{t("enable")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          rows.length > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-danger hover:bg-danger/10 hover:text-danger"
              onClick={() => setClearOpen(true)}
            >
              <Trash2 className="size-4" />
              {t("clearAll")}
            </Button>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { value: "all", label: t("filterAll") },
            { value: "found", label: t("filterFound") },
            { value: "not_found", label: t("filterNotFound") },
          ] as { value: Filter; label: string }[]
        ).map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setFilter(option.value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors",
              filter === option.value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-surface text-muted hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
        <span className="ms-auto text-[11px] text-muted">
          {t("resultsCount", { count: formatNumber(filtered.length, locale) })}
        </span>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<History className="size-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button asChild size="sm">
              <Link href="/dictionary">
                <Search className="size-4" />
                {common("search")}
              </Link>
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="size-5" />}
          title={common("noData")}
          action={
            <Button variant="secondary" size="sm" onClick={() => setFilter("all")}>
              {common("clear")}
            </Button>
          }
        />
      ) : (
        <Card>
          <div className="hidden grid-cols-[minmax(0,2fr)_0.8fr_0.7fr_0.9fr_auto] gap-3 border-b border-border px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted sm:grid">
            <span>{t("query")}</span>
            <span>{t("status")}</span>
            <span>{t("count")}</span>
            <span>{t("date")}</span>
            <span className="w-20" />
          </div>
          <div className="divide-y divide-border">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 transition-colors hover:bg-accent/40 sm:grid-cols-[minmax(0,2fr)_0.8fr_0.7fr_0.9fr_auto]"
              >
                <Link
                  href={`/dictionary/word/?w=${encodeURIComponent(entry.normalizedQuery)}`}
                  className="flex min-w-0 items-center gap-3"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                    {entry.query.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{entry.query}</span>
                    <span className="block text-[10px] text-muted">{t("localOnly")}</span>
                  </span>
                </Link>

                <span className="hidden sm:block">
                  <Badge
                    variant={
                      entry.status === "found"
                        ? "success"
                        : entry.status === "not_found"
                          ? "secondary"
                          : "danger"
                    }
                  >
                    {entry.status === "found"
                      ? t("found")
                      : entry.status === "not_found"
                        ? t("notFound")
                        : t("error")}
                  </Badge>
                </span>

                <span className="hidden text-xs tabular-nums text-muted sm:block">
                  {formatNumber(entry.count, locale)}×
                </span>

                <span className="hidden text-[11px] text-muted sm:block">
                  {formatDate(entry.searchedAt, locale)}
                </span>

                <span className="flex items-center justify-end gap-0.5">
                  <Link
                    href={`/dictionary/word/?w=${encodeURIComponent(entry.normalizedQuery)}`}
                    className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-accent hover:text-foreground"
                    aria-label={t("searchAgain")}
                  >
                    <ArrowRight className="size-3.5 rtl:rotate-180" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => void remove(entry.id)}
                    className="flex size-7 items-center justify-center rounded-lg text-muted opacity-0 transition-all hover:bg-danger/10 hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
                    aria-label={t("delete")}
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <p className="px-1 text-[11px] text-muted">{t("settingsHint")}</p>

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title={t("clearAll")}
        description={t("clearConfirm")}
        confirmLabel={t("clearAll")}
        onConfirm={() => void clearAll()}
      />
    </div>
  );
}
