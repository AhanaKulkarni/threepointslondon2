import { Article, ArticleTag, Club, Desk } from "@/lib/types";
import { getArticles } from "@/lib/store";
import { loadEngagementStoreAsync } from "@/lib/engagement";

/**
 * WordPress Headless CMS Integration Layer for Three Points London
 *
 * Allows editorial writers to publish and edit articles in standard WordPress (wp-admin),
 * with Three Points London consuming posts via the WordPress REST API.
 * Supports both pretty permalinks (/wp-json/...) and Plain permalink fallback (/index.php?rest_route=...).
 */

export interface WordPressTag {
  id: number;
  count: number;
  description: string;
  link: string;
  name: string;
  slug: string;
  taxonomy: string;
}

export interface WordPressPost {
  id: number;
  date: string;
  modified: string;
  slug: string;
  status: string;
  type: string;
  link: string;
  title: {
    rendered: string;
  };
  content: {
    rendered: string;
    protected: boolean;
  };
  excerpt: {
    rendered: string;
    protected: boolean;
  };
  author: number;
  featured_media: number;
  categories: number[];
  tags: number[];
  _embedded?: {
    author?: Array<{
      id: number;
      name: string;
      slug: string;
      avatar_urls?: Record<string, string>;
    }>;
    "wp:featuredmedia"?: Array<{
      id: number;
      source_url: string;
      alt_text: string;
      caption?: { rendered: string };
      description?: { rendered: string };
    }>;
    "wp:term"?: Array<
      Array<{
        id: number;
        name: string;
        slug: string;
        taxonomy: string;
      }>
    >;
  };
  acf?: {
    sub_desk?: string;
    is_exclusive?: boolean;
    is_lead?: boolean;
    read_time?: string;
    custom_caption?: string;
    club?: "arsenal" | "chelsea" | "tottenham";
  };
}

export type WordPressRestMode = "pretty" | "rest_route";

export interface WordPressMediaItem {
  id: number;
  source_url?: string;
  alt_text?: string;
  caption?: { rendered: string };
  description?: { rendered: string };
}

export interface WordPressFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  mode: WordPressRestMode;
  url: string;
  prettyStatus?: number;
  headers?: Headers;
  error?: string;
}

export interface WordPressPostsResult {
  articles: Article[];
  total: number;
  totalPages: number;
  mode: WordPressRestMode;
  resolvedUrl: string;
  prettyStatus?: number;
  error?: string;
}

export interface WordPressDiagnostics {
  connected: boolean;
  mode: WordPressRestMode;
  prettyUrlStatus: number | null;
  resolvedRootUrl: string;
  siteName?: string;
  postTypes: Array<{ slug: string; name: string; restBase: string }>;
  totalPublishedPosts: number;
  totalCategories: number;
  totalUsers: number;
  error?: string;
}

// Default WordPress instance URL (can be customized via env variable or admin setting)
const DEFAULT_WP_URL =
  process.env.NEXT_PUBLIC_WORDPRESS_URL ||
  process.env.WORDPRESS_API_URL ||
  "https://cms.threepointslondon.com";

const REQUEST_TIMEOUT_MS = 8000;
const DEFAULT_HEADERS: Record<string, string> = {
  Accept: "application/json",
  "User-Agent": "ThreePointsLondon-NextJS/1.0",
};

// In-memory cache of the working REST transport mode per normalized base URL
const detectedModeByBase = new Map<string, WordPressRestMode>();

function normalizeBaseUrl(endpoint?: string): string {
  return (endpoint || DEFAULT_WP_URL).trim().replace(/\/+$/, "");
}

/**
 * Builds a WordPress REST API URL for either pretty permalinks (/wp-json/...)
 * or plain permalink fallback (/index.php?rest_route=...).
 */
