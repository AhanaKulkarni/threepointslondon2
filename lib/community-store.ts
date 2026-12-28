import fs from "node:fs";
import path from "node:path";
import { isAdminEmail } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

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

export function getCommunityStorageMode(): "supabase" | "redis" | "local-fallback" {
  if (createAdminSupabaseClient()) return "supabase";
  if (getRedisConfig()) return "redis";
  return "local-fallback";
}

function mapSupabaseComment(row: Record<string, unknown>): ArticleComment {
  const email = String(row.author_email || "");
  return {
    id: String(row.id),
    slug: String(row.article_slug || ""),
    parentId: row.parent_id ? String(row.parent_id) : null,
    authorName: String(row.author_name || "Reader"),
    authorPicture: typeof row.author_avatar === "string" ? row.author_avatar : undefined,
    authorEmail: email,
    isAdmin: isAdminEmail(email),
    body: String(row.body || ""),
    createdAt: String(row.created_at || new Date().toISOString()),
    status: row.status === "visible" ? "published" : "removed",
  };
}

function mapSupabaseReply(row: Record<string, unknown>): CommunityReply {
  const email = String(row.author_email || "");
  return {
    id: String(row.id),
    authorName: String(row.author_name || "Member"),
    authorPicture: typeof row.author_avatar === "string" ? row.author_avatar : undefined,
    authorEmail: email,
    isAdmin: isAdminEmail(email),
    text: String(row.body || ""),
    createdAt: String(row.created_at || new Date().toISOString()),
    status: row.status === "visible" ? "published" : "removed",
  };
}

