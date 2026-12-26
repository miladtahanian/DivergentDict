import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/about", "/dictionary", "/setup"],
        disallow: [
          "/api/",
          "/auth/",
          "/dashboard",
          "/vocabulary",
          "/collections",
          "/flashcards",
          "/review",
          "/quizzes",
          "/word-of-the-day",
          "/reading",
          "/writing",
          "/progress",
          "/history",
          "/settings",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
