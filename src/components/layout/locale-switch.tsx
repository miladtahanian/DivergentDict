"use client";

import { useTranslations } from "next-intl";
import { Languages, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAppLocale } from "@/components/providers/intl-provider";
import { useOptionalSession } from "@/components/providers/session-provider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Button } from "@/components/ui/button";
import { localeNames, type Locale } from "@/lib/i18n/config";

export function LocaleSwitch({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale } = useAppLocale();
  const t = useTranslations("notifications");
  const session = useOptionalSession();
  const [pending, setPending] = useState(false);
  const next: Locale = locale === "fa" ? "en" : "fa";

  const switchLocale = async () => {
    setPending(true);
    setLocale(next);
    toast.success(t("languageUpdated"));

    if (session && isSupabaseConfigured()) {
      try {
        const updatedAt = new Date().toISOString();
        const supabase = getSupabaseBrowserClient();
        await supabase
          .from("profiles")
          .update({ preferred_language: next, updated_at: updatedAt })
          .eq("id", session.userId);
        session.setProfile({ ...session.profile, preferred_language: next, updated_at: updatedAt });
      } catch {
        // The interface language still changes; the profile catches up next save.
      }
    }
    setPending(false);
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? "icon-sm" : "sm"}
      onClick={() => void switchLocale()}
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
