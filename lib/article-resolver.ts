import { cache } from "react";
import type { Metadata } from "next";
import { getArticleBySlug } from "@/lib/store";
import { getArticleEngagementAsync } from "@/lib/engagement";
import {
  enrichArticleWithWordPressTags,
  fetchWordPressPostBySlug,
} from "@/lib/wordpress";
import { Article } from "@/lib/types";
import { getArticleUrl } from "@/lib/utils";

export const resolveArticleWithTags = cache(async (slug: string) => {
  const localArticle = getArticleBySlug(slug);
  const base = localArticle
    ? await enrichArticleWithWordPressTags(localArticle)
    : await fetchWordPressPostBySlug(slug);
  if (!base) return null;
  const eng = await getArticleEngagementAsync(slug);
  return {
    ...base,
    trackedViews: eng.views,
    likes: eng.likes,
  };
});

export function buildArticleMetadata(article: Article | null): Metadata {
  if (!article) {
    return { title: "Article Not Found | Three Points London" };
  }
  const canonicalPath = getArticleUrl(article);
  return {
    title: `${article.title} | Three Points London`,
    description: article.excerpt,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      url: canonicalPath,
      type: "article",
      images: article.imageUrl ? [article.imageUrl] : [],
      publishedTime: article.publishedAt,
      authors: [article.authorName],
    },
  };
}

export function getReadNextArticles(article: Article, allArticles: Article[]): Article[] {
  const stopWords = new Set([
    "the", "and", "for", "with", "that", "this", "from", "into", "after", "before",
    "have", "will", "what", "when", "where", "how", "why", "who", "are", "was", "not",
    "but", "his", "her", "their", "our", "out", "over", "one", "two", "three", "more",
  ]);
  const extractKeywords = (text: string): Set<string> => {
    const words = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !stopWords.has(w));
    return new Set(words);
  };
  const extractEntities = (text: string): Set<string> => {
    const plain = text.replace(/<[^>]*>/g, " ");
    const matches = plain.match(/\b[A-Z][a-zA-Z'-]{2,}(?:\s+[A-Z][a-zA-Z'-]{2,})?\b/g) || [];
    const ignored = new Set([
      "The", "And", "For", "With", "That", "This", "From", "Into", "After", "Before",
      "What", "When", "Where", "How", "Why", "Who", "Are", "Was", "Not", "But",
      "Three Points", "Three Points London", "Points London", "London", "Monday",
      "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
      "January", "February", "March", "April", "May", "June", "July", "August",
      "September", "October", "November", "December",
    ]);
    const entities = new Set<string>();
    for (const m of matches) {
      if (!ignored.has(m)) entities.add(m.toLowerCase());
    }
    return entities;
  };

  const currentTagSlugs = new Set((article.tags || []).map((t) => t.slug.toLowerCase()));
  const currentTagWords = extractKeywords((article.tags || []).map((t) => t.name).join(" "));
  const currentKeywords = extractKeywords(`${article.title} ${article.excerpt}`);
  const currentEntities = extractEntities(`${article.title} ${article.excerpt} ${article.body.slice(0, 1800)}`);

  const seenRelated = new Set<string>([article.slug]);
  return allArticles
    .filter((a) => {
      if (!a.slug || a.id === article.id || seenRelated.has(a.slug)) return false;
      seenRelated.add(a.slug);
      return true;
    })
    .map((candidate) => {
      let score = 0;

      const candTags = candidate.tags || [];
      for (const t of candTags) {
        if (currentTagSlugs.has(t.slug.toLowerCase())) score += 14;
      }
      const candTagWords = extractKeywords(candTags.map((t) => t.name).join(" "));
      for (const tw of candTagWords) {
        if (currentTagWords.has(tw) || currentKeywords.has(tw)) score += 6;
      }

      if (candidate.club === article.club) {
        score += 12;
      } else if (candidate.club === "all" || article.club === "all") {
        score += 4;
      }
      if (candidate.desk === article.desk) score += 8;
      if (
        article.subDesk &&
        candidate.subDesk &&
        article.subDesk.toLowerCase() === candidate.subDesk.toLowerCase()
      ) {
        score += 6;
      }

      const candEntities = extractEntities(
        `${candidate.title} ${candidate.excerpt} ${candidate.body.slice(0, 1800)}`
      );
      let entityHits = 0;
      for (const ent of candEntities) {
        if (currentEntities.has(ent)) {
          score += 6;
          entityHits++;
          if (entityHits >= 5) break;
        }
      }

      const candKeywords = extractKeywords(`${candidate.title} ${candidate.excerpt}`);
      let kwHits = 0;
      for (const kw of candKeywords) {
        if (currentKeywords.has(kw)) {
          score += 3;
          kwHits++;
          if (kwHits >= 6) break;
        }
      }

      return {
        candidate,
        score,
        ts: new Date(candidate.publishedAt).getTime() || 0,
      };
    })
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : b.ts - a.ts))
    .slice(0, 6)
    .map((x) => x.candidate);
}
