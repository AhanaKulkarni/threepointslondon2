import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export interface ArticleEngagementRecord {
  views: number;
  likes: number;
  likedVisitors: string[];
  updatedAt: string;
}

export interface EditorialPlacementConfig {
  heroSlug: string | null;
  clubLeads: {
    arsenal: string | null;
    chelsea: string | null;
    tottenham: string | null;
  };
  updatedAt: string;
}

export interface EngagementStoreData {
  articles: Record<string, ArticleEngagementRecord>;
  editorial: EditorialPlacementConfig;
}

const DEFAULT_STORE: EngagementStoreData = {
  articles: {},
  editorial: {
    heroSlug: null,
    clubLeads: {
      arsenal: null,
      chelsea: null,
      tottenham: null,
    },
    updatedAt: new Date(0).toISOString(),
  },
};

const VIEW_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes per visitor per slug
const recentViewWindow = new Map<string, number>();

let memoryStore: EngagementStoreData | null = null;

function getPrimaryFilePath(): string {
  return path.join(process.cwd(), "data", "engagement.json");
}

function getTmpFilePath(): string {
  return path.join("/tmp", "tpl-engagement.json");
}

function readJsonFile(filePath: string): EngagementStoreData | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<EngagementStoreData>;
    return {
      articles: parsed.articles || {},
      editorial: {
        heroSlug: parsed.editorial?.heroSlug ?? null,
        clubLeads: {
          arsenal: parsed.editorial?.clubLeads?.arsenal ?? null,
          chelsea: parsed.editorial?.clubLeads?.chelsea ?? null,
          tottenham: parsed.editorial?.clubLeads?.tottenham ?? null,
        },
        updatedAt: parsed.editorial?.updatedAt || new Date(0).toISOString(),
      },
    };
  } catch {
    return null;
  }
}

export function loadEngagementStore(): EngagementStoreData {
  const fromPrimary = readJsonFile(getPrimaryFilePath());
  if (fromPrimary) {
    memoryStore = fromPrimary;
    return fromPrimary;
  }

  const fromTmp = readJsonFile(getTmpFilePath());
  if (fromTmp) {
    memoryStore = fromTmp;
    return fromTmp;
  }

  if (memoryStore) return memoryStore;

  memoryStore = structuredClone(DEFAULT_STORE);
  return memoryStore;
}

export function saveEngagementStore(data: EngagementStoreData): boolean {
  memoryStore = data;
  const serialized = JSON.stringify(data, null, 2);

  try {
    const primary = getPrimaryFilePath();
    fs.mkdirSync(path.dirname(primary), { recursive: true });
    fs.writeFileSync(primary, serialized, "utf-8");
    return true;
  } catch {
    try {
      const tmp = getTmpFilePath();
      fs.writeFileSync(tmp, serialized, "utf-8");
      return true;
    } catch {
      return false;
    }
  }
}

export function isLikelyBotUserAgent(userAgent?: string | null): boolean {
  if (!userAgent) return true;
  const ua = userAgent.toLowerCase();
  return /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|twitterbot|whatsapp|linkedinbot|headless|lighthouse|pingdom|uptimerobot|curl|wget|python-requests|go-http-client|axios|node-fetch|undici/.test(
    ua
  );
}

export function generateVisitorId(): string {
  return crypto.randomUUID();
}

export function getArticleEngagement(slug: string, visitorId?: string | null) {
  const store = loadEngagementStore();
  const rec = store.articles[slug];
  return {
    views: rec?.views ?? 0,
    likes: rec?.likes ?? 0,
    liked: Boolean(visitorId && rec?.likedVisitors?.includes(visitorId)),
  };
}

