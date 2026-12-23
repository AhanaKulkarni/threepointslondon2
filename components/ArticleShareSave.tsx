"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Check, Share2 } from "lucide-react";

interface ArticleShareSaveProps {
  slug: string;
  title: string;
}

const SAVED_STORAGE_KEY = "tpl_saved_articles";

function readSavedSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string") : [];
  } catch {
    return [];
  }
}

export default function ArticleShareSave({ slug, title }: ArticleShareSaveProps) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(readSavedSlugs().includes(slug));
  }, [slug]);

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = window.location.href;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement("input");
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  };

  const handleToggleSave = () => {
    if (typeof window === "undefined") return;
    const current = readSavedSlugs();
    const exists = current.includes(slug);
    const next = exists ? current.filter((s) => s !== slug) : [...current, slug];
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    setSaved(!exists);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleShare}
        className={`p-2 border rounded transition-colors flex items-center gap-1 cursor-pointer ${
          copied
            ? "border-navy bg-surface text-navy"
            : "border-hairline hover:bg-surface hover:text-navy"
        }`}
        title="Share this piece"
        aria-label="Share this piece"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Share2 className="w-3.5 h-3.5" />}
        <span className="font-semibold text-[11px]">{copied ? "Copied" : "Share"}</span>
      </button>
      <button
        type="button"
        onClick={handleToggleSave}
        aria-pressed={saved}
        className={`p-2 border rounded transition-colors flex items-center gap-1 cursor-pointer ${
          saved
            ? "border-navy bg-surface text-navy"
            : "border-hairline hover:bg-surface hover:text-navy"
        }`}
        title={saved ? "Remove from saved articles" : "Save article"}
        aria-label={saved ? "Saved" : "Save"}
      >
        <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-navy text-navy" : ""}`} />
        <span className="font-semibold text-[11px]">{saved ? "Saved" : "Save"}</span>
      </button>
    </>
  );
}
