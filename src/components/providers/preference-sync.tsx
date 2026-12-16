"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/providers/session-provider";
import { setLocaleAction } from "@/app/actions/locale";

export function ThemeSync() {
  const { settings, userId } = useSession();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const key = `divergent-theme-synced:${userId}`;
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, "1");
    if (settings.theme !== theme) setTheme(settings.theme);
  }, [settings.theme, theme, setTheme, userId]);

  return null;
}

export function LocaleSync() {
  const { profile, userId } = useSession();
  const locale = useLocale();
  const router = useRouter();

  useEffect(() => {
    if (profile.preferred_language === locale) return;
    if (typeof window === "undefined") return;
    const key = `divergent-locale-synced:${userId}`;
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, "1");

    void setLocaleAction(profile.preferred_language).then(() => {
      document.documentElement.lang = profile.preferred_language;
      document.documentElement.dir = profile.preferred_language === "fa" ? "rtl" : "ltr";
      router.refresh();
    });
  }, [locale, profile.preferred_language, router, userId]);

  return null;
}
