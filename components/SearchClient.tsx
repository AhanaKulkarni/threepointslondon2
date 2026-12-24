"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { Search as SearchIcon, ArrowRight } from "lucide-react";
import { Article } from "@/lib/types";
import { getArticleUrl, getClubTextClass } from "@/lib/utils";

interface SearchClientProps {
  articles: Article[];
  initialQuery?: string;
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export default function SearchClient({
  articles,
  initialQuery = "",
}: SearchClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<"all" | "arsenal" | "chelsea" | "tottenham">("all");
  const [, startTransition] = useTransition();

  const handleQueryChange = (val: string) => {
    startTransition(() => {
      setQuery(val);
    });
  };

  const results = articles.filter((a) => {
    const q = query.trim().toLowerCase();
    const matchesFilter = filter === "all" || a.club === filter;
    if (!matchesFilter) return false;
    if (!q) return true;

    const plainBody = stripHtml(a.body || "").toLowerCase();
    const tagNames = (a.tags || []).map((t) => t.name.toLowerCase()).join(" ");

    return (
      a.title.toLowerCase().includes(q) ||
      (a.excerpt || "").toLowerCase().includes(q) ||
      plainBody.includes(q) ||
      a.club.toLowerCase().includes(q) ||
      a.desk.toLowerCase().includes(q) ||
      (a.subDesk && a.subDesk.toLowerCase().includes(q)) ||
      a.authorName.toLowerCase().includes(q) ||
      tagNames.includes(q)
    );
  });

  return (
    <div className="max-w-[1050px] mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display font-black text-2xl sm:text-3xl lg:text-4xl text-navy uppercase">
          Search Three Points London
        </h1>
      </div>

      {/* Search Input Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy pointer-events-none">
            <SearchIcon className="w-5 h-5 text-[#1D2B45]" strokeWidth={2.5} />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search headlines, clubs, tactics, transfers, writers..."
            className="w-full bg-surface border border-hairline pl-11 pr-4 py-3 text-sm rounded-xs font-semibold text-navy placeholder:text-gray-400 focus:outline-none focus:border-indigo transition-colors"
          />
        </div>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 bg-[#1D2B45] hover:bg-indigo text-white px-6 py-3 text-xs font-bold rounded-xs transition-colors cursor-pointer shrink-0"
        >
          <SearchIcon className="w-4 h-4 text-white" strokeWidth={2.5} />
          <span>Search Newsroom</span>
        </button>
      </div>

      {/* Filter chips (Arsenal, Chelsea, Tottenham only — no Data filter) */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-hairline mb-6 text-xs font-bold">
        <span className="text-muted mr-2 font-semibold">
          {results.length} result{results.length === 1 ? "" : "s"}
        </span>
        {(["all", "arsenal", "chelsea", "tottenham"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-xs uppercase text-[11px] font-black tracking-wider transition-colors cursor-pointer ${
              filter === f
                ? "bg-[#1D2B45] text-white"
                : "bg-surface text-muted hover:text-navy hover:bg-gray-200"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Search Results */}
      <div className="divide-y divide-hairline">
        {results.map((item) => (
          <div key={item.id || item.slug} className="py-5 group">
            <div className="flex items-center gap-2 mb-1.5 text-[10px] font-extrabold uppercase tracking-wider">
              <span className={getClubTextClass(item.club)}>{item.club}</span>
              <span className="text-muted">•</span>
              <span className="text-muted">{item.subDesk || item.desk}</span>
            </div>
            <Link href={getArticleUrl(item)}>
              <h3 className="font-headline font-bold text-base sm:text-lg text-navy group-hover:text-indigo transition-colors mb-1.5 leading-snug">
                {item.title}
              </h3>
            </Link>
            <p className="text-xs sm:text-sm text-[#555] leading-relaxed font-body mb-2 line-clamp-2">
              {item.excerpt}
            </p>
            <Link
              href={getArticleUrl(item)}
              className="text-xs font-bold text-indigo group-hover:text-ember inline-flex items-center gap-1 transition-colors"
            >
              <span>Read Article</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ))}

        {results.length === 0 && (
          <div className="py-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-[#1D2B45]">
              <SearchIcon className="w-6 h-6" strokeWidth={2} />
            </div>
            <h3 className="font-headline font-bold text-base text-navy">
              No matching pieces found
            </h3>
            <p className="text-xs text-muted max-w-sm mx-auto">
              We couldn&apos;t find any articles matching &ldquo;{query}&rdquo;. Try searching for a club, player, or topic.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
