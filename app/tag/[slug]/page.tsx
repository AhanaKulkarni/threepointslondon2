import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getArticles } from "@/lib/store";
import {
  fetchWordPressPostsByTagSlug,
  fetchWordPressTagBySlug,
  mergeArticleTags,
} from "@/lib/wordpress";
import { Article } from "@/lib/types";
import { formatDate, getArticleUrl } from "@/lib/utils";
import { ArrowLeft, Tag } from "lucide-react";

interface TagPageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 0;

function formatTagSlugFallback(slug: string): string {
  return decodeURIComponent(slug)
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function getClubDashColor(club: string): string {
  if (club === "arsenal") return "bg-[#E8192C]";
  if (club === "chelsea") return "bg-[#1C6BB0]";
  if (club === "tottenham") return "bg-[#24376B]";
  return "bg-navy";
}

function getClubLabel(club: string): string {
  if (club === "arsenal") return "ARSENAL";
  if (club === "chelsea") return "CHELSEA";
  if (club === "tottenham") return "TOTTENHAM";
  return "LONDON";
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { slug } = await params;
  const wpTag = await fetchWordPressTagBySlug(slug);
  const tagName = wpTag?.name || formatTagSlugFallback(slug);
  const description =
    wpTag?.description ||
    `Latest reporting, tactical analysis, and coverage tagged ${tagName} from Three Points London.`;

  return {
    title: `#${tagName} | Three Points London`,
    description,
    alternates: {
      canonical: `/tag/${slug}`,
    },
    openGraph: {
      title: `#${tagName} | Three Points London`,
      description,
      url: `/tag/${slug}`,
    },
  };
}

export default async function TagPage({ params }: TagPageProps) {
  const { slug } = await params;

  const [{ tag: wpTag, articles: wpArticles }, localArticles] = await Promise.all([
    fetchWordPressPostsByTagSlug(slug),
    Promise.resolve(getArticles()),
  ]);

  const matchingLocal = localArticles.filter((article) =>
    article.tags?.some((t) => t.slug.toLowerCase() === slug.toLowerCase())
  );

  // Merge and deduplicate by slug, preserving local article content when an article exists in both
  const localBySlug = new Map(localArticles.map((a) => [a.slug, a]));
  const seenSlugs = new Set<string>();
  const articles: Article[] = [];

  for (const wpArticle of wpArticles) {
    if (seenSlugs.has(wpArticle.slug)) continue;
    seenSlugs.add(wpArticle.slug);
    const localMatch = localBySlug.get(wpArticle.slug);
    if (localMatch) {
      articles.push({
        ...localMatch,
        tags: mergeArticleTags(localMatch.tags, wpArticle.tags),
      });
    } else {
      articles.push(wpArticle);
    }
  }

  for (const localArticle of matchingLocal) {
    if (!seenSlugs.has(localArticle.slug)) {
      seenSlugs.add(localArticle.slug);
      articles.push(localArticle);
    }
  }

  const tagName = wpTag?.name || formatTagSlugFallback(slug);
  const tagDescription = wpTag?.description;

  return (
    <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Tag Masthead */}
      <div className="bg-[#1D2B45] text-white rounded-xs p-6 sm:p-8">
        <div className="flex flex-col gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-300 hover:text-white transition-colors w-fit"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Three Points London
          </Link>

          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-gray-300 mt-1">
            <Tag className="w-3.5 h-3.5" />
            <span>Topic Archive</span>
          </div>

          <h1 className="font-display font-black text-3xl sm:text-4xl text-white tracking-tight">
            #{tagName}
          </h1>

          {tagDescription && (
            <p className="font-body text-sm text-gray-300 leading-relaxed max-w-2xl">
              {tagDescription}
            </p>
          )}

          <p className="text-xs font-semibold text-gray-300 pt-1">
            {articles.length} {articles.length === 1 ? "article" : "articles"}
          </p>
        </div>
      </div>

      {/* Article List */}
      {articles.length === 0 ? (
        <div className="bg-surface border border-hairline rounded-xs p-10 text-center space-y-3">
          <p className="font-display font-bold text-lg text-navy">
            No published articles found for #{tagName}
          </p>
          <p className="font-body text-sm text-muted max-w-md mx-auto">
            Stories tagged with {tagName} will appear here as soon as they are published in the CMS.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-block px-4 py-2 bg-navy text-white text-xs font-bold uppercase tracking-wider rounded-xs hover:opacity-90 transition-opacity"
            >
              Return Home
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => (
            <Link
              key={article.id}
              href={getArticleUrl(article)}
              className="group bg-white border border-hairline rounded-xs overflow-hidden flex flex-col hover:border-navy transition-colors"
            >
              {article.imageUrl && (
                <div className="aspect-[16/10] w-full overflow-hidden bg-surface">
                  <img
                    src={article.imageUrl}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
              )}

              <div className="p-5 flex flex-col flex-1 justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-muted">
                    <span className={`inline-block w-3 h-0.5 ${getClubDashColor(article.club)}`} />
                    <span>{getClubLabel(article.club)}</span>
                    <span>·</span>
                    <span>{article.desk}</span>
                  </div>

                  <h2 className="font-display font-extrabold text-lg text-navy leading-snug group-hover:text-ember transition-colors">
                    {article.title}
                  </h2>

                  {article.excerpt && (
                    <p className="font-body text-sm text-muted line-clamp-3 leading-relaxed">
                      {article.excerpt}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs font-bold text-muted">
                  <span>{article.authorName}</span>
                  <span>
                    {formatDate(article.publishedAt)} · {article.readTime}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
