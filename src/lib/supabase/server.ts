import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";
import type { UserProfile, UserSettings } from "@/types/domain";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component; middleware refreshes the session.
        }
      },
    },
  });
}

export async function getSessionUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}

export async function getProfileForUser(userId: string): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle<UserProfile>();

  return data ?? null;
}

export async function getSettingsForUser(userId: string): Promise<UserSettings | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle<UserSettings>();

  return data ?? null;
}

export async function requireSession() {
  if (!isSupabaseConfigured()) {
    return { configured: false as const, user: null, profile: null, settings: null };
  }

  const user = await getSessionUser();
  if (!user) {
    return { configured: true as const, user: null, profile: null, settings: null };
  }

  const [profile, settings] = await Promise.all([
    getProfileForUser(user.id),
    getSettingsForUser(user.id),
  ]);

  return { configured: true as const, user, profile, settings };
}
