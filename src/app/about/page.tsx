import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpenCheck,
  Code2,
  Github,
  Globe,
  GraduationCap,
  Heart,
  HeartHandshake,
  Instagram,
  Layers,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandWordmark } from "@/components/shared/brand";
import { LocaleSwitch } from "@/components/layout/locale-switch";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { getSiteUrl } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("about");
  const locale = await getLocale();
  const site = getSiteUrl();
  const title = t("metaTitle");
  const description = t("metaDescription");

  return {
    title: { absolute: title },
    description,
    keywords: t("metaKeywords")
      .split(",")
      .map((keyword) => keyword.trim())
      .filter(Boolean),
    authors: [{ name: "Milad Tahanian", url: "https://github.com/miladtahanian" }],
    creator: "Milad Tahanian",
    publisher: "Divergent",
    category: "education",
    alternates: { canonical: "/about" },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      type: "website",
      siteName: "Divergent",
      locale: locale === "fa" ? "fa_IR" : "en_US",
      alternateLocale: locale === "fa" ? ["en_US"] : ["fa_IR"],
      url: `${site}/about`,
      title,
      description,
      images: [
        {
          url: "/ProfileMilad.jpg",
          width: 1000,
          height: 1000,
          alt: t("miladAlt"),
        },
        {
          url: "/ProfileAlish.jpg",
          width: 1440,
          height: 1440,
          alt: t("mohammadAlt"),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/ProfileMilad.jpg"],
    },
  };
}

