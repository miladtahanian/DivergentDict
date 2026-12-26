"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  Check,
  Cloud,
  FileText,
  Loader2,
  PenLine,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import {
  useSaveWritingDocument,
  useWritingDocuments,
} from "@/features/documents/api";
import { useVocabulary } from "@/features/vocabulary/api";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/form";
import {
  Badge,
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

function countSentences(text: string): number {
  return text
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter(Boolean).length;
}

export default function WritingEditorPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <WritingEditorContent />
    </Suspense>
  );
}

function WritingEditorContent() {
  const searchParams = useSearchParams();
  const params = { id: searchParams.get("id") ?? "" };
  const t = useTranslations("writing");
  const common = useTranslations("common");
  const locale = useLocale() as Locale;
  const { userId } = useSession();
  const documentsQuery = useWritingDocuments();
  const vocabularyQuery = useVocabulary();
  const saveDocument = useSaveWritingDocument();

  const document = documentsQuery.data?.find((item) => item.id === params?.id) ?? null;
  const vocabulary = vocabularyQuery.data ?? [];

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const loadedId = useRef<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!document || loadedId.current === document.id) return;
    loadedId.current = document.id;
    setTitle(document.title);
    setContent(document.content);
    setSavedAt(document.updated_at);
  }, [document]);

  const words = countWords(content);
  const characters = content.length;
  const sentences = countSentences(content);

  useEffect(() => {
    if (!document || loadedId.current !== document.id) return;
    const nextTitle = title.trim() || t("untitled");
    if (nextTitle === document.title && content === document.content) return;

    const timer = window.setTimeout(() => {
      setSaving(true);
      const now = new Date().toISOString();
      const row: WritingDocument = {
        ...document,
        user_id: userId,
        title: nextTitle,
        content,
        word_count: countWords(content),
        updated_at: now,
      };
      saveDocument
        .mutateAsync({ row, isNew: false })
        .then(() => setSavedAt(now))
        .catch(() => toast.error(common("error")))
        .finally(() => setSaving(false));
    }, 900);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, document?.id]);

  const unused = useMemo(() => {
    if (!content.trim()) return vocabulary.slice(0, 14);
    const lower = content.toLowerCase();
    return vocabulary
      .filter((word) => {
        const pattern = new RegExp(
          `\\b${word.normalized_word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
          "i",
        );
        return !pattern.test(lower);
      })
      .slice(0, 14);
  }, [content, vocabulary]);

  const insertWord = (word: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setContent((value) => `${value}${value.endsWith(" ") || value.length === 0 ? "" : " "}${word} `);
      return;
    }
    const start = textarea.selectionStart ?? content.length;
    const end = textarea.selectionEnd ?? content.length;
    const before = content.slice(0, start);
    const after = content.slice(end);
    const prefix = before.length > 0 && !/\s$/.test(before) ? " " : "";
    const next = `${before}${prefix}${word}${after.startsWith(" ") || after.length === 0 ? "" : " "}${after}`;
    setContent(next);
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + prefix.length + word.length + 1;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  if (documentsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!document) {
    return (
      <div className="space-y-6 animate-fade-up">
        <Button asChild variant="ghost" size="sm" className="-ms-2 w-fit">
          <Link href="/writing">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {common("back")}
          </Link>
        </Button>
        <EmptyState
          icon={<PenLine className="size-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button asChild size="sm">
              <Link href="/writing">{t("newDocument")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ms-2">
          <Link href="/writing">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {common("back")}
          </Link>
        </Button>
        <span className="flex items-center gap-1.5 text-[11px] text-muted">
          {saving ? (
            <>
              <Loader2 className="size-3 animate-spin" />
              {t("saving")}
            </>
          ) : (
            <>
              <Check className="size-3 text-success" />
              {savedAt ? t("lastEdited", { date: formatDate(savedAt, locale) }) : t("autoSaved")}
            </>
          )}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
        <Card>
          <CardContent className="space-y-4 p-5 sm:p-7">
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("titlePlaceholder")}
              maxLength={140}
              className="h-auto border-0 bg-transparent px-0 text-2xl font-semibold tracking-tight shadow-none focus-visible:ring-0 sm:text-3xl"
              aria-label={t("documentTitle")}
            />
            <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3 text-[10px] text-muted">
              <Badge variant="secondary" className="gap-1">
                <PenLine className="size-3" />
                {t("draft")}
              </Badge>
              <span>{t("writingSince")}</span>
              <span className="ms-auto flex items-center gap-1">
                <Cloud className="size-3" />
                {t("localCacheNote")}
              </span>
            </div>
            <Textarea
              ref={textareaRef}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={t("contentPlaceholder")}
              dir="ltr"
              lang="en"
              spellCheck
              className="min-h-[52vh] resize-y border-0 bg-transparent px-0 text-[15px] leading-8 shadow-none focus-visible:ring-0"
              aria-label={t("contentPlaceholder")}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="grid grid-cols-2 gap-3 p-4">
              {[
                { label: t("words"), value: words },
                { label: t("characters"), value: characters },
                { label: t("sentences"), value: sentences },
                {
                  label: t("readingTime"),
                  value: t("minRead", { count: Math.max(1, Math.round(words / 200)) }),
                },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-border bg-background p-3">
                  <p className="text-[10px] text-muted">{item.label}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {typeof item.value === "number"
                      ? formatNumber(item.value, locale)
                      : item.value}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-primary/20">
            <CardContent className="space-y-3 p-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Sparkles className="size-4 text-primary" />
                  {t("suggestions")}
                </p>
                <p className="mt-1 text-[11px] leading-5 text-muted">{t("suggestionsDesc")}</p>
              </div>
              {unused.length === 0 ? (
                <p className="rounded-xl bg-accent/40 p-3 text-[11px] leading-5 text-muted">
                  {vocabulary.length === 0 ? t("noWordsHint") : t("noSuggestions")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {unused.map((word) => (
                    <button
                      key={word.id}
                      type="button"
                      onClick={() => insertWord(word.word)}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted transition-colors hover:border-primary/40 hover:text-primary"
                      title={word.translation ?? undefined}
                    >
                      <Wand2 className="size-3" />
                      {word.word}
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-dashed bg-surface/50">
            <CardContent className="space-y-2 p-4 text-xs leading-5 text-muted">
              <p className="flex items-center gap-2 font-medium text-foreground">
                <FileText className="size-3.5 text-primary" />
                {t("documentTitle")}
              </p>
              <p>{t("editorHint")}</p>
              <p>{t("localCacheNote")}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
