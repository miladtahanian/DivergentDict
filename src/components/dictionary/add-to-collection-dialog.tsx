"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Check, FolderOpen, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/providers/session-provider";
import {
  useAddCollectionWord,
  useCollections,
  useRemoveCollectionWord,
} from "@/features/collections/api";
import { cn } from "@/lib/utils";
import type { CollectionWord, VocabularyWord } from "@/types/domain";

export function AddToCollectionDialog({
  word,
  open,
  onOpenChange,
}: {
  word: VocabularyWord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("collections");
  const common = useTranslations("common");
  const { userId } = useSession();
  const collectionsQuery = useCollections();
  const addWord = useAddCollectionWord();
  const removeWord = useRemoveCollectionWord();
  const [busyId, setBusyId] = useState<string | null>(null);

  const collections = collectionsQuery.data?.collections ?? [];
  const links = collectionsQuery.data?.links ?? [];

  const linkedIds = useMemo(
    () =>
      new Set(
        links.filter((link) => link.vocabulary_id === word.id).map((link) => link.collection_id),
      ),
    [links, word.id],
  );

  const toggle = async (collectionId: string) => {
    setBusyId(collectionId);
    try {
      if (linkedIds.has(collectionId)) {
        const link = links.find(
          (item) => item.collection_id === collectionId && item.vocabulary_id === word.id,
        );
        if (link) {
          await removeWord.mutateAsync(link);
          toast.success(t("remove"));
        }
      } else {
        const link: CollectionWord = {
          id: crypto.randomUUID(),
          user_id: userId,
          collection_id: collectionId,
          vocabulary_id: word.id,
          created_at: new Date().toISOString(),
        };
        await addWord.mutateAsync(link);
        toast.success(t("added"));
      }
    } catch {
      toast.error(common("error"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("addToCollectionTitle")}</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{word.word}</span>
          </DialogDescription>
        </DialogHeader>

        {collections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center">
            <FolderOpen className="mx-auto size-8 text-muted" />
            <p className="mt-2 text-sm text-muted">{t("noCollectionsDesc")}</p>
            <Button asChild size="sm" className="mt-3" onClick={() => onOpenChange(false)}>
              <Link href="/collections">
                <Plus className="size-4" />
                {t("createAndAdd")}
              </Link>
            </Button>
          </div>
        ) : (
          <div className="max-h-72 space-y-1.5 overflow-y-auto scrollbar-thin">
            {collections.map((collection) => {
              const linked = linkedIds.has(collection.id);
              return (
                <button
                  key={collection.id}
                  type="button"
                  onClick={() => void toggle(collection.id)}
                  disabled={busyId === collection.id}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors",
                    linked
                      ? "border-primary/30 bg-primary/[0.06]"
                      : "border-border bg-surface hover:bg-accent/60",
                  )}
                >
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: collection.color }}
                  >
                    <FolderOpen className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{collection.title}</span>
                    <span className="block truncate text-[11px] text-muted">
                      {collection.description || t("wordsCount", { count: 0 })}
                    </span>
                  </span>
                  {busyId === collection.id ? (
                    <Loader2 className="size-4 animate-spin text-muted" />
                  ) : linked ? (
                    <Check className="size-4 text-primary" />
                  ) : null}
                </button>
              );
            })}
          </div>
        )}

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {common("done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
