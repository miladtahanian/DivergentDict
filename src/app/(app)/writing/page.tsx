"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  FileText,
  Loader2,
  PenLine,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import {
  useDeleteWritingDocument,
  useSaveWritingDocument,
  useWritingDocuments,
} from "@/features/documents/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Card,
  CardContent,
  EmptyState,
  PageHeader,
  Skeleton,
} from "@/components/ui/card";
import { formatDate, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { WritingDocument } from "@/types/domain";

function countWords(text: string): number {
  return (text.match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g) ?? []).length;
}

export default function WritingPage() {
  const t = useTranslations("writing");
  const common = useTranslations("common");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { userId } = useSession();
  const documentsQuery = useWritingDocuments();
  const saveDocument = useSaveWritingDocument();
  const deleteDocument = useDeleteWritingDocument();

  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<WritingDocument | null>(null);

  const documents = documentsQuery.data ?? [];
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return documents;
    return documents.filter(
      (document) =>
        document.title.toLowerCase().includes(term) ||
        document.content.toLowerCase().includes(term),
    );
  }, [documents, search]);

  const createDocument = async () => {
    const now = new Date().toISOString();
    const row: WritingDocument = {
      id: crypto.randomUUID(),
      user_id: userId,
      title: t("untitled"),
      content: "",
      word_count: 0,
      created_at: now,
      updated_at: now,
    };
    try {
      await saveDocument.mutateAsync({ row, isNew: true });
      router.push(`/writing/view/?id=${row.id}`);
    } catch {
      toast.error(common("error"));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDocument.mutateAsync(deleteTarget.id);
      toast.success(t("delete"));
      setDeleteTarget(null);
    } catch {
      toast.error(common("error"));
    }
  };

  if (documentsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <Button size="sm" onClick={() => void createDocument()} disabled={saveDocument.isPending}>
            {saveDocument.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            {t("newDocument")}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={common("searchEllipsis")}
            className="ps-9"
            aria-label={common("search")}
          />
        </div>
        <p className="text-xs text-muted">
          {formatNumber(documents.length, locale)} {common("results")}
        </p>
      </div>

      {documents.length === 0 ? (
        <EmptyState
          icon={<PenLine className="size-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button size="sm" onClick={() => void createDocument()} disabled={saveDocument.isPending}>
              <Plus className="size-4" />
              {t("createFirst")}
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="size-5" />}
          title={common("noData")}
          action={
            <Button variant="secondary" size="sm" onClick={() => setSearch("")}>
              {common("clear")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((document) => (
            <Card key={document.id} className="group flex flex-col">
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileText className="size-5" />
                  </span>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(document)}
                    aria-label={t("delete")}
                    className="flex size-7 items-center justify-center rounded-lg text-muted opacity-0 transition-all hover:bg-danger/10 hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <h2 className="mt-3 line-clamp-2 text-base font-semibold tracking-tight">
                  {document.title}
                </h2>
                <p className="mt-1 line-clamp-3 min-h-15 text-xs leading-5 text-muted" dir="ltr">
                  {document.content || t("contentPlaceholder")}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] text-muted">
                  <span className="rounded-full bg-accent/70 px-2 py-0.5">
                    {t("wordCount", { count: countWords(document.content) })}
                  </span>
                  <span className="rounded-full bg-accent/40 px-2 py-0.5">
                    {t("minRead", { count: Math.max(1, Math.round(countWords(document.content) / 200)) })}
                  </span>
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
                  <span className="text-[10px] text-muted">
                    {t("lastEdited", { date: formatDate(document.updated_at, locale) })}
                  </span>
                  <Link
                    href={`/writing/view/?id=${document.id}`}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    {t("open")}
                    <ArrowRight className="size-3 rtl:rotate-180" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="border-dashed bg-surface/50">
        <CardContent className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <PenLine className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-medium">{t("editorHint")}</p>
              <p className="mt-1 text-xs text-muted">{t("localCacheNote")}</p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void createDocument()}
            disabled={saveDocument.isPending}
          >
            <Plus className="size-4" />
            {t("newDocument")}
          </Button>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={common("confirmDeleteTitle")}
        description={
          deleteTarget
            ? t("deleteConfirm", { title: deleteTarget.title })
            : common("confirmDeleteDesc")
        }
        confirmLabel={t("delete")}
        onConfirm={() => void confirmDelete()}
        loading={deleteDocument.isPending}
      />
    </div>
  );
}
