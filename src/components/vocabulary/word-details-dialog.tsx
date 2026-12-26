"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarClock,
  FolderPlus,
  Layers,
  Pencil,
  Quote,
  Repeat2,
  Trash2,
  Volume2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge, Progress } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AddToCollectionDialog } from "@/components/dictionary/add-to-collection-dialog";
import { useSession } from "@/components/providers/session-provider";
import { formatDate, formatRelativeTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { VocabularyWord } from "@/types/domain";
import { useState } from "react";

export function WordDetailsDialog({
  word,
  open,
  onOpenChange,
  onEdit,
  onDelete,
}: {
  word: VocabularyWord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const { profile, settings } = useSession();
  const [collectionOpen, setCollectionOpen] = useState(false);

  if (!word) return null;

  const examples = word.examples.length
    ? word.examples
    : word.meanings
        .flatMap((meaning) => meaning.definitions.map((definition) => definition.example))
        .filter(Boolean)
        .slice(0, 4);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-baseline gap-2 pe-6">
              <span className="text-2xl">{word.word}</span>
              {word.phonetic ? (
                <span className="ipa text-sm font-normal text-muted">{word.phonetic}</span>
              ) : null}
            </DialogTitle>
            <DialogDescription className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  word.status === "mastered"
                    ? "success"
                    : word.status === "new"
                      ? "secondary"
                      : "default"
                }
              >
                {t(`status.${word.status}`)}
              </Badge>
              <span>{t("vocabulary.created")} · {formatDate(word.created_at, locale)}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => speak(word.word, { accent: profile.pronunciation_accent, rate: settings.speech_rate })}
              >
                <Volume2 className="size-4" />
                {t("dictionary.listen")}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setCollectionOpen(true)}>
                <FolderPlus className="size-4" />
                {t("dictionary.addToCollection")}
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link href="/review">
                  <Repeat2 className="size-4" />
                  {t("vocabulary.reviewNow")}
                </Link>
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link href={`/dictionary/word/?w=${encodeURIComponent(word.normalized_word)}`}>
                  <Layers className="size-4" />
                  {t("dictionary.openInVocabulary")}
                </Link>
              </Button>
            </div>

            {word.translation ? (
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {t("common.translation")}
                </p>
                <p className="mt-1 text-base leading-7" dir="rtl" lang="fa">
                  {word.translation}
                </p>
              </div>
            ) : null}

            {word.personal_notes ? (
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {t("vocabulary.personalNotes")}
                </p>
                <p className="mt-1 whitespace-pre-line text-sm leading-6">{word.personal_notes}</p>
              </div>
            ) : null}

            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  label: t("vocabulary.masteryLevel"),
                  value: `${word.mastery_level}%`,
                },
                {
                  label: t("review.easeFactor"),
                  value: word.ease_factor.toFixed(2),
                },
                {
                  label: t("review.interval"),
                  value: t("review.intervalDays", { count: word.interval_days }),
                },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold tabular-nums">{item.value}</p>
                </div>
              ))}
            </div>
            <Progress value={word.mastery_level} />

            {word.next_review_at ? (
              <p className="flex items-center gap-2 text-xs text-muted">
                <CalendarClock className="size-3.5" />
                {t("vocabulary.nextReview")}: {formatRelativeTime(word.next_review_at, locale)}
              </p>
            ) : null}

            {word.meanings.length > 0 ? (
              <div className="max-h-56 space-y-3 overflow-y-auto scrollbar-thin rounded-xl border border-border p-3">
                {word.meanings.slice(0, 4).map((meaning, index) => (
                  <div key={`${meaning.partOfSpeech}-${index}`}>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-primary">
                      {meaning.partOfSpeech}
                    </p>
                    <ul className="mt-1 space-y-1">
                      {meaning.definitions.slice(0, 3).map((definition, defIndex) => (
                        <li key={defIndex} className="text-xs leading-5 text-muted">
                          {definition.definition}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : null}

            {examples.length > 0 ? (
              <div className="space-y-1.5">
                {examples.slice(0, 3).map((example, index) => (
                  <p
                    key={index}
                    className={cn(
                      "flex gap-2 rounded-lg bg-accent/40 px-3 py-2 text-xs italic leading-5 text-muted",
                    )}
                  >
                    <Quote className="mt-0.5 size-3 shrink-0 opacity-60" />
                    {example}
                  </p>
                ))}
              </div>
            ) : null}

            {word.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {word.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <div className="flex gap-2">
              <Button size="sm" onClick={onEdit}>
                <Pencil className="size-4" />
                {t("common.edit")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-danger hover:bg-danger/10 hover:text-danger"
                onClick={onDelete}
              >
                <Trash2 className="size-4" />
                {t("common.delete")}
              </Button>
            </div>
            <Button variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
              {t("common.close")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AddToCollectionDialog word={word} open={collectionOpen} onOpenChange={setCollectionOpen} />
    </>
  );
}
