import { getLocale, getTranslations } from "next-intl/server";
import { AuthenticatedShell } from "@/components/layout/authenticated-shell";
import { PublicShell } from "@/components/layout/public-shell";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireSession } from "@/lib/supabase/server";
import { fallbackProfile, fallbackSettings } from "@/lib/profile";
import type { Locale } from "@/lib/i18n/config";

export async function generateMetadata() {
  const t = await getTranslations("dictionary");
  return { title: t("title"), description: t("subtitle") };
}

/**
 * The dictionary is public: guests can search and read entries without an
 * account. Signed-in visitors keep the full app shell (saving, collections,
 * synced history) and everything continues to work without Supabase configured.
 */
export default async function DictionaryLayout({ children }: { children: React.ReactNode }) {
  if (isSupabaseConfigured()) {
    const { user, profile, settings } = await requireSession();
    if (user) {
      const locale = (await getLocale()) as Locale;
      const common = await getTranslations("common");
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
  }

  return <PublicShell>{children}</PublicShell>;
}
