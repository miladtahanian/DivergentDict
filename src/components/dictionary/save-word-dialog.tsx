"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { BookOpen, Loader2, Plus } from "lucide-react";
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
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useSession } from "@/components/providers/session-provider";
import { useSaveVocabulary } from "@/features/vocabulary/api";
import { buildWordFromEntry, mergeEntryIntoWord } from "@/features/vocabulary/build";
import { useAddCollectionWord, useCollections } from "@/features/collections/api";
import type { CollectionWord, DictionaryEntry, VocabularyWord } from "@/types/domain";

const schema = z.object({
  translation: z.string().max(300).optional(),
  notes: z.string().max(2000).optional(),
  tags: z.string().max(200).optional(),
  collectionId: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function SaveWordDialog({
  entry,
  open,
  onOpenChange,
  existing,
  defaultCollectionId,
}: {
  entry: DictionaryEntry;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing?: VocabularyWord | null;
  defaultCollectionId?: string;
}) {
  const t = useTranslations();
  const { userId } = useSession();
  const saveWord = useSaveVocabulary();
  const collectionsQuery = useCollections();
  const addCollectionWord = useAddCollectionWord();
  const [collectionHint, setCollectionHint] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { translation: "", notes: "", tags: "", collectionId: "" },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      translation: existing?.translation ?? entry.translation ?? "",
      notes: existing?.personal_notes ?? "",
      tags: existing?.tags.join(", ") ?? "",
      collectionId: defaultCollectionId ?? "",
    });
  }, [open, existing, defaultCollectionId, reset, entry.translation]);

  const collections = collectionsQuery.data?.collections ?? [];
  const links = collectionsQuery.data?.links ?? [];

  const onSubmit = async (values: FormValues) => {
    const tags = (values.tags ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const base = existing
      ? mergeEntryIntoWord(existing, entry)
      : buildWordFromEntry({ entry, userId });

    const word: VocabularyWord = {
      ...base,
      translation: values.translation?.trim() || null,
      personal_notes: values.notes?.trim() || null,
      tags: Array.from(new Set([...base.tags, ...tags])),
      updated_at: new Date().toISOString(),
    };

    try {
      const result = await saveWord.mutateAsync(word);
      if (values.collectionId) {
        const alreadyLinked = links.some(
          (link) =>
            link.collection_id === values.collectionId &&
            link.vocabulary_id === word.id,
        );
        if (!alreadyLinked) {
          const link: CollectionWord = {
            id: crypto.randomUUID(),
            user_id: userId,
            collection_id: values.collectionId,
            vocabulary_id: word.id,
            created_at: new Date().toISOString(),
          };
          await addCollectionWord.mutateAsync(link);
        }
      }
      toast.success(
        result.queued
          ? t("notifications.savedLocally")
          : existing
            ? t("notifications.wordUpdated")
            : t("notifications.wordSaved"),
      );
      onOpenChange(false);
    } catch {
      toast.error(t("errors.saveFailed"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("dictionary.saveTranslationTitle")}</DialogTitle>
          <DialogDescription>
            {t("dictionary.saveTranslationDesc")}
          </DialogDescription>
        </DialogHeader>

        <div className="mb-4 rounded-xl border border-border bg-background p-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold">{entry.word}</span>
            {entry.phonetic ? (
              <span className="ipa text-xs text-muted">{entry.phonetic}</span>
            ) : null}
          </div>
          {entry.meanings[0]?.definitions[0]?.definition ? (
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
              {entry.meanings[0].definitions[0].definition}
            </p>
          ) : null}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <Field
            label={t("common.translation")}
            htmlFor="translation"
            hint={t("vocabulary.translationHint")}
            error={errors.translation ? t("validation.maxLength", { max: 300 }) : undefined}
          >
            <Input
              id="translation"
              dir="rtl"
              lang="fa"
              placeholder={t("vocabulary.translationPlaceholder")}
              {...register("translation")}
            />
          </Field>

          <Field label={t("common.notes")} htmlFor="notes">
            <Textarea
              id="notes"
              rows={3}
              className="min-h-20"
              placeholder={t("vocabulary.notesPlaceholder")}
              {...register("notes")}
            />
          </Field>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label={t("common.tags")} htmlFor="tags" hint={t("vocabulary.tagsHint")}>
              <Input
                id="tags"
                placeholder="IELTS, formal"
                {...register("tags")}
              />
            </Field>
            <Field label={t("dictionary.addToCollectionOptional")} htmlFor="collectionId">
              {collections.length === 0 ? (
                <div className="flex h-10 items-center">
                  <Link
                    href="/collections"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <Plus className="size-3" />
                    {t("collections.emptyAction")}
                  </Link>
                </div>
              ) : (
                <Select id="collectionId" {...register("collectionId")}>
                  <option value="">{t("vocabulary.noCollections")}</option>
                  {collections.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.title}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>

          {collectionHint ? (
            <p className="text-[11px] text-muted">{t("dictionary.noCollectionsHint")}</p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={saveWord.isPending}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={saveWord.isPending}>
              {saveWord.isPending ? <Loader2 className="size-4 animate-spin" /> : <BookOpen className="size-4" />}
              {existing ? t("vocabulary.saveChanges") : t("dictionary.saveToVocabulary")}
            </Button>
          </DialogFooter>
          {collectionHint ? <span className="sr-only">{t("dictionary.noCollectionsHint")}</span> : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}