export default async function AboutPage() {
  const t = await getTranslations("about");
  const common = await getTranslations("common");
  const nav = await getTranslations("navigation");
  const locale = await getLocale();
  const site = getSiteUrl();
  const aboutUrl = `${site}/about`;

  const stats = [
    { value: t("statTeachingValue"), label: t("statTeachingLabel") },
    { value: t("statEngineeringValue"), label: t("statEngineeringLabel") },
    { value: t("statFriendshipValue"), label: t("statFriendshipLabel") },
  ];

  const values = [
    { icon: ShieldCheck, title: t("valueHonesty"), desc: t("valueHonestyDesc") },
    { icon: BookOpenCheck, title: t("valueDepth"), desc: t("valueDepthDesc") },
    { icon: HeartHandshake, title: t("valuePrivacy"), desc: t("valuePrivacyDesc") },
  ];

  const stack = [
    t("techNext"),
    t("techSupabase"),
    t("techTailwind"),
    t("techI18n"),
    t("techTanStack"),
    t("techCharts"),
  ];

  const miladTags = [t("miladTagOne"), t("miladTagTwo"), t("miladTagThree")];
  const mohammadTags = [
    t("mohammadTagOne"),
    t("mohammadTagTwo"),
    t("mohammadTagThree"),
  ];

  const contactLinks = [
    {
      href: "https://github.com/miladtahanian",
      label: t("github"),
      value: "github.com/miladtahanian",
      icon: Github,
      external: true,
    },
    {
      href: "https://miladtahanianportfolio.vercel.app/",
      label: t("portfolioLabel"),
      value: "miladtahanianportfolio.vercel.app",
      icon: Globe,
      external: true,
    },
    {
      href: "https://t.me/miladtahanian",
      label: t("telegramLabel"),
      value: "t.me/miladtahanian",
      icon: Send,
      external: true,
    },
    {
      href: "https://instagram.com/milad.tahanian",
      label: t("instagramLabel"),
      value: "instagram.com/milad.tahanian",
      icon: Instagram,
      external: true,
    },
    {
      href: "mailto:miladtahanianofficial@gmail.com",
      label: t("emailLabel"),
      value: "miladtahanianofficial@gmail.com",
      icon: Mail,
      external: false,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${site}/#website`,
        url: site,
        name: "Divergent",
        description: t("subtitle"),
        inLanguage: ["fa-IR", "en-US"],
      },
      {
        "@type": "EducationalOrganization",
        "@id": `${aboutUrl}#organization`,
        name: "Divergent",
        url: site,
        logo: {
          "@type": "ImageObject",
          url: `${site}/icons/icon-512.png`,
          width: 512,
          height: 512,
        },
        description: t("metaDescription"),
        founder: [
          { "@id": `${aboutUrl}#milad-tahanian` },
          { "@id": `${aboutUrl}#mohammad-mahdi-alishahi` },
        ],
        sameAs: ["https://github.com/miladtahanian"],
      },
      {
        "@type": "Person",
        "@id": `${aboutUrl}#milad-tahanian`,
        name: t("miladName"),
        alternateName: "Milad Tahanian",
        url: "https://github.com/miladtahanian",
        image: {
          "@type": "ImageObject",
          url: `${site}/ProfileMilad.jpg`,
          width: 1000,
          height: 1000,
          caption: t("miladAlt"),
        },
        jobTitle: t("miladRole"),
        description: t("miladBio"),
        worksFor: { "@id": `${aboutUrl}#organization` },
        knowsAbout: [
          "IELTS",
          "English Language Teaching",
          "Software Engineering",
          "Full-Stack Development",
          "React Native",
          "Next.js",
          "TypeScript",
          "FastAPI",
        ],
        sameAs: [
          "https://github.com/miladtahanian",
          "https://miladtahanianportfolio.vercel.app/",
          "https://t.me/miladtahanian",
          "https://instagram.com/milad.tahanian",
        ],
      },
      {
        "@type": "Person",
        "@id": `${aboutUrl}#mohammad-mahdi-alishahi`,
        name: t("mohammadName"),
        alternateName: "Mohammad Mahdi Alishahi",
        url: `${aboutUrl}#team`,
        image: {
          "@type": "ImageObject",
          url: `${site}/ProfileAlish.jpg`,
          width: 1440,
          height: 1440,
          caption: t("mohammadAlt"),
        },
        jobTitle: t("mohammadRole"),
        description: t("mohammadBio"),
        worksFor: { "@id": `${aboutUrl}#organization` },
        knowsAbout: [
          "IELTS",
          "English Language Teaching",
          "Academic English",
          "General Training",
          "Vocabulary Acquisition",
          "Spaced Repetition",
          "Learning Design",
        ],
      },
      {
        "@type": "AboutPage",
        "@id": `${aboutUrl}#webpage`,
        url: aboutUrl,
        name: t("metaTitle"),
        description: t("metaDescription"),
        isPartOf: { "@id": `${site}/#website` },
        about: [
          { "@id": `${aboutUrl}#milad-tahanian` },
          { "@id": `${aboutUrl}#mohammad-mahdi-alishahi` },
        ],
        publisher: { "@id": `${aboutUrl}#organization` },
        inLanguage: locale === "fa" ? "fa-IR" : "en-US",
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${site}/ProfileMilad.jpg`,
        },
      },
    ],
  };
  const jsonLdString = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString }}
      />
      <div className="min-h-dvh bg-background">
        <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-5">
            <Link href="/" aria-label={common("appName")}>
              <BrandWordmark />
            </Link>
            <div className="ms-auto flex items-center gap-1">
              <LocaleSwitch compact />
              <ThemeToggle />
              <Button asChild variant="secondary" size="sm" className="ms-1">
                <Link href="/">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("backToApp")}
                </Link>
              </Button>
            </div>
          </div>
        </header>

        <main>
          <section className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 mesh-bg" aria-hidden />
            <div className="relative mx-auto w-full max-w-5xl px-5 pb-14 pt-16 sm:pt-20">
              <p className="editorial-kicker">{common("appName")}</p>
              <h1 className="hero-title mt-4 max-w-3xl">{t("title")}</h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-8 text-muted sm:text-base">
                {t("subtitle")}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild>
                  <a href="https://github.com/miladtahanian" target="_blank" rel="noreferrer noopener">
                    <Github className="size-4" />
                    {t("viewGithub")}
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </Button>
                <Button asChild variant="secondary">
                  <Link href="/dictionary">{nav("dictionary")}</Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link href="/register">{common("start")}</Link>
                </Button>
              </div>

              <dl className="mt-10 grid max-w-3xl gap-3 sm:grid-cols-3">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-border bg-surface/75 p-4 shadow-soft backdrop-blur-sm"
                  >
                    <dt className="text-xs leading-5 text-muted">{stat.label}</dt>
                    <dd className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className="border-y border-border/70 bg-surface/45">
            <div className="mx-auto grid w-full max-w-5xl gap-10 px-5 py-14 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">{t("storyTitle")}</h2>
                <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                  <GraduationCap className="size-4 text-primary" />
                  {t("statTeachingLabel")}
                </div>
              </div>
              <div className="space-y-4 text-[15px] leading-8 text-muted">
                <p>{t("storyOne")}</p>
                <p>{t("storyTwo")}</p>
                <p>{t("storyThree")}</p>
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-5xl px-5 pt-14">
            <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-surface p-6 shadow-soft sm:p-8">
              <div className="pointer-events-none absolute inset-0 mesh-bg opacity-50" aria-hidden />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Heart className="size-5" />
                </div>
                <div>
                  <p className="editorial-kicker">{t("friendshipBadge")}</p>
                  <h2 className="mt-1.5 text-2xl font-semibold tracking-tight">
                    {t("friendshipTitle")}
                  </h2>
                  <p className="mt-3 text-sm leading-8 text-muted">{t("friendshipDesc")}</p>
                </div>
              </div>
            </div>
          </section>

          <section id="team" className="mx-auto w-full max-w-5xl px-5 py-16">
            <div>
              <p className="editorial-kicker">{t("missionTitle")}</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">{t("teamTitle")}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">{t("teamDesc")}</p>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-2">
              <article
                aria-labelledby="milad-name"
                className="surface-card relative overflow-hidden p-6 sm:p-7"
              >
                <div
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary to-primary-light"
                  aria-hidden
                />
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl border border-border bg-accent shadow-soft sm:size-32">
                    <Image
                      src="/ProfileMilad.jpg"
                      alt={t("miladAlt")}
                      width={1000}
                      height={1000}
                      sizes="(max-width: 640px) 112px, 128px"
                      className="size-full object-cover object-center"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                      {t("miladKicker")}
                    </p>
                    <h3 id="milad-name" className="mt-1.5 text-lg font-semibold tracking-tight">
                      {t("miladName")}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-primary">{t("miladRole")}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {miladTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-medium text-muted"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-7 text-muted">{t("miladBio")}</p>

                <div className="mt-5 space-y-2.5 border-t border-border pt-4 text-[11px] text-muted">
                  <p className="flex items-start gap-2">
                    <GraduationCap className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    <span>{t("miladEducation")}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <a
                      href="https://github.com/miladtahanian"
                      target="_blank"
                      rel="noreferrer noopener"
                      className="force-ltr inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
                    >
                      <Github className="size-3.5" />
                      {t("miladGithub")}
                    </a>
                    <a
                      href="https://miladtahanianportfolio.vercel.app/"
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
                    >
                      <Globe className="size-3.5" />
                      {t("portfolioLabel")}
                    </a>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Code2 className="size-3.5 text-primary" />
                    {t("designNote")}
                  </div>
                </div>
              </article>

              <article
                aria-labelledby="mohammad-name"
                className="surface-card relative overflow-hidden p-6 sm:p-7"
              >
                <div
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-success/80 to-primary-light/60"
                  aria-hidden
                />
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl border border-border bg-accent shadow-soft sm:size-32">
                    <Image
                      src="/ProfileAlish.jpg"
                      alt={t("mohammadAlt")}
                      width={1440}
                      height={1440}
                      sizes="(max-width: 640px) 112px, 128px"
                      className="size-full object-cover object-center"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-success">
                      {t("mohammadKicker")}
                    </p>
                    <h3 id="mohammad-name" className="mt-1.5 text-lg font-semibold tracking-tight">
                      {t("mohammadName")}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-success">{t("mohammadRole")}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {mohammadTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-medium text-muted"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-7 text-muted">{t("mohammadBio")}</p>

                <div className="mt-5 space-y-2.5 border-t border-border pt-4 text-[11px] text-muted">
                  <p className="flex items-start gap-2">
                    <GraduationCap className="mt-0.5 size-3.5 shrink-0 text-success" />
                    <span>{t("mohammadFocus")}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Sparkles className="size-3.5 text-success" />
                    {t("mohammadGithub")}
                  </p>
                </div>
              </article>
            </div>
          </section>

          <section className="border-y border-border/70 bg-surface/45">
            <div className="mx-auto w-full max-w-5xl px-5 py-16">
              <h2 className="text-2xl font-semibold tracking-tight">{t("valuesTitle")}</h2>
              <div className="mt-7 grid gap-5 sm:grid-cols-3">
                {values.map((value) => {
                  const Icon = value.icon;
                  return (
                    <div
                      key={value.title}
                      className="rounded-2xl border border-border bg-surface p-5 shadow-soft"
                    >
                      <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-4.5" />
                      </div>
                      <h3 className="mt-4 text-sm font-semibold">{value.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-muted">{value.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="mx-auto grid w-full max-w-5xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1fr]">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                <h2 className="text-lg font-semibold tracking-tight">{t("builtWithTitle")}</h2>
              </div>
              <p className="mt-2 text-sm leading-7 text-muted">{t("builtWithDesc")}</p>
              <ul className="mt-5 space-y-2.5">
                {stack.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm leading-6 text-muted"
                  >
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
              <div className="pointer-events-none absolute inset-0 mesh-bg opacity-60" aria-hidden />
              <div className="relative">
                <h2 className="text-lg font-semibold tracking-tight">{t("contactTitle")}</h2>
                <p className="mt-2 text-sm leading-7 text-muted">{t("contactDesc")}</p>
                <ul className="mt-5 space-y-2">
                  {contactLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          target={link.external ? "_blank" : undefined}
                          rel={link.external ? "noreferrer noopener" : undefined}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/70 p-3.5 transition-colors hover:border-primary/40"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon className="size-4 shrink-0 text-primary" />
                            <span className="min-w-0">
                              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                                {link.label}
                              </span>
                              <span className="force-ltr block truncate text-xs font-medium text-foreground sm:text-sm">
                                {link.value}
                              </span>
                            </span>
                          </span>
                          <ArrowUpRight className="size-4 shrink-0 text-muted" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-5 border-t border-border pt-4 text-[11px] leading-6 text-muted">
                  {t("projectNote")}
                </p>
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-5xl px-5 pb-20">
            <figure className="rounded-3xl border border-border bg-surface p-8 text-center shadow-soft sm:p-12">
              <blockquote className="mx-auto max-w-2xl text-balance text-xl font-medium leading-relaxed tracking-tight sm:text-2xl">
                {t("quote")}
              </blockquote>
              <figcaption className="mt-4 text-xs text-muted">— {t("quoteAuthor")}</figcaption>
            </figure>
          </section>
        </main>

        <footer className="border-t border-border/70">
          <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-muted sm:flex-row">
            <BrandWordmark compact />
            <p>{t("footerNote")}</p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("backToApp")}
            </Link>
          </div>
        </footer>
      </div>
    </>
  );
}
