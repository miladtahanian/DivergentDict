"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { AuthenticatedShell } from "@/components/layout/authenticated-shell";
import { ConfigRequired } from "@/components/shared/config-required";
import { useAuthSession } from "@/components/providers/auth-session-provider";
import { fallbackProfile, fallbackSettings } from "@/lib/profile";
import type { Locale } from "@/lib/i18n/config";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { configured, loading, user, profile, settings } = useAuthSession();
  const locale = useLocale() as Locale;
  const common = useTranslations("common");

  useEffect(() => {
    if (!configured || loading || user) return;
    const current = pathname.replace(/\/+$/, "") || "/";
    const next = current === "/dashboard" ? "" : `${current}/`;
    router.replace(
      next ? `/login/?next=${encodeURIComponent(next)}` : "/login/",
    );
  }, [configured, loading, user, router, pathname]);

  if (!configured) {
    return <ConfigRequired />;
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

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
