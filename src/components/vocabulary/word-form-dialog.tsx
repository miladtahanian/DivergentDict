"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { BookOpen, Loader2, Search } from "lucide-react";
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
import { buildManualWord } from "@/features/vocabulary/build";
import { STATUS_LABEL_KEY, VOCABULARY_STATUSES } from "@/lib/constants";
import type { VocabularyStatus, VocabularyWord } from "@/types/domain";

const schema = z.object({
  word: z.string().trim().min(1).max(80),
  translation: z.string().max(300).optional(),
  phonetic: z.string().max(120).optional(),
  notes: z.string().max(2000).optional(),
  examples: z.string().max(4000).optional(),
  tags: z.string().max(200).optional(),
  status: z.enum(["new", "learning", "reviewing", "familiar", "mastered"]),
  difficulty: z.coerce.number().int().min(1).max(5),
});

type FormValues = z.infer<typeof schema>;

export function WordFormDialog({
  open,
  onOpenChange,
  existing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing?: VocabularyWord | null;
}) {
  const t = useTranslations();
  const { userId } = useSession();
  const saveWord = useSaveVocabulary();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      word: "",
      translation: "",
      phonetic: "",
      notes: "",
      examples: "",
      tags: "",
      status: "new",
      difficulty: 3,
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      word: existing?.word ?? "",
      translation: existing?.translation ?? "",
      phonetic: existing?.phonetic ?? "",
      notes: existing?.personal_notes ?? "",
      examples: existing?.examples.join("\n") ?? "",
      tags: existing?.tags.join(", ") ?? "",
      status: existing?.status ?? "new",
      difficulty: existing?.difficulty ?? 3,
    });
  }, [open, existing, reset]);

  const onSubmit = async (values: FormValues) => {
    const tags = (values.tags ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    const examples = (values.examples ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const row: VocabularyWord = existing
      ? {
          ...existing,
          word: values.word.trim(),
          normalized_word: values.word.trim().toLowerCase(),
          translation: values.translation?.trim() || null,
          phonetic: values.phonetic?.trim() || null,
          personal_notes: values.notes?.trim() || null,
          examples,
          tags: Array.from(new Set(tags)),
          status: values.status as VocabularyStatus,
          difficulty: values.difficulty,
          updated_at: new Date().toISOString(),
        }
      : buildManualWord({
          userId,
          word: values.word,
          translation: values.translation,
          phonetic: values.phonetic,
          notes: values.notes,
          examples,
          tags,
          status: values.status as VocabularyStatus,
          difficulty: values.difficulty,
        });

    try {
      const result = await saveWord.mutateAsync(row);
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
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {existing ? t("vocabulary.editWordTitle") : t("vocabulary.newWordTitle")}
          </DialogTitle>
          <DialogDescription>
            {existing ? t("vocabulary.editWordDesc") : t("vocabulary.newWordDesc")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field
              label={t("vocabulary.wordLabel")}
              htmlFor="word"
              error={errors.word ? t("vocabulary.wordRequired") : undefined}
            >
              <Input
                id="word"
                autoFocus
                placeholder={t("vocabulary.wordPlaceholder")}
                aria-invalid={Boolean(errors.word)}
                {...register("word")}
              />
            </Field>
            <Field
              label={t("vocabulary.phonetic")}
              htmlFor="phonetic"
              error={errors.phonetic ? t("validation.maxLength", { max: 120 }) : undefined}
            >
              <Input
                id="phonetic"
                className="ipa"
                placeholder={t("vocabulary.phoneticPlaceholder")}
                {...register("phonetic")}
              />
            </Field>
          </div>

          <Field label={t("common.translation")} htmlFor="translation" hint={t("vocabulary.translationHint")}>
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

          <Field
            label={t("vocabulary.examplesLabel")}
            htmlFor="examples"
            hint={t("vocabulary.examplesLabel")}
          >
            <Textarea
              id="examples"
              rows={2}
              className="min-h-16"
              placeholder={t("vocabulary.examplePlaceholder")}
              {...register("examples")}
            />
          </Field>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label={t("common.tags")} htmlFor="tags" hint={t("vocabulary.tagsHint")}>
              <Input id="tags" placeholder="IELTS, formal" {...register("tags")} />
            </Field>
            <div className="grid grid-cols-2 gap-3.5">
              <Field label={t("vocabulary.statusLabel")} htmlFor="status">
                <Select id="status" {...register("status")}>
                  {VOCABULARY_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {t(STATUS_LABEL_KEY[status] as never)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("vocabulary.difficultyLabel")} htmlFor="difficulty">
                <Select id="difficulty" {...register("difficulty")}>
                  <option value={1}>{t("vocabulary.difficultyEasy")}</option>
                  <option value={2}>2</option>
                  <option value={3}>{t("vocabulary.difficultyMedium")}</option>
                  <option value={4}>4</option>
                  <option value={5}>{t("vocabulary.difficultyHard")}</option>
                </Select>
              </Field>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-border bg-background px-3 py-2 text-[11px] leading-5 text-muted">
            <BookOpen className="mt-0.5 size-3.5 shrink-0 text-primary" />
            {t("vocabulary.aiNote")}
            <Link href="/dictionary" className="ms-auto inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline">
              <Search className="size-3" />
              {t("vocabulary.searchDictionary")}
            </Link>
          </div>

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
              {saveWord.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              {existing ? t("vocabulary.saveChanges") : t("vocabulary.saveWord")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
