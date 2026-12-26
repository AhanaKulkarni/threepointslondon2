import { NextResponse } from "next/server";
import { getSessionUser, isAdminUser } from "@/lib/auth";

export interface WpMediaItem {
  id: number;
  url: string;
  title: string;
  alt: string;
  credit: string;
}

function stripTags(html?: string): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

export async function GET() {
  const user = await getSessionUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const base = (
    process.env.WORDPRESS_API_URL || "https://cms.threepointslondon.com"
  ).replace(/\/$/, "");

  const endpoints = [
    `${base}/wp-json/wp/v2/media?per_page=24&media_type=image`,
    `${base}/index.php?rest_route=/wp/v2/media&per_page=24&media_type=image`,
  ];

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        next: { revalidate: 120 },
      });
      clearTimeout(timeout);
      if (!res.ok) continue;
      const items = (await res.json()) as Array<{
        id: number;
        source_url?: string;
        alt_text?: string;
        title?: { rendered?: string };
        description?: { rendered?: string };
        caption?: { rendered?: string };
      }>;
      if (!Array.isArray(items)) continue;

      const media: WpMediaItem[] = items
        .filter((item) => Boolean(item.source_url))
        .map((item) => {
          const alt = stripTags(item.alt_text);
          const desc = stripTags(item.description?.rendered);
          const cap = stripTags(item.caption?.rendered);
          return {
            id: item.id,
            url: item.source_url!,
            title: stripTags(item.title?.rendered) || `Media #${item.id}`,
            alt,
            credit: alt || desc || cap || "",
          };
        });

      return NextResponse.json({ success: true, media });
    } catch {
      // try fallback
    }
  }

  return NextResponse.json({ success: true, media: [] });
}
