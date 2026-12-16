import type { User } from "@supabase/supabase-js";
import type { Locale } from "@/lib/i18n/config";
import type { UserProfile, UserSettings } from "@/types/domain";

export function displayNameForUser(user: User, fallback = "Learner"): string {
  const metadata = user.user_metadata as Record<string, unknown> | undefined;
  const name = metadata?.display_name ?? metadata?.full_name ?? metadata?.name;
  if (typeof name === "string" && name.trim()) return name.trim().slice(0, 60);
  const email = user.email ?? "";
  return email.split("@")[0]?.slice(0, 60) || fallback;
}

export function fallbackProfile(
  user: User,
  locale: Locale,
  fallbackName = "Learner",
): UserProfile {
  const now = new Date().toISOString();
  return {
    id: user.id,
    display_name: displayNameForUser(user, fallbackName),
    avatar_url: null,
    preferred_language: locale,
    learning_level: "B1",
    daily_goal: 10,
    pronunciation_accent: "us",
    created_at: now,
    updated_at: now,
  };
}

export function fallbackSettings(userId: string): UserSettings {
  return {
    user_id: userId,
    theme: "system",
    speech_rate: 1,
    search_history_enabled: true,
    notifications_enabled: false,
    last_backup_at: null,
    updated_at: new Date().toISOString(),
  };
}