export function recordUniqueArticleView(
  slug: string,
  visitorId: string,
  userAgent?: string | null
): { views: number; likes: number; counted: boolean } {
  const store = loadEngagementStore();
  const existing = store.articles[slug] || {
    views: 0,
    likes: 0,
    likedVisitors: [],
    updatedAt: new Date().toISOString(),
  };

  if (!slug || isLikelyBotUserAgent(userAgent)) {
    return { views: existing.views, likes: existing.likes, counted: false };
  }

  const dedupeKey = `${slug}:${visitorId}`;
  const now = Date.now();
  const lastSeen = recentViewWindow.get(dedupeKey);

  if (lastSeen && now - lastSeen < VIEW_COOLDOWN_MS) {
    return { views: existing.views, likes: existing.likes, counted: false };
  }

  recentViewWindow.set(dedupeKey, now);
  const updated: ArticleEngagementRecord = {
    ...existing,
    views: existing.views + 1,
    updatedAt: new Date().toISOString(),
  };

  store.articles[slug] = updated;
  saveEngagementStore(store);

  return { views: updated.views, likes: updated.likes, counted: true };
}

export function toggleArticleLike(
  slug: string,
  visitorId: string
): { views: number; likes: number; liked: boolean } {
  const store = loadEngagementStore();
  const existing = store.articles[slug] || {
    views: 0,
    likes: 0,
    likedVisitors: [],
    updatedAt: new Date().toISOString(),
  };

  const hasLiked = existing.likedVisitors.includes(visitorId);
  const nextVisitors = hasLiked
    ? existing.likedVisitors.filter((v) => v !== visitorId)
    : [...existing.likedVisitors, visitorId];

  const updated: ArticleEngagementRecord = {
    ...existing,
    likes: nextVisitors.length,
    likedVisitors: nextVisitors,
    updatedAt: new Date().toISOString(),
  };

  store.articles[slug] = updated;
  saveEngagementStore(store);

  return {
    views: updated.views,
    likes: updated.likes,
    liked: !hasLiked,
  };
}

export function getEditorialPlacement(): EditorialPlacementConfig {
  return loadEngagementStore().editorial;
}

export function updateEditorialPlacement(
  updates: Partial<EditorialPlacementConfig>
): EditorialPlacementConfig {
  const store = loadEngagementStore();
  const next: EditorialPlacementConfig = {
    heroSlug:
      updates.heroSlug !== undefined ? updates.heroSlug : store.editorial.heroSlug,
    clubLeads: {
      arsenal:
        updates.clubLeads?.arsenal !== undefined
          ? updates.clubLeads.arsenal
          : store.editorial.clubLeads.arsenal,
      chelsea:
        updates.clubLeads?.chelsea !== undefined
          ? updates.clubLeads.chelsea
          : store.editorial.clubLeads.chelsea,
      tottenham:
        updates.clubLeads?.tottenham !== undefined
          ? updates.clubLeads.tottenham
          : store.editorial.clubLeads.tottenham,
    },
    updatedAt: new Date().toISOString(),
  };

  store.editorial = next;
  saveEngagementStore(store);
  return next;
}

// ============================================================================
// DURABLE SUPABASE (POSTGRES REST API) PERSISTENCE
// Used automatically in production when SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY
// are configured; falls back cleanly to local file store in local development.
// ============================================================================

function getRedisConfig(): { url: string; token: string } | null {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!url || !token) return null;
  return { url, token };
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();
  if (!url || !key) return null;
  return { url, key };
}

export function getEngagementStorageMode(): "upstash_kv" | "supabase" | "local_file" {
  if (getRedisConfig()) return "upstash_kv";
  if (getSupabaseConfig()) return "supabase";
  return "local_file";
}

async function redisCommand<T = unknown>(...args: Array<string | number>): Promise<T> {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error("Redis/KV not configured");
  const res = await fetch(cfg.url, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Redis REST error ${res.status}`);
  const json = (await res.json()) as { result: T; error?: string };
  if (json.error) throw new Error(json.error);
  return json.result;
}

async function supabaseRest<T>(
  pathAndQuery: string,
  init: RequestInit = {}
): Promise<T | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const res = await fetch(`${cfg.url}/rest/v1/${pathAndQuery}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(6000),
  });

  if (!res.ok) {
    throw new Error(`Supabase REST error ${res.status}`);
  }

  const text = await res.text();
  return text ? (JSON.parse(text) as T) : null;
}

