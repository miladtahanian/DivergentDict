"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useLocale } from "next-intl";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { fallbackProfile, fallbackSettings } from "@/lib/profile";
import type { Locale } from "@/lib/i18n/config";
import type { UserProfile, UserSettings } from "@/types/domain";

interface AuthSessionValue {
  configured: boolean;
  loading: boolean;
  user: User | null;
  profile: UserProfile | null;
  settings: UserSettings | null;
}

const AuthSessionContext = createContext<AuthSessionValue>({
  configured: false,
  loading: false,
  user: null,
  profile: null,
  settings: null,
});

export function useAuthSession(): AuthSessionValue {
  return useContext(AuthSessionContext);
}

/**
 * Loads the Supabase session in the browser. Works with static hosting because
 * authentication uses the Supabase JS client directly (no server session).
 */
export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const locale = useLocale() as Locale;
  const [state, setState] = useState<AuthSessionValue>({
    configured,
    loading: configured,
    user: null,
    profile: null,
    settings: null,
  });

  useEffect(() => {
    if (!configured) return;

    const supabase = getSupabaseBrowserClient();
    let active = true;

    const load = async (user: User | null) => {
      if (!active) return;
      if (!user) {
        setState({ configured: true, loading: false, user: null, profile: null, settings: null });
        return;
      }

      setState({
        configured: true,
        loading: false,
        user,
        profile: fallbackProfile(user, locale),
        settings: fallbackSettings(user.id),
      });

      try {
        const [{ data: profile }, { data: settings }] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<UserProfile>(),
          supabase
            .from("user_settings")
            .select("*")
            .eq("user_id", user.id)
            .maybeSingle<UserSettings>(),
        ]);
        if (!active) return;
        setState({
          configured: true,
          loading: false,
          user,
          profile: profile ?? fallbackProfile(user, locale),
          settings: settings ?? fallbackSettings(user.id),
        });
      } catch {
        // Keep the fallback profile/settings when the cloud rows cannot be read.
      }
    };

    void supabase.auth.getSession().then(({ data }) => load(data.session?.user ?? null));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void load(session?.user ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [configured, locale]);

  return <AuthSessionContext.Provider value={state}>{children}</AuthSessionContext.Provider>;
}
