"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Languages, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { setLocaleAction } from "@/app/actions/locale";
import { Button } from "@/components/ui/button";
import { localeNames, type Locale } from "@/lib/i18n/config";

export function LocaleSwitch({ compact = false }: { compact?: boolean }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("notifications");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next: Locale = locale === "fa" ? "en" : "fa";

  const switchLocale = () => {
    startTransition(async () => {
      await setLocaleAction(next);
      toast.success(t("languageUpdated"));
      router.refresh();
    });
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? "icon-sm" : "sm"}
      onClick={switchLocale}
      disabled={pending}
      aria-label={`Switch to ${localeNames[next]}`}
      title={localeNames[next]}
      className="gap-2"
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <Languages className="size-4" />}
      {!compact ? <span>{localeNames[next]}</span> : null}
    </Button>
  );
}
