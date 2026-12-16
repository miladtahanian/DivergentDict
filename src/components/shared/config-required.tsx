import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { DatabaseZap, KeyRound, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";

export async function ConfigRequired() {
  const t = await getTranslations("setup");
  const common = await getTranslations("common");

  return (
    <div className="mesh-bg flex min-h-dvh items-center justify-center px-4 py-16">
      <div className="w-full max-w-xl rounded-3xl border border-border bg-surface p-8 shadow-float sm:p-10">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <DatabaseZap className="size-6" />
        </div>
        <p className="editorial-kicker mt-6">{t("badge")}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-3 text-sm leading-7 text-muted">{t("subtitle")}</p>

        <div className="mt-6 space-y-3 rounded-2xl border border-border bg-background/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            {t("envTitle")}
          </p>
          <div className="flex items-center gap-2 text-sm">
            <KeyRound className="size-4 text-primary" />
            <code className="ltr-text font-mono text-[12px]">{t("envUrl")}</code>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <KeyRound className="size-4 text-primary" />
            <code className="ltr-text font-mono text-[12px]">{t("envKey")}</code>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Terminal className="size-4 text-muted" />
            <code className="ltr-text font-mono text-[12px]">{t("envAppUrl")}</code>
          </div>
        </div>

        <p className="mt-4 text-xs leading-6 text-muted">{t("restartNote")}</p>
        <p className="mt-1 text-xs leading-6 text-muted">{t("securityNote")}</p>

        <div className="mt-7 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/setup">{t("openSetupGuide")}</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/">{common("backHome")}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
