import type { MetadataRoute } from "next";
import { ROUTES, SITE_ROUTES } from "@/lib/routes";
import { getSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const lastModified = new Date();
  const entry = (
    path: string,
    priority: number,
    changeFrequency: "weekly" | "monthly",
  ) => ({
    url: path === SITE_ROUTES.home ? `${baseUrl}/` : `${baseUrl}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });

  return [
    entry(SITE_ROUTES.home, 1.0, "weekly"),
    entry(SITE_ROUTES.about, 0.9, "monthly"),
    entry(SITE_ROUTES.projects, 0.9, "monthly"),
    entry(SITE_ROUTES.contact, 0.8, "monthly"),
    entry(ROUTES.gate, 0.5, "monthly"),
  ];
}
