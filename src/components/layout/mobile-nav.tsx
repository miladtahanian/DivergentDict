"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { MOBILE_NAV } from "./nav-items";

export function MobileNav() {
  const pathname = usePathname();
  const t = useTranslations();

  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-surface/90 backdrop-blur-xl lg:hidden"
      aria-label="Primary"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 px-2">
        {MOBILE_NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[10px] font-medium transition-colors",
                active ? "text-primary" : "text-muted",
              )}
            >
              <span
                className={cn(
                  "relative flex size-9 items-center justify-center rounded-xl transition-colors",
                  active ? "bg-primary/10" : "bg-transparent",
                )}
              >
                <Icon className="size-[19px]" strokeWidth={active ? 2.3 : 1.9} />
              </span>
              <span className="max-w-full truncate">{t(item.labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
