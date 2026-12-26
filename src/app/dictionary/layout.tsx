"use client";

import { useLocale, useTranslations } from "next-intl";
import { AuthenticatedShell } from "@/components/layout/authenticated-shell";
import { PublicShell } from "@/components/layout/public-shell";
import { useAuthSession } from "@/components/providers/auth-session-provider";
import { fallbackProfile, fallbackSettings } from "@/lib/profile";
import type { Locale } from "@/lib/i18n/config";

/**
 * The dictionary is public: guests can search and read entries without an
 * account. Signed-in visitors keep the full app shell (saving, collections,
 * synced history) and everything continues to work without Supabase configured.
 */
export default function DictionaryLayout({ children }: { children: React.ReactNode }) {
  const { configured, user, profile, settings } = useAuthSession();
  const locale = useLocale() as Locale;
  const common = useTranslations("common");

  if (configured && user) {
    return (
      <AuthenticatedShell
        user={user}
        profile={profile ?? fallbackProfile(user, locale, common("appName"))}
        settings={settings ?? fallbackSettings(user.id)}
      >
        {children}
      </AuthenticatedShell>
    );
  }

  return <PublicShell>{children}</PublicShell>;
}
