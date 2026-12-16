"use client";

import { useMutation } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { persistRow } from "@/lib/offline/sync";
import type { UserProfile, UserSettings } from "@/types/domain";

export async function fetchProfile(userId: string): Promise<UserProfile | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle<UserProfile>();
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchSettings(userId: string): Promise<UserSettings | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle<UserSettings>();
  if (error) throw new Error(error.message);
  return data;
}

export function useUpdateProfile() {
  const { userId, profile, setProfile } = useSession();

  return useMutation({
    mutationFn: async (patch: Partial<UserProfile>) => {
      const row = {
        ...profile,
        ...patch,
        id: userId,
        updated_at: new Date().toISOString(),
      };
      const result = await persistRow(userId, "profiles", row);
      return { ...result, row };
    },
    onSuccess: ({ row }) => setProfile(row),
  });
}

export function useUpdateSettings() {
  const { userId, settings, setSettings } = useSession();

  return useMutation({
    mutationFn: async (patch: Partial<UserSettings>) => {
      const row = {
        ...settings,
        ...patch,
        user_id: userId,
        updated_at: new Date().toISOString(),
      };
      const result = await persistRow(userId, "user_settings", row);
      return { ...result, row };
    },
    onSuccess: ({ row }) => setSettings(row),
  });
}

const ALLOWED_AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    throw new Error("avatarType");
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error("avatarSize");
  }

  const supabase = getSupabaseBrowserClient();
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const path = `${userId}/avatar-${Date.now()}.${extension}`;

  const { error } = await supabase.storage.from("avatars").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  return data.publicUrl;
}

export async function updateProfileAvatar(userId: string, url: string | null) {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: url, updated_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) throw new Error(error.message);
}
