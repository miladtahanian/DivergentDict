import type { User } from "@supabase/supabase-js";
import { AppHeader } from "@/components/layout/app-header";
import { DesktopSidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SessionProvider } from "@/components/providers/session-provider";
import { SyncProvider } from "@/components/providers/sync-provider";
import { LocaleSync, ThemeSync } from "@/components/providers/preference-sync";
import type { UserProfile, UserSettings } from "@/types/domain";

export function AuthenticatedShell({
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
  return (
    <SessionProvider user={user} profile={profile} settings={settings}>
      <SyncProvider>
        <ThemeSync />
        <LocaleSync />
        <div className="flex min-h-dvh">
          <DesktopSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <AppHeader />
            <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12">
              {children}
            </main>
          </div>
        </div>
        <MobileNav />
      </SyncProvider>
    </SessionProvider>
  );
}
