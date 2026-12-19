import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  Check,
  Cloud,
  Layers,
  ListChecks,
  Quote,
  RotateCcw,
  Search,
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
  return { title: t("metaTitle"), description: t("metaDescription") };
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

  const entryFeatures = [
    { icon: BookOpen, title: t("entryOneTitle"), desc: t("entryOneDesc") },
    { icon: Volume2, title: t("entryTwoTitle"), desc: t("entryTwoDesc") },
    { icon: Quote, title: t("entryThreeTitle"), desc: t("entryThreeDesc") },
    { icon: Sparkles, title: t("entryFourTitle"), desc: t("entryFourDesc") },
  ];

  const rememberFeatures = [
    { icon: BookmarkPlus, title: t("rememberOneTitle"), desc: t("rememberOneDesc") },
    { icon: RotateCcw, title: t("rememberTwoTitle"), desc: t("rememberTwoDesc") },
    { icon: ListChecks, title: t("rememberThreeTitle"), desc: t("rememberThreeDesc") },
    { icon: Cloud, title: t("rememberFourTitle"), desc: t("rememberFourDesc") },
  ];

  const steps = [
    { title: t("stepOneTitle"), desc: t("stepOneDesc") },
    { title: t("stepTwoTitle"), desc: t("stepTwoDesc") },
    { title: t("stepThreeTitle"), desc: t("stepThreeDesc") },
  ];

  return (
    <div className="min-h-dvh overflow-x-hidden bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-5">
          <Link href="/" aria-label={common("appName")} className="rounded-lg">
            <BrandWordmark />
          </Link>
          <nav className="ms-auto hidden items-center gap-1 sm:flex">
            <Button asChild variant="ghost" size="sm">
              <Link href="/dictionary">{nav("dictionary")}</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/about">{nav("about")}</Link>
            </Button>
            <span className="mx-1 h-6 w-px bg-border" aria-hidden />
            <LocaleSwitch compact />
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">{t("signIn")}</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/register">{t("getStarted")}</Link>
            </Button>
          </nav>
          <div className="ms-auto flex items-center gap-1 sm:hidden">
            <Button asChild variant="ghost" size="sm">
              <Link href="/dictionary">{nav("dictionary")}</Link>
            </Button>
            <LocaleSwitch compact />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 mesh-bg" aria-hidden />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[460px] dotted-grid opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]"
            aria-hidden
          />
          <div className="relative mx-auto w-full max-w-4xl px-5 pb-14 pt-14 text-center sm:pt-20 lg:pb-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-success/25 bg-success/10 px-3 py-1 text-[11px] font-medium text-success">
              <Search className="size-3.5" />
              {t("badge")}
            </span>
            <h1 className="hero-title mx-auto mt-6 max-w-3xl">{t("heroTitle")}</h1>
            <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-8 text-muted sm:text-base">
              {t("heroSubtitle")}
            </p>

            <div className="relative mx-auto mt-9 max-w-2xl text-start">
              <div className="absolute -inset-3 rounded-[2rem] bg-primary/10 blur-2xl" aria-hidden />
              <div className="relative rounded-3xl border border-border bg-surface p-4 shadow-float sm:p-5">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                    <Search className="size-3" />
                    {nav("dictionary")}
                  </span>
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-muted">
                    {common("word")}
                  </span>
                </div>
                <WordSearch />
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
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
              </div>
            </div>

            <p className="mt-4 text-[11px] leading-5 text-muted">{t("dictionarySource")}</p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted">
              {[t("guestPointOne"), t("guestPointTwo"), t("guestPointThree")].map((point) => (
                <span key={point} className="inline-flex items-center gap-1.5">
                  <Check className="size-3.5 text-success" />
                  {point}
                </span>
              ))}
            </div>

            <p className="mt-5 text-xs leading-6 text-muted">{t("noAccountNote")}</p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-xs">
              <Link
                href="/login"
                className="font-medium text-muted transition-colors hover:text-foreground"
              >
                {t("signIn")}
              </Link>
              <span className="text-border" aria-hidden>
                •
              </span>
              <Link href="/register" className="font-medium text-primary hover:underline">
                {t("getStarted")}
              </Link>
            </div>
          </div>
        </section>

        <section className="border-y border-border/70 bg-surface/45">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_0.85fr] lg:items-center lg:gap-14 lg:py-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-medium text-primary">
                <BookOpen className="size-3.5" />
                {t("entryBadge")}
              </span>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t("entryTitle")}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-muted">{t("entryDesc")}</p>
              <div className="mt-8 grid gap-x-6 gap-y-7 sm:grid-cols-2">
                {entryFeatures.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <div key={feature.title} className="group">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="size-5" strokeWidth={1.9} />
                      </div>
                      <h3 className="mt-4 text-[15px] font-semibold tracking-tight">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm leading-7 text-muted">{feature.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -inset-4 rounded-[2rem] bg-primary/10 blur-2xl" aria-hidden />
              <div className="relative rounded-3xl border border-border bg-surface p-6 shadow-float sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                    {t("sampleLabel")}
                  </span>
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-muted">
                    {common("word")}
                  </span>
                </div>
                <div className="mt-6 flex items-baseline gap-3">
                  <h3 className="text-3xl font-semibold tracking-tight">{t("sampleWord")}</h3>
                  <Volume2 className="size-4 text-primary" />
                </div>
                <p className="ipa mt-1 text-sm text-muted">{t("samplePhonetic")}</p>
                <div className="mt-5 h-px bg-border" />
                <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {t("sampleMeaningLabel")}
                </p>
                <p className="mt-2 text-sm leading-7 text-foreground/85">{t("sampleDefinition")}</p>
                <p className="mt-3 text-sm leading-7 text-muted" dir="rtl" lang="fa">
                  {t("sampleTranslation")}
                </p>
                <div className="mt-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    {t("sampleRelatedLabel")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {["branch", "split", "converge"].map((word) => (
                      <span
                        key={word}
                        className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px] text-muted"
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-16 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_0.85fr] lg:items-center lg:gap-14">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-medium text-primary">
                <Sparkles className="size-3.5" />
                {t("rememberBadge")}
              </span>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t("rememberTitle")}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-muted">{t("rememberDesc")}</p>
              <div className="mt-8 grid gap-x-6 gap-y-7 sm:grid-cols-2">
                {rememberFeatures.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <div key={feature.title} className="group">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-success/10 text-success transition-colors group-hover:bg-success group-hover:text-white">
                        <Icon className="size-5" strokeWidth={1.9} />
                      </div>
                      <h3 className="mt-4 text-[15px] font-semibold tracking-tight">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm leading-7 text-muted">{feature.desc}</p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-6 rounded-xl border border-border bg-surface px-4 py-3 text-xs leading-6 text-muted">
                {t("rememberNote")}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild variant="secondary">
                  <Link href="/register">{t("rememberCta")}</Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link href="/dictionary">
                    {t("rememberSecondary")}
                    <ArrowRight className="size-3.5 rtl:rotate-180" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -inset-4 rounded-[2rem] bg-success/10 blur-2xl" aria-hidden />
              <div className="relative rounded-3xl border border-border bg-surface p-6 shadow-float sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                    <RotateCcw className="size-3" />
                    {t("studyLabel")}
                  </span>
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
                    {t("studyStatus")}
                  </span>
                </div>
                <div className="mt-6">
                  <h3 className="text-2xl font-semibold tracking-tight">{t("studyWord")}</h3>
                  <p className="mt-1 text-sm leading-7 text-muted" dir="rtl" lang="fa">
                    {t("studyTranslation")}
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-3 gap-2">
                  {[
                    [t("studyNextReview"), t("studyNextReviewValue")],
                    [t("studyEase"), t("studyEaseValue")],
                    [t("studyRepetitions"), t("studyRepetitionsValue")],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-border bg-background p-2.5 text-center"
                    >
                      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums">{value}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {[t("studyRateAgain"), t("studyRateGood"), t("studyRateEasy")].map((label) => (
                    <span
                      key={label}
                      className="rounded-full border border-border bg-background px-3 py-1.5 text-[11px] font-medium text-muted"
                    >
                      {label}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-[11px] leading-5 text-muted">{t("studyHint")}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border/70 bg-surface/45">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 lg:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-medium text-primary">
                <Layers className="size-3.5" />
                {t("stepsBadge")}
              </span>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t("stepsTitle")}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-muted">{t("stepsDesc")}</p>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-3">
              {steps.map((step, index) => (
                <div
                  key={step.title}
                  className="relative rounded-2xl border border-border bg-surface p-6 shadow-sm"
                >
                  <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-[15px] font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-20">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-surface px-6 py-14 text-center shadow-soft sm:px-12">
            <div className="pointer-events-none absolute inset-0 mesh-bg opacity-70" aria-hidden />
            <div className="relative mx-auto max-w-2xl">
              <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
                {t("ctaTitle")}
              </h2>
              <p className="mt-3 text-sm leading-7 text-muted">{t("ctaDesc")}</p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg">
                  <Link href="/dictionary">
                    {t("ctaPrimary")}
                    <ArrowRight className="size-4 rtl:rotate-180" />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg">
                  <Link href="/register">{t("ctaSecondary")}</Link>
                </Button>
              </div>
              <blockquote className="mt-8 text-sm text-muted">{t("quote")}</blockquote>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-muted sm:flex-row">
          <BrandWordmark compact />
          <p className="text-center">{t("footerNote")}</p>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline">{t("languageNote")}</span>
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
