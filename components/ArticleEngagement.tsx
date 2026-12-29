"use client";

import React, { useEffect, useState } from "react";
import { ThumbsUp } from "lucide-react";

interface ArticleEngagementProps {
  slug: string;
  initialViews?: number;
  initialLikes?: number;
}

export default function ArticleEngagement({
  slug,
  initialViews = 0,
  initialLikes = 0,
}: ArticleEngagementProps) {
  const [views, setViews] = useState<number>(initialViews);
  const [likes, setLikes] = useState<number>(initialLikes);
  const [liked, setLiked] = useState<boolean>(false);
  const [toggling, setToggling] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/views/${encodeURIComponent(slug)}`, {
      method: "POST",
      credentials: "include",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.success) return;
        if (typeof data.views === "number") setViews(data.views);
        if (typeof data.likes === "number") setLikes(data.likes);
        if (typeof data.liked === "boolean") setLiked(data.liked);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [slug]);

  const handleToggleLike = async () => {
    if (toggling) return;
    setToggling(true);
    try {
      const res = await fetch(`/api/likes/${encodeURIComponent(slug)}`, {
        method: "POST",
        credentials: "include",
      });
      if (res.status === 401) {
        const target = typeof window !== "undefined" ? window.location.pathname + window.location.hash : "/";
        window.location.href = `/api/auth/google?redirectTo=${encodeURIComponent(target)}`;
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data?.success) {
          if (typeof data.likes === "number") setLikes(data.likes);
          if (typeof data.liked === "boolean") setLiked(data.liked);
          if (typeof data.views === "number") setViews(data.views);
        }
      }
    } catch {
      // ignore network error
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleToggleLike}
        disabled={toggling}
        aria-pressed={liked}
        className={`px-2.5 py-1.5 border rounded transition-colors flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${
          liked
            ? "bg-ember/10 border-ember text-ember"
            : "border-hairline hover:bg-surface hover:text-navy text-muted"
        }`}
        title={liked ? "Unlike article" : "Like article"}
      >
        <ThumbsUp className={`w-3.5 h-3.5 ${liked ? "fill-ember text-ember" : ""}`} />
        <span>{likes.toLocaleString()}</span>
      </button>
    </div>
  );
}
