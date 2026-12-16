export const locales = ["fa", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fa";
export const LOCALE_COOKIE = "divergent_locale";
export const THEME_COOKIE = "divergent_theme";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function dirFor(locale: Locale): "rtl" | "ltr" {
  return locale === "fa" ? "rtl" : "ltr";
}

export const localeNames: Record<Locale, string> = {
  fa: "فارسی",
  en: "English",
};
