"use client";

import React, { useEffect, useState } from "react";
import {
  MessageSquare,
  CheckCircle,
  EyeOff,
  Trash2,
  Reply,
  RefreshCw,
  Send,
  RotateCcw,
} from "lucide-react";

interface AdminComment {
  id: string;
  article_slug: string;
  parent_id: string | null;
  author_email: string;
  author_name: string;
  author_avatar?: string | null;
  body: string;
  status: "visible" | "hidden" | "deleted";
  created_at: string;
}

interface CommentsModerationPanelProps {
  onNotify: (msg: string) => void;
}

export default function CommentsModerationPanel({ onNotify }: CommentsModerationPanelProps) {
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [filter, setFilter] = useState<"all" | "visible" | "hidden" | "deleted">("all");
  const [loading, setLoading] = useState(true);
  const [storageMode, setStorageMode] = useState<string>("supabase");
  const [error, setError] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadComments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/comments?status=${filter}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to load comments.");
        return;
      }
      setStorageMode(data.storageMode || "supabase");
      setComments(Array.isArray(data.comments) ? data.comments : []);
    } catch {
      setError("Network error while loading comments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComments();
  }, [filter]);

  const handleModerate = async (commentId: string, status: "visible" | "hidden" | "deleted") => {
    try {
      const res = await fetch("/api/admin/comments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ commentId, status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Moderation update failed.");
        return;
      }
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, status } : c))
      );
      onNotify(
        status === "visible"
          ? "Comment approved & visible."
          : status === "hidden"
            ? "Comment hidden from public."
            : "Comment removed."
      );
    } catch {
      setError("Network error while updating comment.");
    }
  };

  const handleReply = async (e: React.FormEvent, comment: AdminComment) => {
    e.preventDefault();
    if (!replyText.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          articleSlug: comment.article_slug,
          parentId: comment.parent_id || comment.id,
          body: replyText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not post editorial reply.");
        return;
      }
      setComments((prev) => [data.comment, ...prev]);
      setReplyText("");
      setReplyingTo(null);
      onNotify("Editorial reply published!");
    } catch {
      setError("Network error while replying.");
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status: AdminComment["status"]) => {
    if (status === "visible")
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (status === "hidden")
      return "bg-amber-50 text-amber-800 border-amber-200";
    return "bg-red-50 text-red-700 border-red-200";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-black text-xl text-navy flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-ember" />
            Comments &amp; Replies Moderation
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Review reader comments, hide or remove inappropriate content, and reply as Three Points London.
            {storageMode === "unconfigured" && (
              <span className="text-amber-700 font-semibold ml-1">
                (Supabase service role key not configured.)
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={loadComments}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-hairline rounded-md text-xs font-bold text-navy hover:bg-surface cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: "All" },
            { key: "visible", label: "Published" },
            { key: "hidden", label: "Hidden" },
            { key: "deleted", label: "Removed" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              filter === tab.key
                ? "bg-navy text-white"
                : "bg-surface text-muted hover:text-navy"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-muted">Loading comments...</div>
      ) : comments.length === 0 ? (
        <div className="py-12 text-center bg-surface border border-dashed border-hairline rounded-xl text-sm text-muted">
          No comments found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div
              key={c.id}
              className="bg-white border border-hairline rounded-xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-navy">{c.author_name}</span>
                    <span className="text-xs text-muted">{c.author_email}</span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${statusBadge(
                        c.status
                      )}`}
                    >
                      {c.status === "visible" ? "Published" : c.status === "hidden" ? "Hidden" : "Removed"}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted">
                    Article: <strong className="text-navy">{c.article_slug}</strong> ·{" "}
                    {new Date(c.created_at).toLocaleString()}
                    {c.parent_id && <span className="ml-2 text-indigo font-semibold">↳ Reply</span>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {c.status !== "visible" && (
                    <button
                      type="button"
                      onClick={() => handleModerate(c.id, "visible")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-md text-[11px] font-bold cursor-pointer"
                    >
                      {c.status === "deleted" ? (
                        <RotateCcw className="w-3 h-3" />
                      ) : (
                        <CheckCircle className="w-3 h-3" />
                      )}
                      {c.status === "deleted" ? "Restore" : "Approve"}
                    </button>
                  )}
                  {c.status === "visible" && (
                    <button
                      type="button"
                      onClick={() => handleModerate(c.id, "hidden")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-md text-[11px] font-bold cursor-pointer"
                    >
                      <EyeOff className="w-3 h-3" />
                      Hide
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReplyingTo(replyingTo === c.id ? null : c.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-surface hover:bg-gray-200 text-navy border border-hairline rounded-md text-[11px] font-bold cursor-pointer"
                  >
                    <Reply className="w-3 h-3" />
                    Reply
                  </button>
                  {c.status !== "deleted" && (
                    <button
                      type="button"
                      onClick={() => handleModerate(c.id, "deleted")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-md text-[11px] font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <p className="text-sm text-ink leading-relaxed whitespace-pre-line bg-surface/60 rounded-lg p-3">
                {c.body}
              </p>

              {replyingTo === c.id && (
                <form onSubmit={(e) => handleReply(e, c)} className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply as Three Points London..."
                    className="flex-1 bg-surface border border-hairline rounded-md px-3 py-2 text-xs text-ink focus:outline-none focus:border-navy"
                  />
                  <button
                    type="submit"
                    disabled={submitting || replyText.trim().length < 2}
                    className="inline-flex items-center justify-center gap-1.5 bg-navy hover:bg-indigo text-white text-xs font-bold px-4 py-2 rounded-md disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    {submitting ? "Sending..." : "Post Editorial Reply"}
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
