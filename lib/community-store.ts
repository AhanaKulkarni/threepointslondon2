import fs from "node:fs";
import path from "node:path";

export interface ArticleComment {
  id: string;
  slug: string;
  parentId: string | null;
  authorName: string;
  authorPicture?: string;
  authorEmail: string;
  isAdmin: boolean;
  body: string;
  createdAt: string;
  status: "published" | "removed";
}

export interface CommunityReply {
  id: string;
  authorName: string;
  authorPicture?: string;
  authorEmail: string;
  isAdmin: boolean;
  text: string;
  createdAt: string;
  status: "published" | "removed";
}

export interface CommunityThread {
  id: string;
  club: "arsenal" | "chelsea" | "tottenham" | "all";
  desk: string;
  title: string;
  content: string;
  authorName: string;
  authorPicture?: string;
  authorEmail: string;
  isAdmin: boolean;
  upvotes: number;
  upvotedBy: string[];
  replies: CommunityReply[];
  createdAt: string;
  status: "published" | "removed";
}

interface CommunityStoreData {
  comments: Record<string, ArticleComment[]>;
  threads: CommunityThread[];
}

const DEFAULT_COMMUNITY_STORE: CommunityStoreData = {
  comments: {},
  threads: [],
};

const commentCooldown = new Map<string, number>();
const threadCooldown = new Map<string, number>();
const COMMENT_COOLDOWN_MS = 15_000;
const THREAD_COOLDOWN_MS = 20_000;

function getRedisConfig(): { url: string; token: string } | null {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

async function redisCommand<T = unknown>(...args: Array<string | number>): Promise<T> {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error("Redis/KV not configured");
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis REST error ${res.status}`);
  const payload = (await res.json()) as { result: T; error?: string };
  if (payload.error) throw new Error(payload.error);
  return payload.result;
}

function getLocalStorePath(): string {
  return path.join(process.cwd(), "data", "community-store.json");
}

function getTmpStorePath(): string {
  return path.join("/tmp", "tpl-community-store.json");
}

function readLocalStore(): CommunityStoreData {
  for (const filePath of [getLocalStorePath(), getTmpStorePath()]) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8")) as Partial<CommunityStoreData>;
      return {
        comments: parsed.comments || {},
        threads: Array.isArray(parsed.threads) ? parsed.threads : [],
      };
    } catch {
      // try next
    }
  }
  return structuredClone(DEFAULT_COMMUNITY_STORE);
}

function writeLocalStore(data: CommunityStoreData): void {
  const serialized = JSON.stringify(data, null, 2);
  try {
    const primary = getLocalStorePath();
    fs.mkdirSync(path.dirname(primary), { recursive: true });
    fs.writeFileSync(primary, serialized, "utf-8");
    return;
  } catch {
    // Vercel read-only filesystem fallback
  }
  try {
    fs.writeFileSync(getTmpStorePath(), serialized, "utf-8");
  } catch {
    // ignore
  }
}

export function sanitizeUserText(input: string, maxLength = 1500): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function checkSpamContent(text: string): string | null {
  const urlCount = (text.match(/https?:\/\//gi) || []).length;
  if (urlCount > 2) return "Too many links in a single submission.";
  if (/(.)\1{14,}/.test(text)) return "Submission rejected by anti-spam filter.";
  return null;
}

export async function listArticleComments(slug: string): Promise<ArticleComment[]> {
  if (getRedisConfig()) {
    try {
      const raw = await redisCommand<string | null>("GET", `tpl:comments:${slug}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as ArticleComment[];
      return Array.isArray(parsed) ? parsed.filter((c) => c.status === "published") : [];
    } catch {
      // fallback
    }
  }
  const store = readLocalStore();
  return (store.comments[slug] || []).filter((c) => c.status === "published");
}

