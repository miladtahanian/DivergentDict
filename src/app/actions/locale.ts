"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { createSupabaseServerClient, getSessionUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return { ok: false as const };

  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  if (isSupabaseConfigured()) {
    try {
      const user = await getSessionUser();
      if (user) {
        const supabase = await createSupabaseServerClient();
        await supabase
          .from("profiles")
          .update({ preferred_language: locale, updated_at: new Date().toISOString() })
          .eq("id", user.id);
      }
    } catch {
      // The cookie still changes the interface; the profile catches up next save.
    }
  }

  revalidatePath("/", "layout");
  return { ok: true as const };
}