export function buildWordPressRestUrl(
  baseUrl: string,
  route: string,
  query: Record<string, string | number | boolean | undefined> = {},
  mode: WordPressRestMode = "pretty"
): string {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const cleanRoute = route.startsWith("/") ? route : `/${route}`;
  const params = new URLSearchParams();

  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") {
      params.set(k, String(v));
    }
  }

  const qs = params.toString();
  if (mode === "rest_route") {
    return `${cleanBase}/index.php?rest_route=${encodeURIComponent(cleanRoute)}${qs ? `&${qs}` : ""}`;
  }
  return `${cleanBase}/wp-json${cleanRoute}${qs ? `?${qs}` : ""}`;
}

/**
 * Fetches a WordPress REST route with timeout, WAF-safe User-Agent, and automatic
 * fallback from /wp-json/... to /index.php?rest_route=... if pretty permalinks return 404.
 */
async function wpFetchJson<T>(
  baseUrl: string,
  route: string,
  query: Record<string, string | number | boolean | undefined> = {},
  options: { revalidate?: number | false; forceProbePretty?: boolean } = {}
): Promise<WordPressFetchResult<T>> {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const cachedMode = options.forceProbePretty ? undefined : detectedModeByBase.get(cleanBase);
  const primaryMode: WordPressRestMode = cachedMode || "pretty";

  const fetchInit: RequestInit & { next?: { revalidate: number } } = {
    headers: DEFAULT_HEADERS,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  };

  if (options.revalidate === false) {
    fetchInit.cache = "no-store";
  } else {
    fetchInit.next = { revalidate: options.revalidate ?? 60 };
  }

  const tryMode = async (mode: WordPressRestMode) => {
    const url = buildWordPressRestUrl(cleanBase, route, query, mode);
    const res = await fetch(url, fetchInit);
    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    let data: T | null = null;
    if (res.ok && isJson) {
      data = (await res.json()) as T;
    }
    return { res, url, isJson, data };
  };

  try {
    const first = await tryMode(primaryMode);

    if (first.res.ok && first.isJson && first.data !== null) {
      detectedModeByBase.set(cleanBase, primaryMode);
      return {
        ok: true,
        status: first.res.status,
        data: first.data,
        mode: primaryMode,
        url: first.url,
        prettyStatus: primaryMode === "pretty" ? first.res.status : undefined,
        headers: first.res.headers,
      };
    }

    // If pretty permalinks returned 404 (or non-JSON HTML 404), fall back to index.php?rest_route=
    if (primaryMode === "pretty" && (first.res.status === 404 || !first.isJson)) {
      const fallback = await tryMode("rest_route");
      if (fallback.res.ok && fallback.isJson && fallback.data !== null) {
        detectedModeByBase.set(cleanBase, "rest_route");
        return {
          ok: true,
          status: fallback.res.status,
          data: fallback.data,
          mode: "rest_route",
          url: fallback.url,
          prettyStatus: first.res.status,
          headers: fallback.res.headers,
        };
      }

      return {
        ok: false,
        status: fallback.res.status,
        data: null,
        mode: "rest_route",
        url: fallback.url,
        prettyStatus: first.res.status,
        error: `Pretty REST returned HTTP ${first.res.status}; fallback rest_route returned HTTP ${fallback.res.status}.`,
      };
    }

    return {
      ok: false,
      status: first.res.status,
      data: null,
      mode: primaryMode,
      url: first.url,
      prettyStatus: primaryMode === "pretty" ? first.res.status : undefined,
      error: `WordPress REST API returned HTTP ${first.res.status} (${first.res.statusText || "Error"}).`,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown connection error";
    return {
      ok: false,
      status: 0,
      data: null,
      mode: primaryMode,
      url: buildWordPressRestUrl(cleanBase, route, query, primaryMode),
      error: message,
    };
  }
}

/**
 * Strips HTML tags from WordPress rendered strings
 */
export function cleanHtml(htmlStr: string): string {
  if (!htmlStr) return "";
  return htmlStr
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&hellip;|&#8230;/g, "…")
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&amp;/g, "&")
    .trim();
}

