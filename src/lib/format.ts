import type { Locale } from "@/lib/i18n/config";

const INTL_LOCALE: Record<Locale, string> = { fa: "fa-IR", en: "en-US" };

export function intlLocale(locale: Locale): string {
  return INTL_LOCALE[locale];
}

export function formatDate(
  value: string | Date,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    ...options,
    calendar: locale === "fa" ? "persian" : "gregory",
  }).format(date);
}

export function formatDateTime(value: string | Date, locale: Locale): string {
  return formatDate(value, locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateKey(
  dateKey: string,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
): string {
  const date = parseDateKey(dateKey);
  return formatDate(date, locale, options);
}

export function formatNumber(
  value: number,
  locale: Locale,
  options: Intl.NumberFormatOptions = { maximumFractionDigits: 1 },
): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale], options).format(value);
}

export function formatPercent(value: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(value / 100);
}

export function formatDurationShort(seconds: number, locale: Locale): string {
  if (seconds < 60) {
    return new Intl.NumberFormat(INTL_LOCALE[locale], {
      style: "unit",
      unit: "second",
      unitDisplay: "short",
      maximumFractionDigits: 0,
    }).format(seconds);
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return new Intl.NumberFormat(INTL_LOCALE[locale], {
      style: "unit",
      unit: "minute",
      unitDisplay: "short",
      maximumFractionDigits: 0,
    }).format(minutes);
  }
  const hours = Math.round((minutes / 60) * 10) / 10;
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    style: "unit",
    unit: "hour",
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(hours);
}

export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export function formatRelativeTime(value: string | Date, locale: Locale): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const diff = date.getTime() - Date.now();
  const formatter = new Intl.RelativeTimeFormat(INTL_LOCALE[locale], { numeric: "auto" });
  const abs = Math.abs(diff);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;
  const month = 30 * day;
  const year = 365 * day;

  if (abs < minute) return formatter.format(0, "minute");
  if (abs < hour) return formatter.format(Math.round(diff / minute), "minute");
  if (abs < day) return formatter.format(Math.round(diff / hour), "hour");
  if (abs < week) return formatter.format(Math.round(diff / day), "day");
  if (abs < month) return formatter.format(Math.round(diff / week), "week");
  if (abs < year) return formatter.format(Math.round(diff / month), "month");
  return formatter.format(Math.round(diff / year), "year");
}

export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
}

export function dateKeyOffset(days: number, from: Date = new Date()): string {
  const next = new Date(from);
  next.setDate(next.getDate() + days);
  return getDateKey(next);
}

export function startOfLocalDay(date: Date = new Date()): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function daysBetweenKeys(a: string, b: string): number {
  const first = Date.UTC(
    Number(a.slice(0, 4)),
    Number(a.slice(5, 7)) - 1,
    Number(a.slice(8, 10)),
  );
  const second = Date.UTC(
    Number(b.slice(0, 4)),
    Number(b.slice(5, 7)) - 1,
    Number(b.slice(8, 10)),
  );
  return Math.round((second - first) / 86_400_000);
}

export function getWeekdayShort(dateKey: string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    weekday: "short",
    calendar: locale === "fa" ? "persian" : "gregory",
  }).format(parseDateKey(dateKey));
}

export function getMonthShort(dateKey: string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    month: "short",
    calendar: locale === "fa" ? "persian" : "gregory",
  }).format(parseDateKey(dateKey));
}

export function getLastNDateKeys(days: number, from: Date = new Date()): string[] {
  return Array.from({ length: days }, (_, i) => dateKeyOffset(-(days - 1 - i), from));
}

export function isDue(nextReviewAt: string | null): boolean {
  if (!nextReviewAt) return true;
  return new Date(nextReviewAt).getTime() <= Date.now();
}

export function isOverdue(nextReviewAt: string | null): boolean {
  if (!nextReviewAt) return false;
  return new Date(nextReviewAt).getTime() < startOfLocalDay().getTime();
}

export function greetingKey(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "dashboard.greetingMorning";
  if (hour < 18) return "dashboard.greetingAfternoon";
  return "dashboard.greetingEvening";
}

export function calculateStreak(dateKeys: string[], todayKey = getDateKey()): number {
  const unique = new Set(dateKeys);
  if (!unique.has(todayKey) && !unique.has(dateKeyOffset(-1))) return 0;
  let cursor = unique.has(todayKey) ? todayKey : dateKeyOffset(-1);
  let streak = 0;
  while (unique.has(cursor)) {
    streak += 1;
    cursor = dateKeyOffset(-1, parseDateKey(cursor));
  }
  return streak;
}

export function localizedCollator(locale: Locale): Intl.Collator {
  return new Intl.Collator(INTL_LOCALE[locale], { sensitivity: "base" });
}

export function formatDurationLong(seconds: number, locale: Locale): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return formatDurationShort(seconds, locale);
  if (minutes < 60) return formatDurationShort(minutes * 60, locale);
  return formatDurationShort(minutes * 60, locale);
}
