"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { CloudOff, RefreshCw, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSyncStatus } from "@/components/providers/sync-provider";
import { Button } from "@/components/ui/button";
import { LocaleSwitch } from "./locale-switch";
import { MobileMenu } from "./mobile-menu";
import { ProfileMenu } from "./profile-menu";
import { ThemeToggle } from "./theme-toggle";

function SyncChip() {
  const t = useTranslations("offline");
  const { online, pending, syncing, syncNow } = useSyncStatus();

  return (
    <button
      type="button"
      onClick={() => void syncNow()}
      disabled={!online || syncing}
      title={online ? t("everythingSynced") : t("badge")}
      aria-label={online ? t("everythingSynced") : t("badge")}
      className={cn(
        "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors sm:flex",
        online
          ? "border-border bg-surface text-muted hover:text-foreground"
          : "border-warning/30 bg-warning/10 text-warning",
      )}
    >
      {online ? (
        <>
          <span className="relative flex size-1.5">
            {syncing ? (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success/60" />
            ) : null}
            <span className="relative inline-flex size-1.5 rounded-full bg-success" />
          </span>
          {pending > 0 ? t("pending", { count: pending }) : t("online")}
        </>
      ) : (
        <>
          <CloudOff className="size-3" />
          {t("badge")}
        </>
      )}
      {syncing ? <RefreshCw className="size-3 animate-spin" /> : null}
    </button>
  );
}

export function AppHeader() {
  const t = useTranslations();

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center gap-2 px-4 sm:px-6 lg:px-8">
        <MobileMenu />

        <Link
          href="/dictionary"
          className="group hidden h-9 flex-1 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm text-muted shadow-sm transition-colors hover:border-primary/40 sm:flex sm:max-w-sm"
        >
          <Search className="size-4 text-muted transition-colors group-hover:text-primary" />
          <span className="truncate">{t("common.searchPlaceholder")}</span>
          <kbd className="ms-auto hidden rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted lg:block">
            /
          </kbd>
        </Link>

        <div className="ms-auto flex items-center gap-1">
          <SyncChip />
          <LocaleSwitch compact />
          <ThemeToggle />
          <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
