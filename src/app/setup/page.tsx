import Link from "next/link";
import { CheckCircle2, CircleAlert, DatabaseZap, ExternalLink, KeyRound, Terminal } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { BrandWordmark } from "@/components/shared/brand";
import { LocaleSwitch } from "@/components/layout/locale-switch";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function generateMetadata() {
  const t = await getTranslations("setup");
  return { title: t("title") };
}

export default async function SetupPage() {
  const t = await getTranslations("setup");
  const common = await getTranslations("common");
  const configured = isSupabaseConfigured();

  const steps = [
    { title: t("stepOne"), desc: t("stepOneDesc") },
    { title: t("stepTwo"), desc: t("stepTwoDesc") },
    { title: t("stepThree"), desc: t("stepThreeDesc") },
    { title: t("stepFour"), desc: t("stepFourDesc") },
  ];

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5">
          <Link href="/" aria-label={common("appName")}>
            <BrandWordmark />
          </Link>
          <div className="flex items-center gap-1">
            <LocaleSwitch compact />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 py-12">
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <DatabaseZap className="size-6" />
          </div>
          <div>
            <p className="editorial-kicker">{t("badge")}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t("title")}</h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-muted">{t("subtitle")}</p>
          </div>
        </div>

        <div
          className={`mt-8 flex items-center gap-3 rounded-2xl border p-4 text-sm ${
            configured
              ? "border-success/30 bg-success/8 text-success"
              : "border-warning/30 bg-warning/8 text-warning"
          }`}
        >
          {configured ? (
            <CheckCircle2 className="size-5 shrink-0" />
          ) : (
            <CircleAlert className="size-5 shrink-0" />
          )}
          <span className="leading-6">
            {configured ? common("success") : t("missingLabel")}
          </span>
        </div>

        <ol className="mt-8 space-y-4">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-4 rounded-2xl border border-border bg-surface p-5 shadow-soft">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                {index + 1}
              </span>
              <div>
                <h2 className="text-sm font-semibold">{step.title}</h2>
                <p className="mt-1 text-sm leading-6 text-muted">{step.desc}</p>
                {index === 1 ? (
                  <div className="mt-3 space-y-2 rounded-xl border border-border bg-background p-3">
                    {[t("envUrl"), t("envKey"), t("envAppUrl")].map((key) => (
                      <div key={key} className="flex items-center gap-2">
                        <KeyRound className="size-3.5 text-primary" />
                        <code className="force-ltr font-mono text-[11px]">{key}</code>
                      </div>
                    ))}
                  </div>
                ) : null}
                {index === 2 ? (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-border bg-background p-3">
                    <Terminal className="mt-0.5 size-3.5 text-muted" />
                    <code className="force-ltr font-mono text-[11px]">
                      supabase/migrations/0001_init.sql
                    </code>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 rounded-2xl border border-border bg-surface p-5 text-sm leading-6 text-muted">
          <p>{t("secretNote")}</p>
          <p className="mt-2">{t("securityNote")}</p>
          <p className="mt-2">{t("restartNote")}</p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/">{common("backHome")}</Link>
          </Button>
          <Button asChild variant="secondary">
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer noopener"
            >
              Supabase
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
        </div>
        <p className="mt-8 text-xs text-muted">{t("readmeLink")} — README.md</p>
      </main>
    </div>
  );
}