interface SupabaseEngagementRow {
  slug: string;
  views: number;
  likes: number;
  liked_visitors: string[];
  updated_at: string;
}

interface SupabaseEditorialRow {
  id: string;
  hero_slug: string | null;
  club_leads: { arsenal?: string | null; chelsea?: string | null; tottenham?: string | null } | null;
  updated_at: string;
}

export async function loadEngagementStoreAsync(): Promise<EngagementStoreData> {
  if (getRedisConfig()) {
    try {
      const [viewsMap, editorialRaw] = await Promise.all([
        redisCommand<string[] | Record<string, string> | null>("HGETALL", "tpl:views"),
        redisCommand<string | null>("GET", "tpl:editorial"),
      ]);

      const articles: Record<string, ArticleEngagementRecord> = {};
      if (Array.isArray(viewsMap)) {
        for (let i = 0; i < viewsMap.length; i += 2) {
          const slug = viewsMap[i];
          const views = Number(viewsMap[i + 1]) || 0;
          articles[slug] = {
            views,
            likes: 0,
            likedVisitors: [],
            updatedAt: new Date().toISOString(),
          };
        }
      } else if (viewsMap && typeof viewsMap === "object") {
        for (const [slug, val] of Object.entries(viewsMap)) {
          articles[slug] = {
            views: Number(val) || 0,
            likes: 0,
            likedVisitors: [],
            updatedAt: new Date().toISOString(),
          };
        }
      }

      const likeKeys = await redisCommand<string[]>("KEYS", "tpl:likes:*").catch(() => []);
      if (Array.isArray(likeKeys) && likeKeys.length > 0) {
        await Promise.all(
          likeKeys.map(async (k) => {
            const slug = k.replace(/^tpl:likes:/, "");
            const count = Number(await redisCommand<number>("SCARD", k)) || 0;
            if (!articles[slug]) {
              articles[slug] = {
                views: 0,
                likes: count,
                likedVisitors: [],
                updatedAt: new Date().toISOString(),
              };
            } else {
              articles[slug].likes = count;
            }
          })
        );
      }

      const parsedEd = editorialRaw
        ? (JSON.parse(editorialRaw) as Partial<EditorialPlacementConfig>)
        : null;

      return {
        articles,
        editorial: {
          heroSlug: parsedEd?.heroSlug ?? null,
          clubLeads: {
            arsenal: parsedEd?.clubLeads?.arsenal ?? null,
            chelsea: parsedEd?.clubLeads?.chelsea ?? null,
            tottenham: parsedEd?.clubLeads?.tottenham ?? null,
          },
          updatedAt: parsedEd?.updatedAt || new Date(0).toISOString(),
        },
      };
    } catch {
      // fall through to Supabase or local file
    }
  }

  if (!getSupabaseConfig()) {
    return loadEngagementStore();
  }

  try {
    const [engRows, edRows] = await Promise.all([
      supabaseRest<SupabaseEngagementRow[]>(
        "tpl_article_engagement?select=slug,views,likes,liked_visitors,updated_at"
      ),
      supabaseRest<SupabaseEditorialRow[]>(
        "tpl_editorial_placement?id=eq.default&select=id,hero_slug,club_leads,updated_at"
      ),
    ]);

    const articles: Record<string, ArticleEngagementRecord> = {};
    for (const row of engRows || []) {
      articles[row.slug] = {
        views: row.views ?? 0,
        likes: row.likes ?? 0,
        likedVisitors: Array.isArray(row.liked_visitors) ? row.liked_visitors : [],
        updatedAt: row.updated_at || new Date().toISOString(),
      };
    }

    const ed = edRows?.[0];
    return {
      articles,
      editorial: {
        heroSlug: ed?.hero_slug ?? null,
        clubLeads: {
          arsenal: ed?.club_leads?.arsenal ?? null,
          chelsea: ed?.club_leads?.chelsea ?? null,
          tottenham: ed?.club_leads?.tottenham ?? null,
        },
        updatedAt: ed?.updated_at || new Date(0).toISOString(),
      },
    };
  } catch {
    return loadEngagementStore();
  }
}

