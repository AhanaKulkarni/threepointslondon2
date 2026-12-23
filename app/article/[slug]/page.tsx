import React, { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticleBySlug, getSiteData } from "@/lib/store";
import { getArticleEngagementAsync } from "@/lib/engagement";
import ArticleEngagement from "@/components/ArticleEngagement";
import ImageCreditBadge from "@/components/ImageCreditBadge";
import { Article, Author } from "@/lib/types";
import { enrichArticleWithWordPressTags, fetchWordPressPostBySlug, getHybridArticles } from "@/lib/wordpress";
import AdSlot from "@/components/AdSlot";
import {
  formatRelativeUpdate,
  formatUkDateTime,
  getClubTextClass,
} from "@/lib/utils";
import { Share2, Bookmark, TrendingUp } from "lucide-react";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 0;

function normalizeForExcerptCompare(input: string): string {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&hellip;|&#8230;/gi, "...")
    .replace(/&#8217;|&rsquo;/gi, "'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/gi, '"')
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/gi, "-")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?:\.\.\.|…)+$/, "")
    .trim()
    .toLowerCase();
}

function stripDuplicateExcerptFromBody(body: string, excerpt: string): string {
  const normExcerpt = normalizeForExcerptCompare(excerpt);
  if (!normExcerpt || !body) return body;

  const isHtml = /<\/?[a-z][\s\S]*>/i.test(body);
  if (isHtml) {
    const firstPMatch = body.match(/^\s*<p\b[^>]*>([\s\S]*?)<\/p>\s*/i);
    if (firstPMatch) {
      const normFirstP = normalizeForExcerptCompare(firstPMatch[1]);
      if (
        normFirstP === normExcerpt ||
        (normExcerpt.length >= 40 && normFirstP.startsWith(normExcerpt)) ||
        (normFirstP.length >= 40 && normExcerpt.startsWith(normFirstP))
      ) {
        return body.slice(firstPMatch[0].length).trimStart();
      }
    }
    return body;
  }

  const paragraphs = body.split("\n\n");
  if (paragraphs.length > 1) {
    const normFirstP = normalizeForExcerptCompare(paragraphs[0]);
    if (
      normFirstP === normExcerpt ||
      (normExcerpt.length >= 40 && normFirstP.startsWith(normExcerpt)) ||
      (normFirstP.length >= 40 && normExcerpt.startsWith(normFirstP))
    ) {
      return paragraphs.slice(1).join("\n\n");
    }
  }
  return body;
}

