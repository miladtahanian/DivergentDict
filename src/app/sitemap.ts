import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl();
  const lastModified = new Date();

  return [
    {
      url: site,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${site}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${site}/dictionary`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];
}