export async function getArticleEngagementAsync(
  slug: string,
  visitorId?: string | null
) {
  if (getRedisConfig()) {
    try {
      const [viewsRaw, likesRaw, likedRaw] = await Promise.all([
        redisCommand<string | null>("HGET", "tpl:views", slug),
        redisCommand<number>("SCARD", `tpl:likes:${slug}`),
        visitorId
          ? redisCommand<number>("SISMEMBER", `tpl:likes:${slug}`, visitorId)
          : Promise.resolve(0),
      ]);
      return {
        views: Number(viewsRaw) || 0,
        likes: Number(likesRaw) || 0,
        liked: Boolean(likedRaw),
      };
    } catch {
      // fall through
    }
  }

  if (!getSupabaseConfig()) {
    return getArticleEngagement(slug, visitorId);
  }
  try {
    const rows = await supabaseRest<SupabaseEngagementRow[]>(
      `tpl_article_engagement?slug=eq.${encodeURIComponent(slug)}&select=slug,views,likes,liked_visitors`
    );
    const rec = rows?.[0];
    return {
      views: rec?.views ?? 0,
      likes: rec?.likes ?? 0,
      liked: Boolean(visitorId && rec?.liked_visitors?.includes(visitorId)),
    };
  } catch {
    return getArticleEngagement(slug, visitorId);
  }
}

export async function recordUniqueArticleViewAsync(
  slug: string,
  visitorId: string,
  userAgent?: string | null
): Promise<{ views: number; likes: number; counted: boolean }> {
  if (getRedisConfig()) {
    try {
      const current = await getArticleEngagementAsync(slug, visitorId);
      if (!slug || isLikelyBotUserAgent(userAgent)) {
        return { views: current.views, likes: current.likes, counted: false };
      }

      const dedupeKey = `tpl:dedupe:${slug}:${visitorId}`;
      const acquired = await redisCommand<string | null>(
        "SET",
        dedupeKey,
        "1",
        "EX",
        1800,
        "NX"
      );
      if (acquired !== "OK") {
        return { views: current.views, likes: current.likes, counted: false };
      }

      const nextViews = Number(await redisCommand<number>("HINCRBY", "tpl:views", slug, 1)) || 1;
      return { views: nextViews, likes: current.likes, counted: true };
    } catch {
      // fall through
    }
  }

  if (!getSupabaseConfig()) {
    return recordUniqueArticleView(slug, visitorId, userAgent);
  }

  try {
    const current = await getArticleEngagementAsync(slug, visitorId);
    if (!slug || isLikelyBotUserAgent(userAgent)) {
      return { views: current.views, likes: current.likes, counted: false };
    }

    const dedupeKey = `${slug}:${visitorId}`;
    const now = Date.now();
    const lastSeen = recentViewWindow.get(dedupeKey);
    if (lastSeen && now - lastSeen < VIEW_COOLDOWN_MS) {
      return { views: current.views, likes: current.likes, counted: false };
    }

    recentViewWindow.set(dedupeKey, now);
    const nextViews = current.views + 1;

    await supabaseRest("tpl_article_engagement?on_conflict=slug", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        slug,
        views: nextViews,
        likes: current.likes,
        updated_at: new Date().toISOString(),
      }),
    });

    return { views: nextViews, likes: current.likes, counted: true };
  } catch {
    return recordUniqueArticleView(slug, visitorId, userAgent);
  }
}

