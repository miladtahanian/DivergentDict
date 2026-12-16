"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Loader2, Search } from "lucide-react";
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
import { Input } from "@/components/ui/form";
import { Badge } from "@/components/ui/card";
import { useSession } from "@/components/providers/session-provider";
import { useVocabulary } from "@/features/vocabulary/api";
import {
  useAddCollectionWord,
  useCollections,
  useRemoveCollectionWord,
} from "@/features/collections/api";
import { cn } from "@/lib/utils";
import type { Collection, CollectionWord } from "@/types/domain";

export function AddWordsDialog({
  collection,
  open,
  onOpenChange,
}: {
  collection: Collection | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("collections");
  const common = useTranslations("common");
  const { userId } = useSession();
  const vocabularyQuery = useVocabulary();
  const collectionsQuery = useCollections();
  const addWord = useAddCollectionWord();
  const removeWord = useRemoveCollectionWord();
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const words = vocabularyQuery.data ?? [];
  const links = collectionsQuery.data?.links ?? [];

  const linked = useMemo(
    () =>
      new Set(
        links
          .filter((link) => link.collection_id === collection?.id)
          .map((link) => link.vocabulary_id),
      ),
    [links, collection?.id],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return words;
    return words.filter(
      (word) =>
        word.word.toLowerCase().includes(term) ||
        (word.translation ?? "").includes(search.trim()) ||
        word.tags.some((tag) => tag.toLowerCase().includes(term)),
    );
  }, [words, search]);

  if (!collection) return null;

  const toggle = async (vocabularyId: string) => {
    setBusyId(vocabularyId);
    try {
      if (linked.has(vocabularyId)) {
        const link = links.find(
          (item) =>
            item.collection_id === collection.id && item.vocabulary_id === vocabularyId,
        );
        if (link) await removeWord.mutateAsync(link);
      } else {
        const link: CollectionWord = {
          id: crypto.randomUUID(),
          user_id: userId,
          collection_id: collection.id,
          vocabulary_id: vocabularyId,
          created_at: new Date().toISOString(),
        };
        await addWord.mutateAsync(link);
      }
    } catch {
      toast.error(common("error"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("addWordsTitle", { title: collection.title })}</DialogTitle>
          <DialogDescription>{t("addWordsDesc")}</DialogDescription>
        </DialogHeader>

        {words.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted">
            {t("noVocabulary")}
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("searchWords")}
                className="ps-9"
              />
            </div>

            <div className="max-h-80 space-y-1.5 overflow-y-auto scrollbar-thin">
              {filtered.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">{t("filterEmpty")}</p>
              ) : (
                filtered.map((word) => {
                  const isLinked = linked.has(word.id);
                  return (
                    <button
                      key={word.id}
                      type="button"
                      onClick={() => void toggle(word.id)}
                      disabled={busyId === word.id}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors",
                        isLinked
                          ? "border-primary/30 bg-primary/[0.06]"
                          : "border-border bg-surface hover:bg-accent/60",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-lg border text-[10px] font-semibold",
                          isLinked
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted",
                        )}
                      >
                        {isLinked ? <Check className="size-3.5" /> : word.word.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{word.word}</span>
                        <span className="block truncate text-[11px] text-muted">
                          {word.translation || word.phonetic || t("noWords")}
                        </span>
                      </span>
                      {isLinked ? (
                        <Badge variant="default" className="shrink-0">
                          {t("added")}
                        </Badge>
                      ) : busyId === word.id ? (
                        <Loader2 className="size-4 animate-spin text-muted" />
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </>
        )}

        <DialogFooter className="sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            {t("wordsCount", { count: linked.size })}
          </p>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {common("done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
