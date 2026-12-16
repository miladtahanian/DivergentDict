"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft, CloudOff, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandWordmark } from "@/components/shared/brand";
import { FOOTER_NAV, LEARN_NAV, WORKSPACE_NAV, type NavItem } from "./nav-items";
import { useSyncStatus } from "@/components/providers/sync-provider";

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const t = useTranslations();
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all",
        active
          ? "bg-primary/10 text-primary"
          : "text-muted hover:bg-accent hover:text-foreground",
      )}
    >
      <Icon
        className={cn(
          "size-[17px] shrink-0 transition-colors",
          active ? "text-primary" : "text-muted group-hover:text-foreground",
        )}
        strokeWidth={1.9}
      />
      <span className="truncate">{t(item.labelKey)}</span>
      {active ? <span className="ms-auto size-1.5 rounded-full bg-primary" /> : null}
    </Link>
  );
}

function Group({
  label,
  items,
  pathname,
  onNavigate,
}: {
  label: string;
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      <p className="px-3 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-[0.17em] text-muted/80">
        {label}
      </p>
      {items.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          active={pathname === item.href || pathname.startsWith(`${item.href}/`)}
          onNavigate={onNavigate}
        />
      ))}
    </div>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const t = useTranslations();
  const { pending, online, syncing, syncNow } = useSyncStatus();

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-16 items-center px-2">
        <Link href="/dashboard" onClick={onNavigate} className="rounded-lg">
          <BrandWordmark />
        </Link>
      </div>

      <nav className="scrollbar-thin min-h-0 flex-1 overflow-y-auto pb-4 pe-1">
        <Group label={t("navigation.learnGroup")} items={LEARN_NAV} pathname={pathname} onNavigate={onNavigate} />
        <Group
          label={t("navigation.workspaceGroup")}
          items={WORKSPACE_NAV}
          pathname={pathname}
          onNavigate={onNavigate}
        />
      </nav>

      <div className="border-t border-border/80 pt-2">
        <Group label={t("navigation.account")} items={FOOTER_NAV} pathname={pathname} onNavigate={onNavigate} />
        <button
          type="button"
          onClick={() => void syncNow()}
          disabled={!online || syncing}
          className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[11px] text-muted transition-colors hover:bg-accent disabled:opacity-70"
        >
          {online ? (
            <span className="relative flex size-2">
              <span
                className={cn(
                  "absolute inline-flex size-full rounded-full bg-success/50",
                  syncing && "animate-ping",
                )}
              />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
          ) : (
            <CloudOff className="size-3.5" />
          )}
          <span className="truncate">
            {!online
              ? t("offline.badge")
              : pending > 0
                ? t("offline.pending", { count: pending })
                : t("offline.everythingSynced")}
          </span>
          <RefreshCw className={cn("ms-auto size-3", syncing && "animate-spin")} />
        </button>
      </div>
    </div>
  );
}

export function DesktopSidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 border-e border-border/80 bg-surface/55 backdrop-blur-xl lg:block">
      <div className="h-full px-3 py-1">
        <SidebarContent />
      </div>
    </aside>
  );
}
