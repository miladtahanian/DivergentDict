"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Clock, History, Search, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useOptionalSession } from "@/components/providers/session-provider";
import { GUEST_USER_ID } from "@/lib/guest";
import { WordSearch } from "@/components/dictionary/word-search";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  clearSearchHistory,
  deleteSearchHistory,
  listSearchHistory,
} from "@/lib/offline/cache";
import { formatRelativeTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { SearchHistoryEntry } from "@/types/domain";
import { cn } from "@/lib/utils";

const STARTER_WORDS = [
  "diverge",
  "resilience",
  "nuance",
  "meticulous",
  "ambiguous",
  "compelling",
  "subtle",
  "articulate",
];

export default function DictionaryPage() {
  const t = useTranslations("dictionary");
  const common = useTranslations("common");
  const nav = useTranslations("navigation");
  const landing = useTranslations("landing");
  const status = useTranslations("history");
  const locale = useLocale() as Locale;
  const session = useOptionalSession();
  const userId = session?.userId ?? GUEST_USER_ID;
  const searchHistoryEnabled = session?.settings.search_history_enabled ?? true;
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoaded(false);
    listSearchHistory(userId, 60).then((rows) => {
      if (active) {
        setHistory(rows);
        setLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const recent = useMemo(() => history.slice(0, 12), [history]);

  const removeEntry = async (id: string) => {
    await deleteSearchHistory(id);
    setHistory((rows) => rows.filter((row) => row.id !== id));
    toast.success(status("deleted"));
  };

  const clearAll = async () => {
    await clearSearchHistory(userId);
    setHistory([]);
    setClearOpen(false);
    toast.success(status("clearSuccess"));
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="relative rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-9">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden>
          <div className="absolute inset-0 mesh-bg opacity-80" />
        </div>
        <div className="relative mx-auto max-w-2xl text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Search className="size-5" />
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-muted">{t("subtitle")}</p>
          <WordSearch className="mx-auto mt-6 max-w-xl" autoFocus />
          <p className="mt-3 text-[11px] text-muted">{t("sourceNote")}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              {t("recentSearches")}
            </CardTitle>
            {history.length > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-danger hover:bg-danger/10 hover:text-danger"
                onClick={() => setClearOpen(true)}
              >
                <Trash2 className="size-3.5" />
                {status("clearAll")}
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            {!searchHistoryEnabled ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center">
                <History className="mx-auto size-7 text-muted" />
                <p className="mt-2 text-sm font-medium">{status("disabledTitle")}</p>
                <p className="mt-1 text-xs leading-5 text-muted">{status("disabledDesc")}</p>
                <Button asChild variant="secondary" size="sm" className="mt-3">
                  <Link href="/settings?tab=learning">{status("enable")}</Link>
                </Button>
              </div>
            ) : !loaded ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="h-12 animate-pulse rounded-xl bg-accent" />
                ))}
              </div>
            ) : recent.length === 0 ? (
              <div className="py-8 text-center">
                <History className="mx-auto size-7 text-muted" />
                <p className="mt-2 text-sm font-medium">{status("emptyTitle")}</p>
                <p className="mt-1 text-xs text-muted">{status("emptyDesc")}</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recent.map((entry) => (
                  <div key={entry.id} className="group flex items-center gap-2 py-2.5">
                    <Link
                      href={`/dictionary/${encodeURIComponent(entry.normalizedQuery)}`}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1 transition-colors hover:bg-accent/50"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/[0.07] text-[11px] font-semibold text-primary">
                        {entry.query.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{entry.query}</span>
                        <span className="block text-[11px] text-muted">
                          {formatRelativeTime(entry.searchedAt, locale)}
                          {entry.count > 1 ? ` · ${entry.count}×` : ""}
                        </span>
                      </span>
                      <Badge
                        variant={
                          entry.status === "found"
                            ? "success"
                            : entry.status === "not_found"
                              ? "secondary"
                              : "danger"
                        }
                        className="hidden sm:inline-flex"
                      >
                        {entry.status === "found"
                          ? status("found")
                          : entry.status === "not_found"
                            ? status("notFound")
                            : status("error")}
                      </Badge>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void removeEntry(entry.id)}
                      className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted opacity-0 transition-all hover:bg-danger/10 hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
                      aria-label={common("delete")}
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {!session ? (
              <p className="mt-4 text-[11px] leading-5 text-muted">{t("guestHistoryNote")}</p>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-4">
          {session ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" />
                  {nav("wordOfTheDay")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-muted">{t("wordOfTheDayLink")}</p>
                <Button asChild variant="secondary" size="sm" className="mt-3 w-full">
                  <Link href="/word-of-the-day">
                    {nav("wordOfTheDay")}
                    <ArrowRight className="size-3.5 rtl:rotate-180" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-primary/25">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" />
                  {t("guestTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-muted">{t("guestDesc")}</p>
                <div className="mt-4 flex flex-col gap-2">
                  <Button asChild size="sm" className="w-full">
                    <Link href="/register">{landing("getStarted")}</Link>
                  </Button>
                  <Button asChild variant="secondary" size="sm" className="w-full">
                    <Link href={`/login?next=${encodeURIComponent("/dictionary")}`}>
                      {landing("signIn")}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>{t("suggestions")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {STARTER_WORDS.map((word) => (
                <Link
                  key={word}
                  href={`/dictionary/${encodeURIComponent(word)}`}
                  className={cn(
                    "rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-primary/40 hover:text-primary",
                  )}
                >
                  {word}
                </Link>
              ))}
            </CardContent>
          </Card>

          <p className="px-1 text-[11px] leading-5 text-muted">{t("sourceNote")}</p>
        </div>
      </div>

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title={status("clearAll")}
        description={status("clearConfirm")}
        confirmLabel={status("clearAll")}
        onConfirm={() => void clearAll()}
      />
    </div>
  );
}

