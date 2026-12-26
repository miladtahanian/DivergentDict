"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";
import { useLocale } from "next-intl";
import { useSession } from "@/components/providers/session-provider";
import { useAppLocale } from "@/components/providers/intl-provider";
import { isLocale } from "@/lib/i18n/config";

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
  const { setLocale } = useAppLocale();

  useEffect(() => {
    if (profile.preferred_language === locale) return;
    if (typeof window === "undefined") return;
    const key = `divergent-locale-synced:${userId}`;
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, "1");

    if (isLocale(profile.preferred_language)) setLocale(profile.preferred_language);
  }, [locale, profile.preferred_language, setLocale, userId]);

  return null;
}
