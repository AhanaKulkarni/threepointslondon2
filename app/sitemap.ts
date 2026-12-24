import type { MetadataRoute } from "next";
import { getSiteData } from "@/lib/store";
import { getHybridArticles } from "@/lib/wordpress";
import { getArticleUrl } from "@/lib/utils";

const BASE_URL = "https://www.threepointslondon.com";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteData = getSiteData();
  const articles = await getHybridArticles();
  const now = new Date();

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "hourly", priority: 1.0 },
    { path: "/arsenal", changeFrequency: "hourly", priority: 0.9 },
    { path: "/arsenal/news", changeFrequency: "hourly", priority: 0.8 },
    { path: "/arsenal/transfers", changeFrequency: "hourly", priority: 0.8 },
    { path: "/arsenal/matchday", changeFrequency: "hourly", priority: 0.8 },
    { path: "/arsenal/features", changeFrequency: "daily", priority: 0.8 },
    { path: "/chelsea", changeFrequency: "hourly", priority: 0.9 },
    { path: "/chelsea/news", changeFrequency: "hourly", priority: 0.8 },
    { path: "/chelsea/transfers", changeFrequency: "hourly", priority: 0.8 },
    { path: "/chelsea/matchday", changeFrequency: "hourly", priority: 0.8 },
    { path: "/chelsea/features", changeFrequency: "daily", priority: 0.8 },
    { path: "/tottenham", changeFrequency: "hourly", priority: 0.9 },
    { path: "/tottenham/news", changeFrequency: "hourly", priority: 0.8 },
    { path: "/tottenham/transfers", changeFrequency: "hourly", priority: 0.8 },
    { path: "/tottenham/matchday", changeFrequency: "hourly", priority: 0.8 },
    { path: "/tottenham/features", changeFrequency: "daily", priority: 0.8 },
    { path: "/features", changeFrequency: "daily", priority: 0.8 },
    { path: "/community", changeFrequency: "hourly", priority: 0.7 },
    { path: "/community/arsenal", changeFrequency: "hourly", priority: 0.7 },
    { path: "/community/chelsea", changeFrequency: "hourly", priority: 0.7 },
    { path: "/community/tottenham", changeFrequency: "hourly", priority: 0.7 },
    { path: "/about", changeFrequency: "monthly", priority: 0.5 },
    { path: "/about/team", changeFrequency: "monthly", priority: 0.5 },
    { path: "/about/vision", changeFrequency: "monthly", priority: 0.5 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.4 },
    { path: "/contact/advertise", changeFrequency: "monthly", priority: 0.4 },
    { path: "/contact/feedback", changeFrequency: "monthly", priority: 0.4 },
    { path: "/contact/write", changeFrequency: "monthly", priority: 0.4 },
    { path: "/corrections", changeFrequency: "monthly", priority: 0.3 },
    { path: "/editorial-standards", changeFrequency: "monthly", priority: 0.3 },
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((r) => ({
    url: `${BASE_URL}${r.path === "/" ? "" : r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  const authorEntries: MetadataRoute.Sitemap = (siteData.authors || [])
    .filter((a) => Boolean(a.slug))
    .map((a) => ({
      url: `${BASE_URL}/author/${a.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    }));

  const articleEntries: MetadataRoute.Sitemap = articles
    .filter((a) => {
      if (!a.slug) return false;
      const status = (a as unknown as { status?: string }).status;
      return !status || status === "publish" || status === "published";
    })
    .map((a) => ({
      url: `${BASE_URL}${getArticleUrl(a)}`,
      lastModified: a.updatedAt ? new Date(a.updatedAt) : new Date(a.publishedAt),
      changeFrequency: "weekly",
      priority: 0.85,
    }));

  const seenUrls = new Set<string>();
  const dedupe = (entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap =>
    entries.filter((entry) => {
      if (seenUrls.has(entry.url)) return false;
      seenUrls.add(entry.url);
      return true;
    });

  return dedupe([...staticEntries, ...authorEntries, ...articleEntries]);
}
