"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import type { UserProfile, UserSettings } from "@/types/domain";

interface SessionContextValue {
  user: User;
  userId: string;
  email: string;
  profile: UserProfile;
  settings: UserSettings;
  setProfile: (profile: UserProfile) => void;
  setSettings: (settings: UserSettings) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({
  user,
  profile,
  settings,
  children,
}: {
  user: User;
  profile: UserProfile;
  settings: UserSettings;
  children: React.ReactNode;
}) {
  const [currentProfile, setProfile] = useState(profile);
  const [currentSettings, setSettings] = useState(settings);

  useEffect(() => setProfile(profile), [profile]);
  useEffect(() => setSettings(settings), [settings]);

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      userId: user.id,
      email: user.email ?? "",
      profile: currentProfile,
      settings: currentSettings,
      setProfile,
      setSettings,
    }),
    [user, currentProfile, currentSettings],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useOptionalSession(): SessionContextValue | null {
  return useContext(SessionContext);
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used inside SessionProvider");
  }
  return context;
}