export async function addArticleComment(params: {
  slug: string;
  parentId?: string | null;
  authorEmail: string;
  authorName: string;
  authorPicture?: string;
  isAdmin: boolean;
  body: string;
}): Promise<{ comment?: ArticleComment; error?: string; statusCode?: number }> {
  const key = `${params.authorEmail}:${params.slug}`;
  const now = Date.now();
  const prev = commentCooldown.get(key) || 0;
  if (now - prev < COMMENT_COOLDOWN_MS) {
    return { error: "Please wait a few seconds before posting another comment.", statusCode: 429 };
  }

  const cleanBody = sanitizeUserText(params.body, 1500);
  if (cleanBody.length < 2) {
    return { error: "Comment must be at least 2 characters.", statusCode: 400 };
  }
  const spam = checkSpamContent(cleanBody);
  if (spam) {
    return { error: spam, statusCode: 400 };
  }

  const comment: ArticleComment = {
    id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    slug: params.slug,
    parentId: params.parentId || null,
    authorName: params.authorName,
    authorPicture: params.authorPicture,
    authorEmail: params.authorEmail,
    isAdmin: params.isAdmin,
    body: cleanBody,
    createdAt: new Date().toISOString(),
    status: "published",
  };

  if (getRedisConfig()) {
    try {
      const raw = await redisCommand<string | null>("GET", `tpl:comments:${params.slug}`);
      const existing = raw ? (JSON.parse(raw) as ArticleComment[]) : [];
      const next = [...existing, comment];
      await redisCommand("SET", `tpl:comments:${params.slug}`, JSON.stringify(next));
      commentCooldown.set(key, now);
      return { comment };
    } catch {
      // fallback
    }
  }

  const store = readLocalStore();
  store.comments[params.slug] = [...(store.comments[params.slug] || []), comment];
  writeLocalStore(store);
  commentCooldown.set(key, now);
  return { comment };
}

export async function removeArticleComment(slug: string, commentId: string): Promise<boolean> {
  if (getRedisConfig()) {
    try {
      const raw = await redisCommand<string | null>("GET", `tpl:comments:${slug}`);
      const existing = raw ? (JSON.parse(raw) as ArticleComment[]) : [];
      let found = false;
      const next = existing.map((c) => {
        if (c.id === commentId) {
          found = true;
          return { ...c, status: "removed" as const };
        }
        return c;
      });
      if (found) {
        await redisCommand("SET", `tpl:comments:${slug}`, JSON.stringify(next));
      }
      return found;
    } catch {
      // fallback
    }
  }

  const store = readLocalStore();
  const list = store.comments[slug] || [];
  let found = false;
  store.comments[slug] = list.map((c) => {
    if (c.id === commentId) {
      found = true;
      return { ...c, status: "removed" as const };
    }
    return c;
  });
  if (found) writeLocalStore(store);
  return found;
}

export async function listCommunityThreads(): Promise<CommunityThread[]> {
  if (getRedisConfig()) {
    try {
      const raw = await redisCommand<string | null>("GET", "tpl:community:threads");
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CommunityThread[];
      return Array.isArray(parsed)
        ? parsed
            .filter((t) => t.status === "published")
            .map((t) => ({
              ...t,
              replies: (t.replies || []).filter((r) => r.status === "published"),
            }))
        : [];
    } catch {
      // fallback
    }
  }
  const store = readLocalStore();
  return store.threads
    .filter((t) => t.status === "published")
    .map((t) => ({
      ...t,
      replies: (t.replies || []).filter((r) => r.status === "published"),
    }));
}

async function saveCommunityThreads(threads: CommunityThread[]): Promise<void> {
  if (getRedisConfig()) {
    try {
      await redisCommand("SET", "tpl:community:threads", JSON.stringify(threads));
      return;
    } catch {
      // fallback
    }
  }
  const store = readLocalStore();
  store.threads = threads;
  writeLocalStore(store);
}

