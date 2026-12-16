import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { BrandWordmark } from "@/components/shared/brand";
import { LocaleSwitch } from "@/components/layout/locale-switch";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export async function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const t = await getTranslations("auth");
  const common = await getTranslations("common");

  return (
    <div className="relative min-h-dvh overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 mesh-bg" aria-hidden />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-6 sm:px-8">
        <header className="flex items-center justify-between">
          <Link href="/" aria-label={common("appName")}>
            <BrandWordmark />
          </Link>
          <div className="flex items-center gap-1">
            <LocaleSwitch compact />
            <ThemeToggle />
          </div>
        </header>

        <div className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1fr_minmax(380px,430px)] lg:gap-20">
          <div className="hidden lg:block">
            <p className="editorial-kicker">{common("appName")}</p>
            <h2 className="mt-4 max-w-md text-balance text-5xl font-semibold leading-[1.05] tracking-[-0.04em]">
              {common("tagline")}
            </h2>
            <p className="mt-6 max-w-sm text-[15px] leading-7 text-muted">
              {t("authNotice")}
            </p>
            <div className="mt-8 flex items-center gap-2.5 rounded-2xl border border-border bg-surface/70 p-4 text-sm text-muted shadow-soft backdrop-blur">
              <ShieldCheck className="size-5 shrink-0 text-success" />
              <p className="leading-6">{t("authNotice")}</p>
            </div>
          </div>

          <div className="w-full">
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-float sm:p-8">
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              {subtitle ? <p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p> : null}
              <div className="mt-6">{children}</div>
            </div>
            {footer ? <div className="mt-5 text-center text-sm text-muted">{footer}</div> : null}
            <div className="mt-6 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
              >
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {common("backHome")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
