"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageSquare, Reply, Send, Trash2 } from "lucide-react";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { formatPublishedRelative } from "@/lib/utils";

interface PublicComment {
  id: string;
  slug: string;
  parentId: string | null;
  authorName: string;
  authorPicture?: string;
  isAdmin: boolean;
  body: string;
  createdAt: string;
}

interface SessionUser {
  id: string;
  email: string;
  name: string;
  picture?: string;
  role: "admin" | "member";
}

export default function ArticleComments({ slug }: { slug: string }) {
  const pathname = usePathname() || "/";
  const [comments, setComments] = useState<PublicComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [oauthConfigured, setOauthConfigured] = useState(true);
  const [body, setBody] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cmtRes, authRes] = await Promise.all([
        fetch(`/api/comments/${encodeURIComponent(slug)}`),
        fetch("/api/auth/session", { credentials: "include" }),
      ]);
      if (!cmtRes.ok) throw new Error("Failed to load comments");
      const cmtJson = await cmtRes.json();
      setComments(Array.isArray(cmtJson.comments) ? cmtJson.comments : []);

      if (authRes.ok) {
        const authJson = await authRes.json();
        setUser(authJson.authenticated ? authJson.user : null);
        setOauthConfigured(authJson.oauthConfigured !== false);
      }
    } catch {
      setError("Unable to load comments right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent, parentId: string | null = null) => {
    e.preventDefault();
    const text = (parentId ? replyBody : body).trim();
    if (!text || submitting) return;

    setSubmitting(true);
    setStatusMessage(null);
    setError(null);

    try {
      const res = await fetch(`/api/comments/${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ body: text, parentId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Could not post comment.");
        return;
      }
      setComments((prev) => [...prev, json.comment]);
      if (parentId) {
        setReplyBody("");
        setReplyToId(null);
      } else {
        setBody("");
      }
      setStatusMessage("Comment published.");
    } catch {
      setError("Network error while posting comment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleModerateDelete = async (commentId: string) => {
    try {
      const res = await fetch(
        `/api/comments/${encodeURIComponent(slug)}?commentId=${encodeURIComponent(commentId)}`,
        { method: "DELETE", credentials: "include" }
      );
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId && c.parentId !== commentId));
      }
    } catch {
      // ignore
    }
  };

  const topLevel = comments.filter((c) => !c.parentId);
  const repliesByParent = new Map<string, PublicComment[]>();
  for (const c of comments) {
    if (c.parentId) {
      repliesByParent.set(c.parentId, [...(repliesByParent.get(c.parentId) || []), c]);
    }
  }

  return (
    <section id="article-comments" className="my-10 border-t border-hairline pt-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="w-4 h-4 text-navy" />
          <h3 className="font-display font-black text-sm sm:text-base uppercase tracking-wider text-navy">
            Comments ({comments.length})
          </h3>
        </div>
        {user && (
          <span className="text-xs text-muted font-medium">
            Signed in as <strong className="text-navy">{user.name}</strong>
          </span>
        )}
      </div>

      {/* Composer or Official Google Sign-In CTA */}
      {user ? (
        <form onSubmit={(e) => handleSubmit(e, null)} className="space-y-2.5">
          <div className="flex items-center gap-2.5">
            {user.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                className="w-7 h-7 rounded-full object-cover border border-hairline"
              />
            ) : (
              <span className="w-7 h-7 rounded-full bg-navy text-white text-[10px] font-black flex items-center justify-center">
                {user.name.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-xs font-semibold text-navy">{user.name}</span>
          </div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={1500}
            placeholder="Add your perspective to the discussion..."
            className="w-full bg-surface border border-hairline rounded-lg p-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-navy"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-muted">
              {statusMessage ? (
                <span className="text-green-700 font-semibold">{statusMessage}</span>
              ) : (
                "Comments are public and moderated."
              )}
            </span>
            <button
              type="submit"
              disabled={submitting || body.trim().length < 2}
              className="inline-flex items-center gap-1.5 bg-navy hover:bg-indigo disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? "Posting..." : "Post Comment"}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 sm:p-5 bg-surface border border-hairline rounded-lg flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-xs sm:text-sm font-bold text-navy">
              Sign in to comment
            </p>
            <p className="text-xs text-muted">
              Reading is always free. Sign in with Google to join the discussion.
            </p>
          </div>
          {oauthConfigured ? (
            <GoogleSignInButton
              redirectTo={`${pathname}#article-comments`}
              ariaLabel="Sign in with Google to comment"
            />
          ) : (
            <span className="text-xs font-semibold text-muted">
              Google Sign-In is temporarily unavailable.
            </span>
          )}
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-xs text-muted py-4">Loading comments...</div>
      ) : topLevel.length === 0 ? (
        <div className="text-xs sm:text-sm text-muted py-4 border border-dashed border-hairline rounded-lg px-4">
          No comments yet. Be the first to start the discussion.
        </div>
      ) : (
        <div className="space-y-4">
          {topLevel.map((cmt) => {
            const replies = repliesByParent.get(cmt.id) || [];
            return (
              <div key={cmt.id} className="border border-hairline rounded-lg p-4 bg-white space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {cmt.authorPicture ? (
                      <img
                        src={cmt.authorPicture}
                        alt={cmt.authorName}
                        className="w-7 h-7 rounded-full object-cover"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-navy text-white text-[10px] font-black flex items-center justify-center">
                        {cmt.authorName.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-navy">{cmt.authorName}</span>
                        {cmt.isAdmin && (
                          <span className="text-[9px] font-black uppercase bg-ember text-white px-1.5 py-0.5 rounded-xs">
                            EDITOR
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-muted">
                        {formatPublishedRelative(cmt.createdAt)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {user && (
                      <button
                        type="button"
                        onClick={() => setReplyToId(replyToId === cmt.id ? null : cmt.id)}
                        className="text-[11px] font-semibold text-muted hover:text-navy inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Reply className="w-3 h-3" />
                        <span>Reply</span>
                      </button>
                    )}
                    {user?.role === "admin" && (
                      <button
                        type="button"
                        onClick={() => handleModerateDelete(cmt.id)}
                        className="text-[11px] font-semibold text-red-600 hover:text-red-800 inline-flex items-center gap-1 cursor-pointer"
                        title="Remove comment"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-line">
                  {cmt.body}
                </p>

                {replies.length > 0 && (
                  <div className="pl-4 border-l-2 border-hairline space-y-2.5 pt-1">
                    {replies.map((rep) => (
                      <div key={rep.id} className="bg-surface rounded-md p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-navy">{rep.authorName}</span>
                            {rep.isAdmin && (
                              <span className="text-[9px] font-black uppercase bg-ember text-white px-1.5 py-0.5 rounded-xs">
                                EDITOR
                              </span>
                            )}
                            <span className="text-[11px] text-muted">
                              {formatPublishedRelative(rep.createdAt)}
                            </span>
                          </div>
                          {user?.role === "admin" && (
                            <button
                              type="button"
                              onClick={() => handleModerateDelete(rep.id)}
                              className="text-[11px] text-red-600 hover:text-red-800 cursor-pointer"
                              title="Remove reply"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-ink leading-relaxed whitespace-pre-line">
                          {rep.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {replyToId === cmt.id && user && (
                  <form onSubmit={(e) => handleSubmit(e, cmt.id)} className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder={`Reply to ${cmt.authorName}...`}
                      className="flex-1 bg-surface border border-hairline rounded px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-navy"
                    />
                    <button
                      type="submit"
                      disabled={submitting || replyBody.trim().length < 2}
                      className="bg-navy hover:bg-indigo text-white text-xs font-bold px-3 py-1.5 rounded cursor-pointer"
                    >
                      Reply
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