const resolveArticleWithTags = cache(async (slug: string) => {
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

export async function generateMetadata({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await resolveArticleWithTags(slug);
  if (!article) return { title: "Article Not Found | Three Points London" };

  return {
    title: `${article.title} | Three Points London`,
    description: article.excerpt,
    alternates: {
      canonical: `/article/${slug}`,
    },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      url: `/article/${slug}`,
      type: "article",
      images: article.imageUrl ? [article.imageUrl] : [],
      publishedTime: article.publishedAt,
      authors: [article.authorName],
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await resolveArticleWithTags(slug);

  if (!article) {
    notFound();
  }

  const siteData = getSiteData();
  const matchedAuthor = siteData.authors.find(
    (a) =>
      a.id === article.authorId ||
      a.slug === article.authorId ||
      a.name.toLowerCase() === article.authorName.toLowerCase()
  );
  const author: Author = matchedAuthor || {
    id: article.authorId,
    name: article.authorName,
    slug: article.authorId,
    role: "Contributor",
    desk: "Three Points London",
    bio: `Reporting and analysis by ${article.authorName} for Three Points London.`,
    initials:
      article.authorName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("") || "TP",
    piecesCount: 1,
    exclusivesCount: 0,
    writingSince: new Date(article.publishedAt).getFullYear().toString(),
  };
  const allArticles = await getHybridArticles();

  // Cross-club relevance ranking for READ NEXT (up to 6 unique published articles)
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

  const currentTagSlugs = new Set((article.tags || []).map((t) => t.slug.toLowerCase()));
  const currentKeywords = extractKeywords(`${article.title} ${article.excerpt}`);

  const seenRelated = new Set<string>([article.slug]);
  const readNextArticles = allArticles
    .filter((a) => {
      if (!a.slug || a.id === article.id || seenRelated.has(a.slug)) return false;
      seenRelated.add(a.slug);
      return true;
    })
    .map((candidate) => {
      let score = 0;
      const candTags = (candidate.tags || []).map((t) => t.slug.toLowerCase());
      for (const t of candTags) {
        if (currentTagSlugs.has(t)) score += 10;
      }
      const candKeywords = extractKeywords(`${candidate.title} ${candidate.excerpt}`);
      for (const kw of candKeywords) {
        if (currentKeywords.has(kw)) score += 3;
      }
      if (candidate.club === article.club) score += 4;
      if (candidate.desk === article.desk) score += 3;
      if (candidate.id.startsWith("wp-")) score += 1;

      return {
        candidate,
        score,
        ts: new Date(candidate.publishedAt).getTime() || 0,
      };
    })
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : b.ts - a.ts))
    .slice(0, 6)
    .map((x) => x.candidate);

  const publishedUkLabel = formatUkDateTime(article.publishedAt);
  const updatedLabel = formatRelativeUpdate(article.updatedAt, article.publishedAt);

  const renderedBody = stripDuplicateExcerptFromBody(article.body, article.excerpt);

  return (
    <article className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      {/* JSON-LD NewsArticle Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: article.title,
            description: article.excerpt,
            image: article.imageUrl ? [article.imageUrl] : [],
            datePublished: article.publishedAt,
            dateModified: article.updatedAt || article.publishedAt,
            author: {
              "@type": "Person",
              name: author.name,
              url: `https://www.threepointslondon.com/author/${author.slug}`,
            },
            publisher: {
              "@type": "Organization",
              name: "Three Points London",
              logo: {
                "@type": "ImageObject",
                url: "https://www.threepointslondon.com/logo.png",
              },
            },
            articleSection: article.club,
            isAccessibleForFree: true,
          }),
        }}
      />

      {/* Breadcrumb Trail */}
      <nav className="text-xs font-semibold text-muted flex items-center gap-2 mb-4">
        <Link href="/" className="hover:text-navy">
          Home
        </Link>
        <span>›</span>
        <Link href={`/${article.club}`} className="hover:text-navy capitalize">
          {article.club}
        </Link>
        <span>›</span>
        <span className="capitalize">{article.desk}</span>
      </nav>

      {/* Main Grid: Editorial Column (8) + Rail (4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Main Content Body */}
        <div className="lg:col-span-8">
          {/* Header Badges */}
          <div className="flex items-center gap-2 mb-3">
            {article.isExclusive && (
              <span className="bg-ember text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-xl">
                EXCLUSIVE
              </span>
            )}
            <span className={`text-xs font-extrabold uppercase tracking-wider ${getClubTextClass(article.club)}`}>
              {article.club}
            </span>
            <span className="text-muted/60">•</span>
            <span className="text-xs font-bold text-muted uppercase">
              {article.subDesk || article.desk}
            </span>
          </div>

          {/* Title */}
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl md:text-[42px] text-ink leading-[1.12] tracking-tight mb-4">
            {article.title}
          </h1>

          {/* Standfirst / Excerpt */}
          <p className="font-body text-lg sm:text-[20px] text-[#2c3442] leading-[1.6] mb-6 font-normal">
            {article.excerpt}
          </p>

          {/* Byline Strip */}
          <div className="flex flex-wrap items-center justify-between py-4 border-y border-hairline my-6 gap-4 text-xs">
            <div className="flex items-center gap-3">
              <Link
                href={`/author/${author.slug}`}
                className="w-10 h-10 rounded-full bg-navy text-white flex items-center justify-center font-display font-black text-xs hover:bg-indigo transition-colors"
              >
                {author.initials}
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/author/${author.slug}`}
                    className="font-headline font-bold text-[17px] text-navy hover:text-indigo"
                  >
                    {author.name}
                  </Link>
                  <span className="text-muted text-[14px]">• {author.role}</span>
                </div>
                <div className="text-muted text-[13.5px] flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                  <Link href={`/${article.club}`} className="hover:text-indigo underline cursor-pointer" title="Browse club archive">
                    Published {publishedUkLabel}
                  </Link>
                  {updatedLabel && (
                    <>
                      <span>•</span>
                      <span className="font-medium text-navy/80">{updatedLabel}</span>
                    </>
                  )}
                  <span>•</span>
                  <span>{article.readTime}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-muted">
              <ArticleEngagement
                slug={article.slug}
                initialViews={article.trackedViews ?? 0}
                initialLikes={article.likes ?? 0}
              />
              <button
                className="p-2 border border-hairline rounded hover:bg-surface hover:text-navy transition-colors flex items-center gap-1"
                title="Share this piece"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="font-semibold text-[11px]">Share</span>
              </button>
              <button
                className="p-2 border border-hairline rounded hover:bg-surface hover:text-navy transition-colors flex items-center gap-1"
                title="Save"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span className="font-semibold text-[11px]">Save</span>
              </button>
            </div>
          </div>

          {/* Lead Image */}
          {article.imageUrl && (
            <figure className="mb-8">
              <img
                src={article.imageUrl}
                alt={article.imageCredit || article.title}
                className="w-full h-auto max-h-[520px] object-cover rounded-2xl shadow-md"
              />
              {(article.imageCaption || article.imageCredit) && (
                <figcaption className="text-xs text-muted mt-2.5 leading-relaxed space-y-1">
                  {article.imageCaption && (
                    <span className="block italic">{article.imageCaption}</span>
                  )}
                  {article.imageCredit && (
                    <span className="block font-semibold text-navy/80 not-italic">
                      Credit: {article.imageCredit}
                    </span>
                  )}
                </figcaption>
              )}
            </figure>
          )}

          {/* Key Facts Box (curated local Arsenal pieces only) */}
          {!article.id.startsWith("wp-") && article.club === "arsenal" && (
            <div className="bg-surface border-l-4 border-l-[#E8192C] border-hairline border p-4 my-6 rounded-r-xl">
              <div className="text-[10px] font-black uppercase tracking-wider text-muted mb-2">
                KEY FACTS · WILLIAM SALIBA
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="block text-muted text-[10px]">Position</span>
                  <span className="font-bold text-navy">Centre-back</span>
                </div>
                <div>
                  <span className="block text-muted text-[10px]">Age</span>
                  <span className="font-bold text-navy">25</span>
                </div>
                <div>
                  <span className="block text-muted text-[10px]">Contract</span>
                  <span className="font-bold text-navy">Until June 2030</span>
                </div>
                <div>
                  <span className="block text-muted text-[10px]">Reported Fee</span>
                  <span className="font-bold text-navy">£27m (2019)</span>
                </div>
              </div>
            </div>
          )}

          {/* In-Article Ad Unit 1 */}
          <AdSlot id="infeed_728x90" label="AD — 728×90 IN-ARTICLE · UNIT 1 OF 3 · HEIGHT RESERVED" />

          {/* Article Body Content */}
          {/<\/?[a-z][\s\S]*>/i.test(renderedBody) ? (
            <div
              className="editorial-prose text-ink font-body text-[17px] sm:text-[18.5px] leading-[1.8] [&>p]:mb-5 [&>h2]:font-display [&>h2]:font-extrabold [&>h2]:text-2xl [&>h2]:text-navy [&>h2]:leading-snug [&>h2]:mt-9 [&>h2]:mb-3.5 [&>h3]:font-display [&>h3]:font-bold [&>h3]:text-xl [&>h3]:text-navy [&>h3]:mt-7 [&>h3]:mb-2.5 [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-5 [&>ul>li]:mb-1.5 [&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:mb-5 [&>ol>li]:mb-1.5 [&>blockquote]:border-l-4 [&>blockquote]:border-navy [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:my-6 [&_strong]:font-bold [&_strong]:text-navy [&_a]:text-indigo [&_a]:underline [&_figure]:my-6 [&_figcaption]:text-xs [&_figcaption]:text-muted [&_figcaption]:mt-2"
              dangerouslySetInnerHTML={{
                __html: renderedBody
                  .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
                  .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, ""),
              }}
            />
          ) : (
            <div className="editorial-prose text-ink font-body text-[17px] sm:text-[18.5px] leading-[1.8] [&>p]:mb-5">
              {renderedBody.split("\n\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          )}

          {/* Interactive Data Chart Callout (As shown on page 5 & 11) */}
          {article.slug.includes("rest-defence") && (
            <div className="my-8 p-6 bg-surface border border-hairline rounded-xl">
              <div className="flex items-center justify-between border-b border-hairline pb-3 mb-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#E8192C]">
                    CHART · TACTICAL MODEL
                  </span>
                  <h4 className="font-headline font-bold text-base text-navy">
                    Expected goals against per game, first eleven matches
                  </h4>
                  <p className="text-xs text-muted">
                    Premier League, 2022/23 to 2026/27. Lower is better.
                  </p>
                </div>
              </div>

              {/* Bar visualization */}
              <div className="space-y-3 pt-2 text-xs font-semibold">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>2022/23</span>
                    <span className="font-bold">1.18</span>
                  </div>
                  <div className="w-full bg-gray-200 h-3 rounded-xl overflow-hidden">
                    <div className="bg-navy h-full" style={{ width: "65%" }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>2023/24</span>
                    <span className="font-bold">1.04</span>
                  </div>
                  <div className="w-full bg-gray-200 h-3 rounded-xl overflow-hidden">
                    <div className="bg-navy h-full" style={{ width: "58%" }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>2024/25</span>
                    <span className="font-bold">0.96</span>
                  </div>
                  <div className="w-full bg-gray-200 h-3 rounded-xl overflow-hidden">
                    <div className="bg-navy h-full" style={{ width: "52%" }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>2025/26</span>
                    <span className="font-bold">0.91 (Lowest)</span>
                  </div>
                  <div className="w-full bg-gray-200 h-3 rounded-xl overflow-hidden">
                    <div className="bg-green-600 h-full" style={{ width: "48%" }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-ember font-bold">
                    <span>2026/27 (Current Season)</span>
                    <span>1.42 (+56%)</span>
                  </div>
                  <div className="w-full bg-gray-200 h-3 rounded-xl overflow-hidden">
                    <div className="bg-ember h-full" style={{ width: "82%" }}></div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-hairline text-[11px] text-muted italic">
                Source: Opta via FBref, correct to October 2026. Compiled by Three Points London.
              </div>
            </div>
          )}

          {/* Data Table */}
          {article.slug.includes("rest-defence") && (
            <div className="my-8 overflow-x-auto">
              <table className="w-full text-left text-xs border border-hairline">
                <thead className="bg-[#1D2B45] text-white uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-2.5 px-4 font-extrabold">PHASE OF PLAY</th>
                    <th className="py-2.5 px-4 font-extrabold">2025/26</th>
                    <th className="py-2.5 px-4 font-extrabold">2026/27</th>
                    <th className="py-2.5 px-4 font-extrabold">CHANGE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  <tr className="bg-red-50/40">
                    <td className="py-2.5 px-4 font-bold text-navy">Counter-attack</td>
                    <td className="py-2.5 px-4">0.21</td>
                    <td className="py-2.5 px-4 font-bold">0.68</td>
                    <td className="py-2.5 px-4 font-bold text-[#E8192C]">+0.47</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-semibold">Open play, settled</td>
                    <td className="py-2.5 px-4">0.44</td>
                    <td className="py-2.5 px-4">0.41</td>
                    <td className="py-2.5 px-4 text-green-600">-0.03</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-semibold">Set pieces</td>
                    <td className="py-2.5 px-4">0.19</td>
                    <td className="py-2.5 px-4">0.24</td>
                    <td className="py-2.5 px-4">+0.05</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-semibold">High turnover against</td>
                    <td className="py-2.5 px-4">0.07</td>
                    <td className="py-2.5 px-4">0.09</td>
                    <td className="py-2.5 px-4">+0.02</td>
                  </tr>
                  <tr className="bg-surface font-black">
                    <td className="py-2.5 px-4 text-navy">TOTAL xGA</td>
                    <td className="py-2.5 px-4">0.91</td>
                    <td className="py-2.5 px-4">1.42</td>
                    <td className="py-2.5 px-4 text-[#E8192C]">+0.51</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Pull Quote Box (Intended only for the Arsenal rest-defence feature) */}
          {article.slug.includes("rest-defence") && (
            <div className="my-8 p-6 bg-surface border-l-4 border-l-navy border border-hairline rounded-r-xl">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted mb-2 block">
                THE KEY POINT
              </span>
              <blockquote className="font-display font-extrabold text-lg sm:text-xl text-navy leading-snug mb-3">
                "The press has not stopped working. What has changed is who is left behind it when it fails — and that is a choice Arteta has made deliberately."
              </blockquote>
              <cite className="text-xs font-bold text-muted not-italic block">
                — Vayam Lahoti, Founder & Editor
              </cite>
            </div>
          )}

          {/* Article Tags */}
          {article.tags && article.tags.length > 0 && (
            <div className="my-8 pt-6 border-t border-hairline">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted block mb-3">
                Topics
              </span>
              <div className="flex flex-wrap gap-2">
                {article.tags.map((tag) => (
                  <Link
                    key={tag.id}
                    href={`/tag/${tag.slug}`}
                    className="px-3 py-1.5 bg-surface border border-hairline rounded-xs text-xs font-bold text-navy hover:border-navy hover:text-navy transition-colors"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* End of article Ad Unit */}
          <AdSlot id="infeed_728x90" label="AD — 728×90 END OF ARTICLE · HIGHEST-COMPLETION POSITION" />

          {/* "READ NEXT" (Up to 6 relevant recommendations across London desks) */}
          {readNextArticles.length > 0 && (
            <section className="my-10 border-t border-hairline pt-6">
              <div className="flex items-center gap-4 mb-5">
                <h3 className="font-display font-black text-sm sm:text-base uppercase tracking-wider text-navy shrink-0">
                  READ NEXT
                </h3>
                <div className="h-[1px] bg-hairline flex-1"></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {readNextArticles.map((item) => {
                  const borderColor =
                    item.club === "arsenal"
                      ? "border-t-[#E8192C]"
                      : item.club === "chelsea"
                        ? "border-t-[#1C6BB0]"
                        : "border-t-[#24376B]";
                  const labelColor =
                    item.club === "arsenal"
                      ? "text-[#E8192C]"
                      : item.club === "chelsea"
                        ? "text-[#1C6BB0]"
                        : "text-[#24376B]";
                  const clubDisplay =
                    item.club === "arsenal"
                      ? "Arsenal"
                      : item.club === "chelsea"
                        ? "Chelsea"
                        : "Tottenham";

                  return (
                    <div
                      key={item.id || item.slug}
                      className={`bg-white border border-hairline p-3.5 sm:p-4 rounded-xl border-t-4 ${borderColor} shadow-xs hover:shadow-md transition-all flex flex-col justify-between group`}
                    >
                      <div>
                        <Link
                          href={`/article/${item.slug}`}
                          className="block aspect-[16/10] w-full rounded-lg overflow-hidden mb-3 relative bg-slate-100 shadow-md cursor-pointer"
                        >
                          {item.imageUrl ? (
                            <>
                              <img
                                src={item.imageUrl}
                                alt={item.imageCredit || item.title}
                                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                              />
                              <ImageCreditBadge credit={item.imageCredit} />
                            </>
                          ) : (
                            <div className="w-full h-full bg-slate-800 flex items-center justify-center text-white text-xs font-bold">
                              {clubDisplay}
                            </div>
                          )}
                        </Link>
                        <span className={`text-[10px] font-black uppercase ${labelColor} tracking-wider block mb-1`}>
                          {clubDisplay} · {(item.subDesk || item.desk)?.toUpperCase()}
                        </span>
                        <Link
                          href={`/article/${item.slug}`}
                          className="font-headline font-bold text-sm sm:text-base text-navy hover:text-indigo transition-colors line-clamp-2 block leading-snug mb-2"
                        >
                          {item.title}
                        </Link>
                      </div>
                      <div className="text-[12.5px] text-muted font-medium pt-2 border-t border-hairline/60 flex items-center justify-between">
                        <span>{item.authorName}</span>
                        <span>{item.readTime}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right Sticky Rail */}
        <aside className="lg:col-span-4 space-y-6 sticky top-20">
          {/* Trending in London */}
          <div className="bg-white border border-hairline p-5 rounded-2xl shadow-xs">
            <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-hairline">
              <div className="w-6 h-6 rounded-md bg-[#CE3426]/10 flex items-center justify-center text-[#CE3426]">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-display font-black text-sm uppercase text-navy tracking-wider">
                  Trending
                </h4>
                <span className="text-[10px] text-muted font-mono uppercase tracking-wider block">
                  Last 6 Hours · All Three Desks
                </span>
              </div>
            </div>
            <div className="space-y-3.5">
              {allArticles.slice(0, 4).map((art, idx) => (
                <div key={art.id} className="flex items-start gap-3 text-xs group">
                  <span className="w-6 h-6 rounded-md bg-[#142036] text-white font-display font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] font-black uppercase text-muted tracking-wider mb-0.5">
                      {art.club.toUpperCase()} · {art.desk?.toUpperCase()}
                    </div>
                    <Link
                      href={`/article/${art.slug}`}
                      className="font-headline font-bold text-sm text-ink group-hover:text-indigo transition-colors leading-snug line-clamp-2 block"
                    >
                      {art.title}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}
