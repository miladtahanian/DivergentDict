import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  BookOpen,
  Cloud,
  Languages,
  Layers,
  ListChecks,
  PenLine,
  Sparkles,
  Volume2,
} from "lucide-react";
import { BrandWordmark } from "@/components/shared/brand";
import { WordSearch } from "@/components/dictionary/word-search";
import { LocaleSwitch } from "@/components/layout/locale-switch";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

export async function generateMetadata() {
  const t = await getTranslations("landing");
  return { title: t("heroTitle"), description: t("heroSubtitle") };
}

export default async function LandingPage() {
  const t = await getTranslations("landing");
  const common = await getTranslations("common");
  const nav = await getTranslations("navigation");

  const starterWords = [
    "diverge",
    "resilience",
    "nuance",
    "meticulous",
    "ambiguous",
    "compelling",
  ];

  const features = [
    { icon: BookOpen, title: t("featureOneTitle"), desc: t("featureOneDesc") },
    { icon: Layers, title: t("featureTwoTitle"), desc: t("featureTwoDesc") },
    { icon: ListChecks, title: t("featureThreeTitle"), desc: t("featureThreeDesc") },
    { icon: PenLine, title: t("featureFourTitle"), desc: t("featureFourDesc") },
    { icon: Languages, title: t("featureFiveTitle"), desc: t("featureFiveDesc") },
    { icon: Cloud, title: t("featureSixTitle"), desc: t("featureSixDesc") },
  ];

  return (
    <div className="min-h-dvh overflow-x-hidden bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-5">
          <Link href="/" aria-label={common("appName")}>
            <BrandWordmark />
          </Link>
          <nav className="ms-auto hidden items-center gap-1 sm:flex">
            <Button asChild variant="ghost" size="sm">
              <Link href="/dictionary">{nav("dictionary")}</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/about">{nav("about")}</Link>
            </Button>
            <LocaleSwitch compact />
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">{t("signIn")}</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">{t("getStarted")}</Link>
            </Button>
          </nav>
          <div className="ms-auto flex items-center gap-1 sm:hidden">
            <LocaleSwitch compact />
            <ThemeToggle />
            <Button asChild size="sm">
              <Link href="/register">{common("start")}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 mesh-bg" aria-hidden />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] dotted-grid opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-5 pb-20 pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-28 lg:pt-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-medium text-primary">
                <Sparkles className="size-3.5" />
                {t("badge")}
              </span>
              <h1 className="hero-title mt-6">{t("heroTitle")}</h1>
              <p className="mt-6 max-w-xl text-[15px] leading-8 text-muted sm:text-base">
                {t("heroSubtitle")}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/register">
                    {t("getStarted")}
                    <ArrowRight className="size-4 rtl:rotate-180" />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg">
                  <Link href="/dictionary">{t("exploreDictionary")}</Link>
                </Button>
                <Button asChild variant="ghost" size="lg">
                  <Link href="/login">{t("signIn")}</Link>
                </Button>
              </div>
              <p className="mt-5 text-xs text-muted">{t("languageNote")}</p>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -inset-4 rounded-[2rem] bg-primary/10 blur-2xl" aria-hidden />
              <div className="relative rounded-3xl border border-border bg-surface p-6 shadow-float sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                    Divergent
                  </span>
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-muted">
                    {common("word")}
                  </span>
                </div>
                <div className="mt-6 flex items-baseline gap-3">
                  <h2 className="text-3xl font-semibold tracking-tight">{t("sampleWord")}</h2>
                  <Volume2 className="size-4 text-primary" />
                </div>
                <p className="ipa mt-1 text-sm text-muted">{t("samplePhonetic")}</p>
                <div className="mt-5 h-px bg-border" />
                <p className="mt-5 text-sm leading-7 text-foreground/85">{t("sampleDefinition")}</p>
                <p className="mt-4 text-sm leading-7 text-muted">{t("sampleTranslation")}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {["rel_trg", "rel_syn", "rel_ant"].map((key, index) => (
                    <span
                      key={key}
                      className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px] text-muted"
                    >
                      {["diverge", "branch", "converge"][index]}
                    </span>
                  ))}
                </div>
                <div className="mt-6 grid grid-cols-3 gap-2">
                  {[
                    ["SM-2", "+4"],
                    ["REVIEW", "1d"],
                    ["STATUS", "NEW"],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-border bg-background p-2.5 text-center">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="dictionary" className="relative mx-auto w-full max-w-6xl px-5 pb-16 lg:pb-20">
          <div className="relative rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-10">
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden>
              <div className="absolute inset-0 mesh-bg opacity-60" />
            </div>
            <div className="relative mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-success/25 bg-success/10 px-3 py-1 text-[11px] font-medium text-success">
                <BookOpen className="size-3.5" />
                {t("dictionaryBadge")}
              </span>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t("dictionaryTitle")}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-muted">
                {t("dictionaryDesc")}
              </p>
              <WordSearch className="mx-auto mt-6 max-w-xl" />
              <p className="mt-3 text-[11px] leading-5 text-muted">{t("dictionarySource")}</p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <span className="text-[11px] font-medium text-muted">{t("dictionaryTry")}</span>
                {starterWords.map((word) => (
                  <Link
                    key={word}
                    href={`/dictionary/${encodeURIComponent(word)}`}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    {word}
                  </Link>
                ))}
              </div>
              <div className="mt-6">
                <Button asChild variant="ghost" size="sm">
                  <Link href="/dictionary">
                    {t("exploreDictionary")}
                    <ArrowRight className="size-3.5 rtl:rotate-180" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border/70 bg-surface/45">
          <div className="mx-auto grid w-full max-w-6xl gap-x-10 gap-y-10 px-5 py-16 sm:grid-cols-2 lg:grid-cols-3 lg:py-20">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="group">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" strokeWidth={1.9} />
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold tracking-tight">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted">{feature.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-20">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-surface px-6 py-14 text-center shadow-soft sm:px-12">
            <div className="pointer-events-none absolute inset-0 mesh-bg opacity-70" aria-hidden />
            <blockquote className="relative mx-auto max-w-2xl text-balance text-2xl font-medium leading-relaxed tracking-tight sm:text-3xl">
              {t("quote")}
            </blockquote>
            <p className="relative mt-5 text-sm text-muted">{t("footerNote")}</p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href="/register">
                  {t("getStarted")}
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/about">{nav("about")}</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-muted sm:flex-row">
          <BrandWordmark compact />
          <p className="text-center">{t("footerNote")}</p>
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

