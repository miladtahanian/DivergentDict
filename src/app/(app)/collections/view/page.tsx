"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FolderPlus,
  Layers,
  Pencil,
  Plus,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import {
  useCollections,
  useDeleteCollection,
  useRemoveCollectionWord,
} from "@/features/collections/api";
import { useVocabulary } from "@/features/vocabulary/api";
import { CollectionIcon } from "@/components/collections/collection-icon";
import { CollectionFormDialog } from "@/components/collections/collection-form-dialog";
import { AddWordsDialog } from "@/components/collections/add-words-dialog";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, Progress, Skeleton } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { speak } from "@/lib/speech";
import { formatRelativeTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { CollectionWord } from "@/types/domain";

export default function CollectionDetailPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <CollectionDetailContent />
    </Suspense>
  );
}

function CollectionDetailContent() {
  const searchParams = useSearchParams();
  const params = { id: searchParams.get("id") ?? "" };
  const router = useRouter();
  const locale = useLocale() as Locale;
  const t = useTranslations("collections");
  const common = useTranslations("common");
  const statusT = useTranslations("status");
  const dictT = useTranslations("dictionary");
  const { profile, settings } = useSession();
  const collectionsQuery = useCollections();
  const vocabularyQuery = useVocabulary();
  const removeLink = useRemoveCollectionWord();
  const deleteCollection = useDeleteCollection();

  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{ link: CollectionWord; word: string } | null>(null);

  const collection = collectionsQuery.data?.collections.find((item) => item.id === params.id);
  const links = useMemo(
    () => (collectionsQuery.data?.links ?? []).filter((link) => link.collection_id === params.id),
    [collectionsQuery.data?.links, params.id],
  );
  const vocabulary = vocabularyQuery.data ?? [];
  const words = useMemo(() => {
    const byId = new Map(vocabulary.map((word) => [word.id, word]));
    return links
      .map((link) => ({ link, word: byId.get(link.vocabulary_id) }))
      .filter((entry): entry is { link: CollectionWord; word: NonNullable<typeof entry.word> } =>
        Boolean(entry.word),
      );
  }, [links, vocabulary]);

  if (collectionsQuery.isLoading || vocabularyQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-44" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ms-2 w-fit">
          <Link href="/collections">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {t("backToCollections")}
          </Link>
        </Button>
        <EmptyState
          icon={<FolderPlus className="size-5" />}
          title={t("notFound")}
          description={t("notFoundDesc")}
          action={
            <Button asChild size="sm">
              <Link href="/collections">{t("backToCollections")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const confirmDelete = async () => {
    try {
      await deleteCollection.mutateAsync(collection.id);
      toast.success(t("deleted"));
      router.replace("/collections/");
    } catch {
      toast.error(common("error"));
    }
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;
    try {
      await removeLink.mutateAsync(removeTarget.link);
      toast.success(t("remove"));
      setRemoveTarget(null);
    } catch {
      toast.error(common("error"));
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <Button asChild variant="ghost" size="sm" className="-ms-2 w-fit">
        <Link href="/collections">
          <ArrowLeft className="size-4 rtl:rotate-180" />
          {t("backToCollections")}
        </Link>
      </Button>

      <div className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
        <div
          className="absolute inset-x-0 top-0 h-1.5"
          style={{ backgroundColor: collection.color }}
          aria-hidden
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span
              className="flex size-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
              style={{ backgroundColor: collection.color }}
            >
              <CollectionIcon name={collection.icon} className="size-6" />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{collection.title}</h1>
              <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
                {collection.description || t("subtitle")}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
                <Layers className="size-3.5" />
                {t("wordsCount", { count: words.length })}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="size-4" />
              {t("addWords")}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil className="size-4" />
              {common("edit")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-danger hover:bg-danger/10 hover:text-danger"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {words.length === 0 ? (
        <EmptyState
          icon={<Layers className="size-5" />}
          title={t("collectionEmptyTitle")}
          description={t("collectionEmptyDesc")}
          action={
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="size-4" />
              {t("addWords")}
            </Button>
          }
        />
      ) : (
        <Card>
          <div className="hidden grid-cols-[minmax(0,2fr)_1fr_0.8fr_auto] gap-3 border-b border-border px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted sm:grid">
            <span>{common("word")}</span>
            <span>{common("translation")}</span>
            <span>{common("mastery")}</span>
            <span className="w-24" />
          </div>
          <div className="divide-y divide-border">
            {words.map(({ link, word }) => (
              <div
                key={link.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 transition-colors hover:bg-accent/40 sm:grid-cols-[minmax(0,2fr)_1fr_0.8fr_auto]"
              >
                <Link
                  href={`/dictionary/word/?w=${encodeURIComponent(word.normalized_word)}`}
                  className="flex min-w-0 items-center gap-3"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                    {word.word.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{word.word}</span>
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
                        {statusT(word.status)}
                      </Badge>
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted">
                      {word.next_review_at
                        ? formatRelativeTime(word.next_review_at, locale)
                        : t("created")}
                    </span>
                  </span>
                </Link>

                <span className="hidden min-w-0 truncate text-sm text-muted sm:block" dir="auto">
                  {word.translation || "—"}
                </span>

                <span className="hidden items-center gap-2 sm:flex">
                  <Progress value={word.mastery_level} className="h-1.5 max-w-20" />
                  <span className="text-[11px] tabular-nums text-muted">{word.mastery_level}%</span>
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
                    className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-accent hover:text-foreground"
                    aria-label={dictT("listen")}
                  >
                    <Volume2 className="size-3.5" />
                  </button>
                  <Link
                    href={`/dictionary/word/?w=${encodeURIComponent(word.normalized_word)}`}
                    className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-accent hover:text-foreground"
                    aria-label={common("open")}
                  >
                    <ArrowRight className="size-3.5 rtl:rotate-180" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setRemoveTarget({ link, word: word.word })}
                    className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger"
                    aria-label={t("remove")}
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary" size="sm">
          <Link href={`/flashcards?collection=${collection.id}`}>
            <BookOpen className="size-4" />
            {common("start")}
          </Link>
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="size-4" />
          {t("manageWords")}
        </Button>
      </div>

      <CollectionFormDialog open={editOpen} onOpenChange={setEditOpen} existing={collection} />
      <AddWordsDialog collection={collection} open={addOpen} onOpenChange={setAddOpen} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={common("confirmDeleteTitle")}
        description={t("deleteConfirm", { title: collection.title })}
        confirmLabel={common("delete")}
        onConfirm={() => void confirmDelete()}
        loading={deleteCollection.isPending}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        title={t("remove")}
        description={
          removeTarget ? t("removeConfirm", { word: removeTarget.word }) : undefined
        }
        confirmLabel={t("remove")}
        onConfirm={() => void confirmRemove()}
        loading={removeLink.isPending}
      />
    </div>
  );
}
