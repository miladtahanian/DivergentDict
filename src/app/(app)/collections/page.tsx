"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  FolderOpen,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useCollections, useDeleteCollection } from "@/features/collections/api";
import { useVocabulary } from "@/features/vocabulary/api";
import { CollectionFormDialog } from "@/components/collections/collection-form-dialog";
import { CollectionIcon } from "@/components/collections/collection-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, EmptyState, PageHeader, Skeleton } from "@/components/ui/card";
import type { Collection } from "@/types/domain";

export default function CollectionsPage() {
  const t = useTranslations("collections");
  const common = useTranslations("common");
  const collectionsQuery = useCollections();
  const vocabularyQuery = useVocabulary();
  const deleteCollection = useDeleteCollection();

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Collection | null>(null);

  const collections = collectionsQuery.data?.collections ?? [];
  const links = collectionsQuery.data?.links ?? [];

  const counts = useMemo(() => {
    const sets = new Map<string, Set<string>>();
    links.forEach((link) => {
      const existing = sets.get(link.collection_id) ?? new Set<string>();
      existing.add(link.vocabulary_id);
      sets.set(link.collection_id, existing);
    });
    const map = new Map<string, number>();
    sets.forEach((set, collectionId) => map.set(collectionId, set.size));
    return map;
  }, [links]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return collections;
    return collections.filter(
      (collection) =>
        collection.title.toLowerCase().includes(term) ||
        (collection.description ?? "").toLowerCase().includes(term),
    );
  }, [collections, search]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (collection: Collection) => {
    setEditing(collection);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCollection.mutateAsync(deleteTarget.id);
      toast.success(t("deleted"));
      setDeleteTarget(null);
    } catch {
      toast.error(common("error"));
    }
  };

  if (collectionsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-44" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-4" />
            {t("newCollection")}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("searchWords")}
            className="ps-9"
            aria-label={common("search")}
          />
        </div>
        <p className="text-xs text-muted">{t("count", { count: collections.length })}</p>
      </div>

      {collections.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="size-5" />}
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              {t("emptyAction")}
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="size-5" />}
          title={t("filterEmpty")}
          action={
            <Button variant="secondary" size="sm" onClick={() => setSearch("")}>
              {common("clear")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((collection) => {
            const count = counts.get(collection.id) ?? 0;
            return (
              <div
                key={collection.id}
                className="surface-card group relative overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-float"
              >
                <Link
                  href={`/collections/view/?id=${collection.id}`}
                  className="absolute inset-0 z-0"
                  aria-label={collection.title}
                />
                <div className="h-1" style={{ backgroundColor: collection.color }} aria-hidden />
                <div className="relative z-10 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className="flex size-11 items-center justify-center rounded-2xl text-white shadow-sm"
                      style={{ backgroundColor: collection.color }}
                    >
                      <CollectionIcon name={collection.icon} className="size-5" />
                    </span>
                    <div className="relative z-20 flex items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => openEdit(collection)}
                        className="flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-accent hover:text-foreground"
                        aria-label={common("edit")}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(collection)}
                        className="flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                        aria-label={common("delete")}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-4 truncate text-base font-semibold tracking-tight">
                    {collection.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-muted">
                    {collection.description || t("noWords")}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <span className="flex items-center gap-1.5 text-[11px] text-muted">
                      <Layers className="size-3.5" />
                      {t("wordsCount", { count })}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-medium text-primary">
                      {common("open")}
                      <ArrowRight className="size-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Card className="border-dashed bg-surface/50">
        <CardContent className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium">{t("createTitle")}</p>
            <p className="mt-1 text-xs text-muted">{t("createDesc")}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={openCreate}>
            <Plus className="size-4" />
            {t("newCollection")}
          </Button>
        </CardContent>
      </Card>

      <CollectionFormDialog open={formOpen} onOpenChange={setFormOpen} existing={editing} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={common("confirmDeleteTitle")}
        description={
          deleteTarget ? t("deleteConfirm", { title: deleteTarget.title }) : common("confirmDeleteDesc")
        }
        confirmLabel={common("delete")}
        onConfirm={() => void confirmDelete()}
        loading={deleteCollection.isPending}
      />
    </div>
  );
}