export async function createCommunityThread(params: {
  club: "arsenal" | "chelsea" | "tottenham" | "all";
  desk: string;
  title: string;
  content: string;
  authorEmail: string;
  authorName: string;
  authorPicture?: string;
  isAdmin: boolean;
}): Promise<{ thread?: CommunityThread; error?: string; statusCode?: number }> {
  const now = Date.now();
  const prev = threadCooldown.get(params.authorEmail) || 0;
  if (now - prev < THREAD_COOLDOWN_MS) {
    return { error: "Please wait a few seconds before creating another discussion.", statusCode: 429 };
  }

  const cleanTitle = sanitizeUserText(params.title, 180);
  const cleanContent = sanitizeUserText(params.content, 2000);
  if (cleanTitle.length < 4) {
    return { error: "Thread title must be at least 4 characters.", statusCode: 400 };
  }
  const spam = checkSpamContent(`${cleanTitle} ${cleanContent}`);
  if (spam) return { error: spam, statusCode: 400 };

  const thread: CommunityThread = {
    id: `thr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    club: params.club,
    desk: sanitizeUserText(params.desk || "General", 40) || "General",
    title: cleanTitle,
    content: cleanContent || cleanTitle,
    authorName: params.authorName,
    authorPicture: params.authorPicture,
    authorEmail: params.authorEmail,
    isAdmin: params.isAdmin,
    upvotes: 1,
    upvotedBy: [params.authorEmail],
    replies: [],
    createdAt: new Date().toISOString(),
    status: "published",
  };

  const existing = await listCommunityThreads();
  await saveCommunityThreads([thread, ...existing]);
  threadCooldown.set(params.authorEmail, now);
  return { thread };
}

export async function replyToCommunityThread(params: {
  threadId: string;
  text: string;
  authorEmail: string;
  authorName: string;
  authorPicture?: string;
  isAdmin: boolean;
}): Promise<{ reply?: CommunityReply; error?: string; statusCode?: number }> {
  const cleanText = sanitizeUserText(params.text, 1500);
  if (cleanText.length < 2) {
    return { error: "Reply must be at least 2 characters.", statusCode: 400 };
  }
  const spam = checkSpamContent(cleanText);
  if (spam) return { error: spam, statusCode: 400 };

  const threads = await listCommunityThreads();
  const target = threads.find((t) => t.id === params.threadId);
  if (!target) return { error: "Thread not found.", statusCode: 404 };

  const reply: CommunityReply = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    authorName: params.authorName,
    authorPicture: params.authorPicture,
    authorEmail: params.authorEmail,
    isAdmin: params.isAdmin,
    text: cleanText,
    createdAt: new Date().toISOString(),
    status: "published",
  };

  const next = threads.map((t) =>
    t.id === params.threadId ? { ...t, replies: [...(t.replies || []), reply] } : t
  );
  await saveCommunityThreads(next);
  return { reply };
}

export async function toggleCommunityUpvote(params: {
  threadId: string;
  userEmail: string;
}): Promise<{ upvotes: number; upvoted: boolean } | null> {
  const threads = await listCommunityThreads();
  let result: { upvotes: number; upvoted: boolean } | null = null;
  const next = threads.map((t) => {
    if (t.id !== params.threadId) return t;
    const set = new Set(t.upvotedBy || []);
    let upvoted = false;
    if (set.has(params.userEmail)) {
      set.delete(params.userEmail);
      upvoted = false;
    } else {
      set.add(params.userEmail);
      upvoted = true;
    }
    const upvotes = Math.max(0, set.size);
    result = { upvotes, upvoted };
    return { ...t, upvotes, upvotedBy: Array.from(set) };
  });
  if (result) {
    await saveCommunityThreads(next);
  }
  return result;
}

export async function removeCommunityContent(params: {
  threadId: string;
  replyId?: string | null;
}): Promise<boolean> {
  const threads = await listCommunityThreads();
  let found = false;
  const next = threads.map((t) => {
    if (t.id !== params.threadId) return t;
    if (!params.replyId) {
      found = true;
      return { ...t, status: "removed" as const };
    }
    const replies = (t.replies || []).map((r) => {
      if (r.id === params.replyId) {
        found = true;
        return { ...r, status: "removed" as const };
      }
      return r;
    });
    return { ...t, replies };
  });
  if (found) {
    await saveCommunityThreads(next);
  }
  return found;
}