export async function listArticleComments(slug: string): Promise<ArticleComment[]> {
  const supabase = createAdminSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("article_comments")
        .select("id, article_slug, parent_id, author_email, author_name, author_avatar, body, status, created_at")
        .eq("article_slug", slug)
        .eq("status", "visible")
        .order("created_at", { ascending: true });
      if (!error && Array.isArray(data)) {
        return data.map((r) => mapSupabaseComment(r as Record<string, unknown>));
      }
    } catch {
      // fallback below
    }
  }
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
  userId?: string | null;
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

  const supabase = createAdminSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("article_comments")
        .insert({
          article_slug: params.slug,
          parent_id: params.parentId || null,
          user_id: params.userId || null,
          author_email: params.authorEmail,
          author_name: params.authorName,
          author_avatar: params.authorPicture || null,
          body: cleanBody,
          status: "visible",
        })
        .select("id, article_slug, parent_id, author_email, author_name, author_avatar, body, status, created_at")
        .single();
      if (!error && data) {
        commentCooldown.set(key, now);
        return { comment: mapSupabaseComment(data as Record<string, unknown>) };
      }
    } catch {
      // fallback below
    }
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
  const supabase = createAdminSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("article_comments")
        .update({ status: "deleted", updated_at: new Date().toISOString() })
        .eq("id", commentId)
        .eq("article_slug", slug)
        .select("id");
      if (!error) {
        return Array.isArray(data) && data.length > 0;
      }
    } catch {
      // fallback below
    }
  }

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
  const supabase = createAdminSupabaseClient();
  if (supabase) {
    try {
      const { data: threadRows, error: threadError } = await supabase
        .from("community_threads")
        .select("id, club, title, body, author_email, author_name, author_avatar, upvotes, status, created_at")
        .eq("status", "visible")
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false });

      if (!threadError && Array.isArray(threadRows)) {
        const threadIds = threadRows.map((t) => String(t.id));
        const repliesByThread = new Map<string, CommunityReply[]>();
        const upvotesByThread = new Map<string, string[]>();

        if (threadIds.length > 0) {
          const [{ data: replyRows }, { data: upvoteRows }] = await Promise.all([
            supabase
              .from("community_replies")
              .select("id, thread_id, author_email, author_name, author_avatar, body, status, created_at")
              .in("thread_id", threadIds)
              .eq("status", "visible")
              .order("created_at", { ascending: true }),
            supabase
              .from("community_upvotes")
              .select("thread_id, user_id")
              .in("thread_id", threadIds),
          ]);

          for (const r of replyRows || []) {
            const key = String(r.thread_id);
            const list = repliesByThread.get(key) || [];
            list.push(mapSupabaseReply(r as Record<string, unknown>));
            repliesByThread.set(key, list);
          }

          for (const u of upvoteRows || []) {
            const key = String(u.thread_id);
            const list = upvotesByThread.get(key) || [];
            list.push(String(u.user_id));
            upvotesByThread.set(key, list);
          }
        }

        return threadRows.map((row) => {
          const id = String(row.id);
          const email = String(row.author_email || "");
          const clubRaw = String(row.club || "all");
          const club = (["arsenal", "chelsea", "tottenham", "all"].includes(clubRaw)
            ? clubRaw
            : "all") as CommunityThread["club"];
          return {
            id,
            club,
            desk: "General",
            title: String(row.title || ""),
            content: String(row.body || ""),
            authorName: String(row.author_name || "Member"),
            authorPicture: typeof row.author_avatar === "string" ? row.author_avatar : undefined,
            authorEmail: email,
            isAdmin: isAdminEmail(email),
            upvotes: typeof row.upvotes === "number" ? row.upvotes : 0,
            upvotedBy: upvotesByThread.get(id) || [],
            replies: repliesByThread.get(id) || [],
            createdAt: String(row.created_at || new Date().toISOString()),
            status: "published" as const,
          };
        });
      }
    } catch {
      // fallback below
    }
  }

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
  userId?: string | null;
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

  const supabase = createAdminSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("community_threads")
        .insert({
          club: params.club,
          title: cleanTitle,
          body: cleanContent || cleanTitle,
          user_id: params.userId || null,
          author_email: params.authorEmail,
          author_name: params.authorName,
          author_avatar: params.authorPicture || null,
          upvotes: 1,
          status: "visible",
        })
        .select("id, club, title, body, author_email, author_name, author_avatar, upvotes, status, created_at")
        .single();

      if (!error && data) {
        if (params.userId) {
          await supabase
            .from("community_upvotes")
            .upsert({ thread_id: data.id, user_id: params.userId }, { onConflict: "thread_id,user_id" });
        }
        threadCooldown.set(params.authorEmail, now);
        return {
          thread: {
            id: String(data.id),
            club: params.club,
            desk: sanitizeUserText(params.desk || "General", 40) || "General",
            title: String(data.title),
            content: String(data.body),
            authorName: String(data.author_name),
            authorPicture: typeof data.author_avatar === "string" ? data.author_avatar : undefined,
            authorEmail: String(data.author_email),
            isAdmin: params.isAdmin,
            upvotes: typeof data.upvotes === "number" ? data.upvotes : 1,
            upvotedBy: params.userId ? [params.userId] : [],
            replies: [],
            createdAt: String(data.created_at),
            status: "published",
          },
        };
      }
    } catch {
      // fallback below
    }
  }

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
  userId?: string | null;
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

  const supabase = createAdminSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("community_replies")
        .insert({
          thread_id: params.threadId,
          user_id: params.userId || null,
          author_email: params.authorEmail,
          author_name: params.authorName,
          author_avatar: params.authorPicture || null,
          body: cleanText,
          status: "visible",
        })
        .select("id, author_email, author_name, author_avatar, body, status, created_at")
        .single();
      if (!error && data) {
        return { reply: mapSupabaseReply(data as Record<string, unknown>) };
      }
    } catch {
      // fallback below
    }
  }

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
  userId?: string | null;
  userEmail: string;
}): Promise<{ upvotes: number; upvoted: boolean } | null> {
  const supabase = createAdminSupabaseClient();
  if (supabase && params.userId) {
    try {
      const { data: existing } = await supabase
        .from("community_upvotes")
        .select("thread_id")
        .eq("thread_id", params.threadId)
        .eq("user_id", params.userId)
        .maybeSingle();

      let upvoted = false;
      if (existing) {
        await supabase
          .from("community_upvotes")
          .delete()
          .eq("thread_id", params.threadId)
          .eq("user_id", params.userId);
        upvoted = false;
      } else {
        await supabase
          .from("community_upvotes")
          .insert({ thread_id: params.threadId, user_id: params.userId });
        upvoted = true;
      }

      const { count } = await supabase
        .from("community_upvotes")
        .select("*", { count: "exact", head: true })
        .eq("thread_id", params.threadId);

      const upvotes = typeof count === "number" ? count : 0;
      await supabase
        .from("community_threads")
        .update({ upvotes, updated_at: new Date().toISOString() })
        .eq("id", params.threadId);

      return { upvotes, upvoted };
    } catch {
      // fallback below
    }
  }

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
  const supabase = createAdminSupabaseClient();
  if (supabase) {
    try {
      if (!params.replyId) {
        const { data, error } = await supabase
          .from("community_threads")
          .update({ status: "deleted", updated_at: new Date().toISOString() })
          .eq("id", params.threadId)
          .select("id");
        if (!error) return Array.isArray(data) && data.length > 0;
      } else {
        const { data, error } = await supabase
          .from("community_replies")
          .update({ status: "deleted" })
          .eq("id", params.replyId)
          .eq("thread_id", params.threadId)
          .select("id");
        if (!error) return Array.isArray(data) && data.length > 0;
      }
    } catch {
      // fallback below
    }
  }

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
