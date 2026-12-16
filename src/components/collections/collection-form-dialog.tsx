"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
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
import { Field, Input, Textarea } from "@/components/ui/form";
import { useSession } from "@/components/providers/session-provider";
import { useSaveCollection } from "@/features/collections/api";
import { CollectionIcon } from "./collection-icon";
import { COLLECTION_COLORS, COLLECTION_ICONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Collection } from "@/types/domain";

const schema = z.object({
  title: z.string().trim().min(1).max(60),
  description: z.string().max(300).optional(),
  icon: z.string().min(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

type FormValues = z.infer<typeof schema>;

export function CollectionFormDialog({
  open,
  onOpenChange,
  existing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing?: Collection | null;
}) {
  const t = useTranslations();
  const { userId } = useSession();
  const save = useSaveCollection();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      icon: "book-open",
      color: COLLECTION_COLORS[0]!,
    },
  });

  const icon = watch("icon");
  const color = watch("color");

  useEffect(() => {
    if (!open) return;
    reset({
      title: existing?.title ?? "",
      description: existing?.description ?? "",
      icon: existing?.icon ?? "book-open",
      color: existing?.color ?? COLLECTION_COLORS[0]!,
    });
  }, [open, existing, reset]);

  const onSubmit = async (values: FormValues) => {
    const now = new Date().toISOString();
    const row: Collection = existing
      ? {
          ...existing,
          title: values.title.trim(),
          description: values.description?.trim() || null,
          icon: values.icon,
          color: values.color,
          updated_at: now,
        }
      : {
          id: crypto.randomUUID(),
          user_id: userId,
          title: values.title.trim(),
          description: values.description?.trim() || null,
          icon: values.icon,
          color: values.color,
          created_at: now,
          updated_at: now,
        };

    try {
      const result = await save.mutateAsync(row);
      toast.success(
        result.queued
          ? t("notifications.savedLocally")
          : existing
            ? t("notifications.collectionUpdated")
            : t("notifications.collectionCreated"),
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
          <DialogTitle>{existing ? t("collections.editTitle") : t("collections.createTitle")}</DialogTitle>
          <DialogDescription>
            {existing ? t("collections.editDesc") : t("collections.createDesc")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: color }}
            >
              <CollectionIcon name={icon} className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{watch("title") || t("collections.nameLabel")}</p>
              <p className="text-[11px] text-muted">{t("collections.wordsCount", { count: 0 })}</p>
            </div>
          </div>

          <Field
            label={t("collections.nameLabel")}
            htmlFor="title"
            error={errors.title ? t("validation.required") : undefined}
          >
            <Input
              id="title"
              autoFocus
              maxLength={60}
              placeholder={t("collections.namePlaceholder")}
              {...register("title")}
            />
          </Field>

          <Field label={t("collections.descriptionLabel")} htmlFor="description">
            <Textarea
              id="description"
              rows={2}
              className="min-h-16"
              maxLength={300}
              placeholder={t("collections.descriptionPlaceholder")}
              {...register("description")}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("collections.iconLabel")}>
              <div className="flex flex-wrap gap-1.5">
                {COLLECTION_ICONS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setValue("icon", name, { shouldDirty: true })}
                    aria-label={name}
                    aria-pressed={icon === name}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-xl border transition-colors",
                      icon === name
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-surface text-muted hover:bg-accent",
                    )}
                  >
                    <CollectionIcon name={name} />
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t("collections.colorLabel")}>
              <div className="flex flex-wrap gap-1.5">
                {COLLECTION_COLORS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setValue("color", value, { shouldDirty: true })}
                    aria-label={value}
                    aria-pressed={color === value}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-xl border-2 transition-transform",
                      color === value ? "scale-105 border-foreground/60" : "border-transparent",
                    )}
                    style={{ backgroundColor: value }}
                  >
                    {color === value ? <span className="size-1.5 rounded-full bg-white" /> : null}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={save.isPending}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              {existing ? t("common.save") : t("collections.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