/**
 * Estimates reading time from body text
 */
export function calculateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 220));
  return `${minutes} min read`;
}

/**
 * Extracts plain attribution text from a WordPress Media Library `description.rendered` field,
 * stripping WordPress's `<p class="attachment">...</p>` thumbnail wrapper.
 */
function extractMediaDescriptionText(rendered?: string): string {
  if (!rendered) return "";
  const withoutAttachment = rendered.replace(
    /<p[^>]*class=["'][^"']*\battachment\b[^"']*["'][^>]*>[\s\S]*?<\/p>/gi,
    ""
  );
  return cleanHtml(withoutAttachment);
}

/**
 * Transforms a raw WordPress REST API post into Three Points London's Article format
 */
export function mapWordPressPostToArticle(wp: WordPressPost): Article {
  const cleanTitle = cleanHtml(wp.title?.rendered || "Untitled Article");
  const cleanExcerpt = cleanHtml(wp.excerpt?.rendered || "").replace(/\s*\[(?:…|\.\.\.)\]\s*$/, "...");
  const cleanBody = wp.content?.rendered || "";

  // 1. Featured Media Extraction (preserve full caption & Media Library Description attribution)
  const featuredMedia = wp._embedded?.["wp:featuredmedia"]?.[0];
  const imageUrl =
    featuredMedia?.source_url ||
    "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1600&q=80";
  const rawCaption = cleanHtml(featuredMedia?.caption?.rendered || "");
  const rawDescriptionCredit = extractMediaDescriptionText(
    featuredMedia?.description?.rendered
  );
  const imageCaption = wp.acf?.custom_caption || rawCaption || undefined;
  const imageCredit = rawDescriptionCredit || undefined;

  // 2. Author Extraction (map known WP author aliases to local profiles, preserve others)
  const authorObj = wp._embedded?.author?.[0];
  const authorName = authorObj?.name || "Vayam Lahoti";
  const rawAuthorSlug = (authorObj?.slug || "").toLowerCase().trim();
  let authorId = rawAuthorSlug || authorName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (rawAuthorSlug === "vlahoti" || authorName.toLowerCase() === "vayam lahoti") {
    authorId = "vayam-lahoti";
  }

  // 3. Club & Desk Category Resolution from WordPress categories ONLY (not post_tag)
  const terms = wp._embedded?.["wp:term"]?.flat() || [];
  const categoryTerms = terms.filter((t) => t.taxonomy === "category");
  const categorySlugs = new Set(categoryTerms.map((t) => t.slug.toLowerCase()));

  let detectedClub: Club = "arsenal";
  if (wp.acf?.club) {
    detectedClub = wp.acf.club;
  } else if (categorySlugs.has("chelsea")) {
    detectedClub = "chelsea";
  } else if (categorySlugs.has("tottenham") || categorySlugs.has("spurs")) {
    detectedClub = "tottenham";
  } else if (categorySlugs.has("arsenal")) {
    detectedClub = "arsenal";
  }

  // Deterministic desk mapping; default to "news" rather than "features"
  let detectedDesk: Desk = "news";
  if (categorySlugs.has("transfers") || categorySlugs.has("transfer") || categorySlugs.has("signings")) {
    detectedDesk = "transfers";
  } else if (categorySlugs.has("matchday") || categorySlugs.has("ratings") || categorySlugs.has("fixtures")) {
    detectedDesk = "matchday";
  } else if (categorySlugs.has("features") || categorySlugs.has("tactics") || categorySlugs.has("data")) {
    detectedDesk = "features";
  } else if (categorySlugs.has("news") || categorySlugs.has("latest") || categorySlugs.has("academy")) {
    detectedDesk = "news";
  }

  const detectedSubDesk = wp.acf?.sub_desk ? wp.acf.sub_desk.toUpperCase() : undefined;

  // 4. Post Tags Extraction (deduplicated by WordPress tag ID)
  const seenTagIds = new Set<number>();
  const tags: ArticleTag[] = [];
  for (const t of terms) {
    if (t.taxonomy === "post_tag" && !seenTagIds.has(t.id)) {
      seenTagIds.add(t.id);
      tags.push({
        id: t.id,
        name: cleanHtml(t.name),
        slug: t.slug,
      });
    }
  }

  return {
    id: `wp-${wp.id}`,
    slug: wp.slug,
    title: cleanTitle,
    excerpt: cleanExcerpt,
    body: cleanBody,
    club: detectedClub,
    desk: detectedDesk,
    subDesk: detectedSubDesk,
    authorId,
    authorName,
    publishedAt: wp.date || new Date().toISOString(),
    updatedAt: wp.modified || wp.date,
    readTime: wp.acf?.read_time || calculateReadTime(cleanHtml(cleanBody)),
    views: 0,
    isLead: Boolean(wp.acf?.is_lead),
    isExclusive: Boolean(wp.acf?.is_exclusive),
    imageUrl,
    imageCaption,
    imageCredit,
    tags,
  };
}

/**
 * Fetches published stories/posts from WordPress REST API along with pagination headers.
 * Uses /wp/v2/posts (confirmed registered post type) and automatically handles /wp-json/ vs /index.php?rest_route=.
 */
export async function fetchWordPressPostsWithMeta(options: {
  endpoint?: string;
  perPage?: number;
  page?: number;
  categories?: string;
  tags?: string;
  revalidate?: number | false;
  forceProbePretty?: boolean;
} = {}): Promise<WordPressPostsResult> {
  const baseUrl = normalizeBaseUrl(options.endpoint);
  const perPage = Math.min(100, Math.max(1, options.perPage || 20));
  const page = Math.max(1, options.page || 1);

  const result = await wpFetchJson<WordPressPost[]>(
    baseUrl,
    "/wp/v2/posts",
    {
      _embed: 1,
      per_page: perPage,
      page,
      status: "publish",
      categories: options.categories,
      tags: options.tags,
    },
    {
      revalidate: options.revalidate,
      forceProbePretty: options.forceProbePretty,
    }
  );

  if (!result.ok || !Array.isArray(result.data)) {
    return {
      articles: [],
      total: 0,
      totalPages: 0,
      mode: result.mode,
      resolvedUrl: result.url,
      prettyStatus: result.prettyStatus,
      error: result.error || "Failed to fetch published posts from WordPress.",
    };
  }

  const total = Number(result.headers?.get("x-wp-total") || result.data.length) || 0;
  const totalPages = Number(result.headers?.get("x-wp-totalpages") || 1) || 1;
  const mappedArticles = result.data.map(mapWordPressPostToArticle);
  const articles = await attachMediaDescriptions(
    result.data,
    mappedArticles,
    baseUrl,
    options.revalidate === undefined ? 300 : options.revalidate
  );

  return {
    articles,
    total,
    totalPages,
    mode: result.mode,
    resolvedUrl: result.url,
    prettyStatus: result.prettyStatus,
  };
}

/**
 * Fetches WordPress Media Library `description.rendered` values for featured_media IDs.
 * WordPress omits `description` from `_embedded["wp:featuredmedia"]` (embed context),
 * so querying `/wp/v2/media?include=...` (view context) retrieves the exact attribution text.
 */
async function fetchWordPressMediaDescriptions(
  mediaIds: number[],
  baseUrl: string,
  revalidate: number | false = 300
): Promise<Map<number, string>> {
  const uniqueIds = Array.from(
    new Set(mediaIds.filter((id) => Number.isFinite(id) && id > 0))
  );
  const descriptions = new Map<number, string>();
  if (uniqueIds.length === 0) return descriptions;

  const result = await wpFetchJson<WordPressMediaItem[]>(
    baseUrl,
    "/wp/v2/media",
    {
      include: uniqueIds.join(","),
      per_page: Math.min(100, uniqueIds.length),
    },
    { revalidate }
  );

  if (!result.ok || !Array.isArray(result.data)) {
    return descriptions;
  }

  for (const media of result.data) {
    const credit = extractMediaDescriptionText(media.description?.rendered);
    if (credit) {
      descriptions.set(media.id, credit);
    }
  }

  return descriptions;
}

/**
 * Attaches Media Library `description.rendered` credits onto mapped WordPress articles.
 */
async function attachMediaDescriptions(
  posts: WordPressPost[],
  articles: Article[],
  baseUrl: string,
  revalidate: number | false = 300
): Promise<Article[]> {
  const missingMediaIds: number[] = [];
  for (let i = 0; i < posts.length; i++) {
    const mediaId = posts[i].featured_media;
    if (!articles[i].imageCredit && mediaId > 0) {
      missingMediaIds.push(mediaId);
    }
  }
  if (missingMediaIds.length === 0) return articles;

  const descriptions = await fetchWordPressMediaDescriptions(
    missingMediaIds,
    baseUrl,
    revalidate
  );

  return articles.map((article, i) => {
    if (article.imageCredit) return article;
    const credit = descriptions.get(posts[i].featured_media);
    return credit ? { ...article, imageCredit: credit } : article;
  });
}

/**
 * Fetches published posts from WordPress REST API with embedded media and author.
 */
export async function fetchWordPressPosts(options: {
  endpoint?: string;
  perPage?: number;
  page?: number;
  club?: string;
} = {}): Promise<Article[]> {
  const res = await fetchWordPressPostsWithMeta(options);
  if (res.error) {
    console.warn(`[WordPress Sync] ${res.error}`);
  }
  return res.articles;
}

/**
 * Fetches a single published post by slug from WordPress.
 */
export async function fetchWordPressPostBySlug(
  slug: string,
  endpoint?: string
): Promise<Article | null> {
  if (!slug) return null;
  const baseUrl = normalizeBaseUrl(endpoint);

  const result = await wpFetchJson<WordPressPost[]>(baseUrl, "/wp/v2/posts", {
    _embed: 1,
    slug,
    status: "publish",
  });

  if (!result.ok || !Array.isArray(result.data) || result.data.length === 0) {
    return null;
  }

  const mapped = mapWordPressPostToArticle(result.data[0]);
  const [article] = await attachMediaDescriptions(
    [result.data[0]],
    [mapped],
    baseUrl
  );
  return article;
}

/**
 * Merges two ArticleTag arrays without duplicating tag IDs or slugs.
 */
export function mergeArticleTags(
  primary: ArticleTag[] = [],
  secondary: ArticleTag[] = []
): ArticleTag[] {
  const seenIds = new Set<number>();
  const seenSlugs = new Set<string>();
  const merged: ArticleTag[] = [];

  for (const tag of [...primary, ...secondary]) {
    const normSlug = tag.slug.toLowerCase();
    if (seenIds.has(tag.id) || seenSlugs.has(normSlug)) continue;
    seenIds.add(tag.id);
    seenSlugs.add(normSlug);
    merged.push(tag);
  }

  return merged;
}

/**
 * Fetches only the WordPress post_tag list for a published post matching `slug`.
 * Uses Next.js fetch revalidation caching (300s) and fails safely to [] if unavailable.
 */
export async function fetchWordPressPostTagsBySlug(
  slug: string,
  endpoint?: string
): Promise<ArticleTag[]> {
  if (!slug) return [];
  try {
    const baseUrl = normalizeBaseUrl(endpoint);
    const result = await wpFetchJson<WordPressPost[]>(
      baseUrl,
      "/wp/v2/posts",
      {
        _embed: 1,
        slug,
        status: "publish",
      },
      { revalidate: 300 }
    );

    if (!result.ok || !Array.isArray(result.data) || result.data.length === 0) {
      return [];
    }

    const mapped = mapWordPressPostToArticle(result.data[0]);
    return mapped.tags || [];
  } catch {
    return [];
  }
}

/**
 * Safely enriches an existing local Article with tags from a matching WordPress post
 * (by slug) while preserving all local article content, images, metadata, and URLs.
 */
export async function enrichArticleWithWordPressTags(
  article: Article,
  endpoint?: string
): Promise<Article> {
  const wpTags = await fetchWordPressPostTagsBySlug(article.slug, endpoint);
  if (wpTags.length === 0) {
    return article;
  }

  return {
    ...article,
    tags: mergeArticleTags(article.tags, wpTags),
  };
}

/**
 * Safely merges published WordPress articles with existing local JSON articles.
 * - Preserves all local JSON article content, images, metadata, and URLs.
 * - Enriches matching local articles with WordPress tags when available.
 * - Prepends newly published WordPress-only articles (deduplicated by slug).
 * - Falls back cleanly to local JSON articles if WordPress is unavailable.
 */
export async function getHybridArticles(
  club?: string,
  desk?: string
): Promise<Article[]> {
  const localFiltered = getArticles(club, desk);
  const allLocal = club || desk ? getArticles() : localFiltered;
  const localSlugSet = new Set(allLocal.map((a) => a.slug));

  let wpArticles: Article[] = [];
  try {
    const wpRes = await fetchWordPressPostsWithMeta({
      perPage: 100,
      revalidate: 60,
    });
    if (!wpRes.error && Array.isArray(wpRes.articles)) {
      wpArticles = wpRes.articles;
    }
  } catch {
    return localFiltered;
  }

  if (wpArticles.length === 0) {
    return localFiltered;
  }

  const wpBySlug = new Map(wpArticles.map((a) => [a.slug, a]));

  const enrichedLocal = localFiltered.map((local) => {
    const wpMatch = wpBySlug.get(local.slug);
    if (!wpMatch?.tags?.length) return local;
    return {
      ...local,
      tags: mergeArticleTags(local.tags, wpMatch.tags),
    };
  });

  const normClub = club?.toLowerCase();
  const normDesk = desk?.toLowerCase();

  const wpOnly = wpArticles
    .filter((wp) => {
      if (localSlugSet.has(wp.slug)) return false;
      if (normClub && normClub !== "all" && wp.club !== normClub) return false;
      if (normDesk && normDesk !== "all" && wp.desk !== normDesk) return false;
      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

  const engagementStore = await loadEngagementStoreAsync();
  const attachEngagement = (a: Article): Article => {
    const rec = engagementStore.articles[a.slug];
    const trackedViews = rec?.views ?? 0;
    const likes = rec?.likes ?? 0;
    return {
      ...a,
      trackedViews,
      likes,
      views: a.id.startsWith("wp-") ? trackedViews : a.views,
    };
  };

  return [...wpOnly, ...enrichedLocal].map(attachEngagement);
}

export function mapWordPressTag(wpTag: WordPressTag): ArticleTag {
  return {
    id: wpTag.id,
    name: cleanHtml(wpTag.name),
    slug: wpTag.slug,
    count: wpTag.count,
    description: wpTag.description ? cleanHtml(wpTag.description) : undefined,
  };
}

/**
 * Fetches tags from WordPress REST API (/wp/v2/tags).
 */
export async function fetchWordPressTags(options: {
  endpoint?: string;
  perPage?: number;
  page?: number;
  hideEmpty?: boolean;
  revalidate?: number | false;
} = {}): Promise<ArticleTag[]> {
  const baseUrl = normalizeBaseUrl(options.endpoint);
  const perPage = Math.min(100, Math.max(1, options.perPage || 100));
  const page = Math.max(1, options.page || 1);

  const result = await wpFetchJson<WordPressTag[]>(
    baseUrl,
    "/wp/v2/tags",
    {
      per_page: perPage,
      page,
      hide_empty: options.hideEmpty ?? false,
    },
    { revalidate: options.revalidate }
  );

  if (!result.ok || !Array.isArray(result.data)) {
    return [];
  }

  const seen = new Set<number>();
  const tags: ArticleTag[] = [];
  for (const t of result.data) {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      tags.push(mapWordPressTag(t));
    }
  }
  return tags;
}

/**
 * Fetches a single WordPress tag by its slug.
 */
export async function fetchWordPressTagBySlug(
  slug: string,
  endpoint?: string
): Promise<ArticleTag | null> {
  if (!slug) return null;
  const baseUrl = normalizeBaseUrl(endpoint);

  const result = await wpFetchJson<WordPressTag[]>(baseUrl, "/wp/v2/tags", {
    slug,
  });

  if (!result.ok || !Array.isArray(result.data) || result.data.length === 0) {
    return null;
  }

  return mapWordPressTag(result.data[0]);
}

/**
 * Fetches published posts associated with a given WordPress tag slug.
 */
export async function fetchWordPressPostsByTagSlug(
  tagSlug: string,
  options: {
    endpoint?: string;
    perPage?: number;
    page?: number;
    revalidate?: number | false;
  } = {}
): Promise<{ tag: ArticleTag | null; articles: Article[] }> {
  const tag = await fetchWordPressTagBySlug(tagSlug, options.endpoint);
  if (!tag) {
    return { tag: null, articles: [] };
  }

  const res = await fetchWordPressPostsWithMeta({
    endpoint: options.endpoint,
    perPage: options.perPage,
    page: options.page,
    tags: String(tag.id),
    revalidate: options.revalidate,
  });

  return { tag, articles: res.articles };
}

/**
 * Inspects WordPress REST API capabilities, registered post types, and counts
 * without modifying any WordPress state.
 */
export async function inspectWordPressConnection(
  endpoint?: string
): Promise<WordPressDiagnostics> {
  const baseUrl = normalizeBaseUrl(endpoint);

  const rootRes = await wpFetchJson<{ name?: string }>(
    baseUrl,
    "/",
    {},
    { revalidate: false, forceProbePretty: true }
  );

  if (!rootRes.ok) {
    return {
      connected: false,
      mode: rootRes.mode,
      prettyUrlStatus: rootRes.prettyStatus ?? null,
      resolvedRootUrl: rootRes.url,
      postTypes: [],
      totalPublishedPosts: 0,
      totalCategories: 0,
      totalUsers: 0,
      error: rootRes.error,
    };
  }

  const [typesRes, postsRes, catsRes, usersRes] = await Promise.all([
    wpFetchJson<Record<string, { name: string; rest_base: string }>>(
      baseUrl,
      "/wp/v2/types",
      {},
      { revalidate: false }
    ),
    wpFetchJson<WordPressPost[]>(
      baseUrl,
      "/wp/v2/posts",
      { per_page: 1, status: "publish" },
      { revalidate: false }
    ),
    wpFetchJson<unknown[]>(
      baseUrl,
      "/wp/v2/categories",
      { per_page: 1 },
      { revalidate: false }
    ),
    wpFetchJson<unknown[]>(
      baseUrl,
      "/wp/v2/users",
      { per_page: 1 },
      { revalidate: false }
    ),
  ]);

  const postTypes = typesRes.ok && typesRes.data
    ? Object.entries(typesRes.data).map(([slug, info]) => ({
        slug,
        name: info.name,
        restBase: info.rest_base,
      }))
    : [];

  return {
    connected: true,
    mode: rootRes.mode,
    prettyUrlStatus: rootRes.prettyStatus ?? null,
    resolvedRootUrl: rootRes.url,
    siteName: rootRes.data?.name,
    postTypes,
    totalPublishedPosts: Number(postsRes.headers?.get("x-wp-total") || 0),
    totalCategories: Number(catsRes.headers?.get("x-wp-total") || 0),
    totalUsers: Number(usersRes.headers?.get("x-wp-total") || 0),
  };
}
