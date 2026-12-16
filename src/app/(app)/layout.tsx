import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { AuthenticatedShell } from "@/components/layout/authenticated-shell";
import { ConfigRequired } from "@/components/shared/config-required";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireSession } from "@/lib/supabase/server";
import { fallbackProfile, fallbackSettings } from "@/lib/profile";
import type { Locale } from "@/lib/i18n/config";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return <ConfigRequired />;
  }

  const { user, profile, settings } = await requireSession();
  if (!user) {
    redirect("/login");
  }

  const locale = (await getLocale()) as Locale;
  const common = await getTranslations("common");
  const resolvedProfile = profile ?? fallbackProfile(user, locale, common("appName"));
  const resolvedSettings = settings ?? fallbackSettings(user.id);

  return (
    <AuthenticatedShell
      user={user}
      profile={resolvedProfile}
      settings={resolvedSettings}
    >
      {children}
    </AuthenticatedShell>
  );
}
