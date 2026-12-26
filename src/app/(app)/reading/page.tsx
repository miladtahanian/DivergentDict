"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  BookText,
  FileText,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import {
  useDeleteReadingDocument,
  useReadingDocuments,
  useSaveReadingDocument,
} from "@/features/documents/api";
import { useVocabulary } from "@/features/vocabulary/api";
import { analyzeText } from "@/features/reading/analyze";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Card,
  CardContent,
  EmptyState,
  PageHeader,
  Skeleton,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { ReadingDocument } from "@/types/domain";

export default function ReadingPage() {
  const t = useTranslations("reading");
  const common = useTranslations("common");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { userId } = useSession();
  const documentsQuery = useReadingDocuments();
  const vocabularyQuery = useVocabulary();
  const saveDocument = useSaveReadingDocument();
  const deleteDocument = useDeleteReadingDocument();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ReadingDocument | null>(null);

  const documents = documentsQuery.data ?? [];
  const vocabulary = vocabularyQuery.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return documents;
    return documents.filter(
      (document) =>
        document.title.toLowerCase().includes(term) ||
        document.content.toLowerCase().includes(term),
    );
  }, [documents, search]);

  const startNew = () => {
    setTitle("");
    setContent("");
    setError(null);
    setDialogOpen(true);
  };

  const createDocument = async () => {
    const text = content.trim();
    if (text.length === 0) {
      setError(t("textRequired"));
      return;
    }
    const analysis = analyzeText(text, vocabulary);
    if (analysis.totalWords < 5) {
      setError(t("tooShort"));
      return;
    }
    const now = new Date().toISOString();
    const row: ReadingDocument = {
      id: crypto.randomUUID(),
      user_id: userId,
      title: title.trim() || t("untitled"),
      content: text,
      word_count: analysis.totalWords,
      unique_word_count: analysis.uniqueWords,
      unknown_word_count: analysis.unknownWords,
      created_at: now,
      updated_at: now,
    };
    try {
      await saveDocument.mutateAsync({ row, isNew: true });
      toast.success(t("saved"));
      setDialogOpen(false);
      router.push(`/reading/view/?id=${row.id}`);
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
          <Button size="sm" onClick={startNew}>
            <Plus className="size-4" />
            {t("newText")}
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
          icon={<BookText className="size-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button size="sm" onClick={startNew}>
              <Plus className="size-4" />
              {t("newText")}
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
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted" dir="ltr">
                  {document.content.slice(0, 140)}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] text-muted">
                  <span className="rounded-full bg-accent/70 px-2 py-0.5">
                    {formatNumber(document.word_count, locale)} {common("words")}
                  </span>
                  <span className="rounded-full bg-warning/10 px-2 py-0.5 text-warning">
                    {formatNumber(document.unknown_word_count, locale)} {t("unknownWords")}
                  </span>
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
                  <span className="text-[10px] text-muted">
                    {formatDate(document.updated_at, locale)}
                  </span>
                  <Link
                    href={`/reading/view/?id=${document.id}`}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    {t("readingMode")}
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
            <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-medium">{t("clickHint")}</p>
              <p className="mt-1 text-xs text-muted">{t("legendKnown")} · {t("legendUnknown")}</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={startNew}>
            <Plus className="size-4" />
            {t("newText")}
          </Button>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("newText")}</DialogTitle>
            <DialogDescription>{t("newTextDesc")}</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void createDocument();
            }}
            className="space-y-4"
          >
            <Field label={t("documentTitle")} htmlFor="reading-title">
              <Input
                id="reading-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t("titlePlaceholder")}
                maxLength={120}
              />
            </Field>
            <Field
              label={t("contentLabel")}
              htmlFor="reading-content"
              error={error ?? undefined}
              hint={`${formatNumber(content.trim() ? content.trim().split(/\s+/).length : 0, locale)} ${common("words")}`}
            >
              <Textarea
                id="reading-content"
                value={content}
                onChange={(event) => {
                  setContent(event.target.value);
                  setError(null);
                }}
                placeholder={t("contentPlaceholder")}
                rows={10}
                className="min-h-52"
                dir="ltr"
                lang="en"
              />
            </Field>
            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDialogOpen(false)}
                disabled={saveDocument.isPending}
              >
                {common("cancel")}
              </Button>
              <Button type="submit" disabled={saveDocument.isPending}>
                {saveDocument.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <BookText className="size-4" />
                )}
                {t("analyze")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
