import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BrandWordmark } from "@/components/shared/brand";
import { LocaleSwitch } from "@/components/layout/locale-switch";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

/**
 * Shell for public pages that do not require an account (e.g. the dictionary).
 * Authenticated visitors get the full app shell from the route layout instead.
 */
export async function PublicShell({ children }: { children: React.ReactNode }) {
  const common = await getTranslations("common");
  const nav = await getTranslations("navigation");
  const landing = await getTranslations("landing");

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 sm:px-5">
          <Link href="/" aria-label={common("appName")} className="rounded-lg">
            <BrandWordmark />
          </Link>
          <nav className="ms-auto flex items-center gap-1">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/dictionary">{nav("dictionary")}</Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="hidden md:inline-flex">
              <Link href="/about">{nav("about")}</Link>
            </Button>
            <LocaleSwitch compact />
            <ThemeToggle />
            <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">{landing("signIn")}</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">
                <span className="sm:hidden">{common("start")}</span>
                <span className="hidden sm:inline">{landing("getStarted")}</span>
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-5 py-7 text-xs text-muted sm:flex-row">
          <BrandWordmark compact />
          <p className="text-center">{landing("footerNote")}</p>
          <div className="flex items-center gap-4">
            <Link href="/dictionary" className="transition-colors hover:text-foreground">
              {nav("dictionary")}
            </Link>
            <Link href="/about" className="transition-colors hover:text-foreground">
              {nav("about")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