export async function toggleArticleLikeAsync(
  slug: string,
  visitorId: string
): Promise<{ views: number; likes: number; liked: boolean }> {
  if (getRedisConfig()) {
    try {
      const likeKey = `tpl:likes:${slug}`;
      const isMember = Number(await redisCommand<number>("SISMEMBER", likeKey, visitorId)) === 1;
      if (isMember) {
        await redisCommand("SREM", likeKey, visitorId);
      } else {
        await redisCommand("SADD", likeKey, visitorId);
      }
      const [viewsRaw, likesRaw] = await Promise.all([
        redisCommand<string | null>("HGET", "tpl:views", slug),
        redisCommand<number>("SCARD", likeKey),
      ]);
      return {
        views: Number(viewsRaw) || 0,
        likes: Number(likesRaw) || 0,
        liked: !isMember,
      };
    } catch {
      // fall through
    }
  }

  if (!getSupabaseConfig()) {
    return toggleArticleLike(slug, visitorId);
  }

  try {
    const rows = await supabaseRest<SupabaseEngagementRow[]>(
      `tpl_article_engagement?slug=eq.${encodeURIComponent(slug)}&select=slug,views,likes,liked_visitors`
    );
    const rec = rows?.[0];
    const existingVisitors = Array.isArray(rec?.liked_visitors) ? rec.liked_visitors : [];
    const hasLiked = existingVisitors.includes(visitorId);
    const nextVisitors = hasLiked
      ? existingVisitors.filter((v) => v !== visitorId)
      : [...existingVisitors, visitorId];

    const views = rec?.views ?? 0;
    const likes = nextVisitors.length;

    await supabaseRest("tpl_article_engagement?on_conflict=slug", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        slug,
        views,
        likes,
        liked_visitors: nextVisitors,
        updated_at: new Date().toISOString(),
      }),
    });

    return { views, likes, liked: !hasLiked };
  } catch {
    return toggleArticleLike(slug, visitorId);
  }
}

export async function getEditorialPlacementAsync(): Promise<EditorialPlacementConfig> {
  const store = await loadEngagementStoreAsync();
  return store.editorial;
}

export async function updateEditorialPlacementAsync(
  updates: Partial<EditorialPlacementConfig>
): Promise<EditorialPlacementConfig> {
  if (getRedisConfig()) {
    try {
      const current = await getEditorialPlacementAsync();
      const next: EditorialPlacementConfig = {
        heroSlug: updates.heroSlug !== undefined ? updates.heroSlug : current.heroSlug,
        clubLeads: {
          arsenal:
            updates.clubLeads?.arsenal !== undefined
              ? updates.clubLeads.arsenal
              : current.clubLeads.arsenal,
          chelsea:
            updates.clubLeads?.chelsea !== undefined
              ? updates.clubLeads.chelsea
              : current.clubLeads.chelsea,
          tottenham:
            updates.clubLeads?.tottenham !== undefined
              ? updates.clubLeads.tottenham
              : current.clubLeads.tottenham,
        },
        updatedAt: new Date().toISOString(),
      };
      await redisCommand("SET", "tpl:editorial", JSON.stringify(next));
      return next;
    } catch {
      // fall through
    }
  }

  if (!getSupabaseConfig()) {
    return updateEditorialPlacement(updates);
  }

  try {
    const current = await getEditorialPlacementAsync();
    const next: EditorialPlacementConfig = {
      heroSlug: updates.heroSlug !== undefined ? updates.heroSlug : current.heroSlug,
      clubLeads: {
        arsenal:
          updates.clubLeads?.arsenal !== undefined
            ? updates.clubLeads.arsenal
            : current.clubLeads.arsenal,
        chelsea:
          updates.clubLeads?.chelsea !== undefined
            ? updates.clubLeads.chelsea
            : current.clubLeads.chelsea,
        tottenham:
          updates.clubLeads?.tottenham !== undefined
            ? updates.clubLeads.tottenham
            : current.clubLeads.tottenham,
      },
      updatedAt: new Date().toISOString(),
    };

    await supabaseRest("tpl_editorial_placement?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        id: "default",
        hero_slug: next.heroSlug,
        club_leads: next.clubLeads,
        updated_at: next.updatedAt,
      }),
    });

    return next;
  } catch {
    return updateEditorialPlacement(updates);
  }
}
