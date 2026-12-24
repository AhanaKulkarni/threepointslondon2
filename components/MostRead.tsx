"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import EditorialGraphic from "@/components/EditorialGraphic";
import ImageCreditBadge from "@/components/ImageCreditBadge";
import { Article } from "@/lib/types";
import { formatPublishedRelative, getArticleUrl } from "@/lib/utils";

interface MostReadStory {
  id: string;
  rank: number;
  club: "arsenal" | "chelsea" | "tottenham" | "all";
  desk: string;
  title: string;
  slug: string;
  author: string;
  readTime: string;
  publishedDate?: string;
  imageUrl?: string;
  imageCredit?: string;
}

interface MostReadProps {
  initialArticles?: Article[];
  club?: "all" | "arsenal" | "chelsea" | "tottenham";
  defaultTab?: "all" | "arsenal" | "chelsea" | "tottenham";
}

export default function MostRead({
  initialArticles = [],
  club,
  defaultTab,
}: MostReadProps = {}) {
  const initial = club || defaultTab || "all";
  const [activeTab, setActiveTab] = useState<"all" | "chelsea" | "tottenham" | "arsenal">(initial);
  // Per requirement 5: Arsenal tab appears ONLY when user selects exclusive content/filter OR on Arsenal club desk
  const [exclusivesOnly, setExclusivesOnly] = useState<boolean>(initial === "arsenal");

  useEffect(() => {
    if (club) {
      setActiveTab(club);
      if (club === "arsenal") {
        setExclusivesOnly(true);
      }
    }
  }, [club]);

  const toggleExclusives = () => {
    if (!exclusivesOnly) {
      setExclusivesOnly(true);
      setActiveTab("arsenal"); // Display and activate Arsenal exclusives
    } else {
      setExclusivesOnly(false);
      setActiveTab(club || "all"); // Return to club or all
    }
  };

  const currentStories = useMemo<MostReadStory[]>(() => {
    const source = Array.isArray(initialArticles) ? initialArticles : [];
    let filtered = source;
    if (activeTab !== "all") {
      filtered = filtered.filter((a) => a.club === activeTab);
    }
    if (exclusivesOnly) {
      filtered = filtered.filter((a) => a.isExclusive);
    }
    return [...filtered]
      .sort((a, b) => {
        const viewsA = a.trackedViews ?? a.views ?? 0;
        const viewsB = b.trackedViews ?? b.views ?? 0;
        if (viewsB !== viewsA) return viewsB - viewsA;
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      })
      .slice(0, 4)
      .map((a, idx) => ({
        id: a.id || `mr-${idx}`,
        rank: idx + 1,
        club: a.club,
        desk: (a.subDesk || a.desk || "news").toUpperCase(),
        title: a.title,
        slug: a.slug,
        author: a.authorName,
        readTime: a.readTime,
        publishedDate: formatPublishedRelative(a.publishedAt),
        imageUrl: a.imageUrl,
        imageCredit: a.imageCredit,
      }));
  }, [initialArticles, activeTab, exclusivesOnly]);

  const getClubLineColor = (club: string) => {
    if (club === "arsenal") return "bg-[#E8192C]";
    if (club === "chelsea") return "bg-[#1C6BB0]";
    if (club === "tottenham") return "bg-[#24376B]";
    return "bg-[#1D2B45]";
  };

  const getClubLabel = (club: string) => {
    if (club === "all") return "ALL THREE DESKS";
    return club.toUpperCase();
  };

  return (
    <div className="w-full space-y-5">
      {/* Header with Title and Tabs (Increased title by >30%) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
        <div className="flex items-center gap-4 flex-1">
          <h2 className="font-display font-black text-base sm:text-lg lg:text-xl uppercase tracking-wider text-navy shrink-0">
            MOST READ
          </h2>
          <div className="h-[1px] bg-hairline flex-1 hidden sm:block"></div>
        </div>

        {/* Tab Pills & Exclusives Filter */}
        <div className="flex items-center gap-2 text-xs font-semibold overflow-x-auto whitespace-nowrap scrollbar-none pb-1 sm:pb-0">
          {/* If on a club desk page, surface that club's primary tab first */}
          {club && (
            <button
              onClick={() => setActiveTab(club)}
              className={`px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer capitalize ${
                activeTab === club
                  ? club === "arsenal"
                    ? "bg-[#E8192C] text-white font-black shadow-xs ring-2 ring-[#E8192C]/30"
                    : club === "chelsea"
                    ? "bg-[#1C6BB0] text-white font-bold shadow-xs"
                    : "bg-[#24376B] text-white font-bold shadow-xs"
                  : "bg-surface sm:bg-transparent text-muted hover:text-navy"
              }`}
            >
              {club}
            </button>
          )}

          <button
            onClick={() => {
              setActiveTab("all");
              setExclusivesOnly(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer ${
              activeTab === "all" && !exclusivesOnly
                ? "bg-[#1D2B45] text-white font-bold shadow-xs"
                : "bg-surface sm:bg-transparent text-muted hover:text-navy"
            }`}
          >
            All three
          </button>

          {club !== "chelsea" && (
            <button
              onClick={() => {
                setActiveTab("chelsea");
                setExclusivesOnly(false);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer ${
                activeTab === "chelsea" && !exclusivesOnly
                  ? "bg-[#1C6BB0] text-white font-bold shadow-xs"
                  : "bg-surface sm:bg-transparent text-muted hover:text-navy"
              }`}
            >
              Chelsea
            </button>
          )}

          {club !== "tottenham" && (
            <button
              onClick={() => {
                setActiveTab("tottenham");
                setExclusivesOnly(false);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer ${
                activeTab === "tottenham" && !exclusivesOnly
                  ? "bg-[#24376B] text-white font-bold shadow-xs"
                  : "bg-surface sm:bg-transparent text-muted hover:text-navy"
              }`}
            >
              Tottenham
            </button>
          )}

          {/* Requirement 5: Arsenal Tab displayed ONLY when user selects exclusive filter OR on Arsenal desk */}
          {club !== "arsenal" && exclusivesOnly && (
            <button
              onClick={() => setActiveTab("arsenal")}
              className={`px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer flex items-center gap-1.5 animate-in fade-in duration-200 ${
                activeTab === "arsenal"
                  ? "bg-[#E8192C] text-white font-black shadow-xs ring-2 ring-[#E8192C]/30"
                  : "bg-red-50 text-[#E8192C] hover:bg-red-100"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
              <span>Arsenal (Exclusives)</span>
            </button>
          )}

          {/* Exclusives Filter Toggle */}
          <button
            onClick={toggleExclusives}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
              exclusivesOnly
                ? "bg-[#CE3426] border-[#CE3426] text-white shadow-xs"
                : "border-[#CE3426]/50 text-[#CE3426] hover:bg-[#CE3426]/10"
            }`}
            title="Toggle Exclusive Arsenal & Club Investigations"
          >
            <span>{exclusivesOnly ? "✓" : "+"}</span>
            <span>EXCLUSIVES</span>
          </button>
        </div>
      </div>

      {/* ========================================================
          MOBILE VIEW: Enlarged Picture-Led Cards with Rounded Corners
         ======================================================== */}
      <div className="block md:hidden space-y-4">
        {currentStories.map((story) => (
          <Link
            key={`mobile-${story.id}`}
            href={getArticleUrl(story)}
            className="relative min-h-[250px] rounded-xl overflow-hidden border border-hairline/60 bg-slate-900 flex flex-col justify-end group cursor-pointer"
          >
            {story.imageUrl ? (
              <>
                <img
                  src={story.imageUrl}
                  alt={story.imageCredit || story.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                />
                <ImageCreditBadge credit={story.imageCredit} position="top-right" />
              </>
            ) : (
              <div className="absolute inset-0">
                <EditorialGraphic type="contour" />
              </div>
            )}

            {/* Refined Rank badge */}
            <div className="absolute top-2.5 left-2.5 w-7 h-7 bg-[#CE3426] text-white flex items-center justify-center font-display font-black text-xs rounded-md z-10">
              {story.rank}
            </div>

            <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0e1626]/95 via-[#0e1626]/65 to-transparent pointer-events-none" />

            <div className="relative z-10 p-4 flex flex-col justify-end pointer-events-none">
              <div className="flex items-center gap-1.5 mb-1.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                <span className={`w-3 h-[2px] ${getClubLineColor(story.club)}`}></span>
                <span className="text-[11px] font-black uppercase tracking-wider text-white">
                  {getClubLabel(story.club)} • {story.desk}
                </span>
              </div>

              <h3 className="font-display font-black text-base text-white group-hover:text-gray-100 transition-colors leading-snug mb-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] line-clamp-2">
                {story.title}
              </h3>

              <div className="text-[12px] text-gray-200 font-medium pt-2 border-t border-white/25 flex items-center justify-between drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                <span>{story.author}</span>
                <span className="underline underline-offset-2">{story.publishedDate}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ========================================================
          DESKTOP VIEW: Hero-style Full-Bleed 2x2 Editorial Cards
         ======================================================== */}
      <div className="hidden md:grid md:grid-cols-2 gap-5 lg:gap-6">
        {currentStories.map((story) => (
          <Link
            key={`desktop-${story.id}`}
            href={getArticleUrl(story)}
            className="relative min-h-[280px] lg:min-h-[320px] rounded-xl overflow-hidden border border-hairline/60 bg-slate-900 flex flex-col justify-end group cursor-pointer"
          >
            {story.imageUrl ? (
              <>
                <img
                  src={story.imageUrl}
                  alt={story.imageCredit || story.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                />
                <ImageCreditBadge credit={story.imageCredit} position="top-right" />
              </>
            ) : (
              <div className="absolute inset-0">
                <EditorialGraphic type="contour" />
              </div>
            )}

            {/* Red rank square badge */}
            <div className="absolute top-3 left-3 w-7 h-7 sm:w-8 sm:h-8 bg-[#CE3426] text-white flex items-center justify-center font-display font-black text-xs sm:text-sm rounded-md z-10">
              {story.rank}
            </div>

            <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0e1626]/95 via-[#0e1626]/65 to-transparent pointer-events-none" />

            <div className="relative z-10 p-5 flex flex-col justify-end pointer-events-none">
              <div className="flex items-center gap-2 mb-1.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                <span className={`w-3.5 h-[2px] ${getClubLineColor(story.club)}`}></span>
                <span className="text-[11px] sm:text-[12px] font-black uppercase tracking-wider text-white">
                  {getClubLabel(story.club)} • {story.desk}
                </span>
              </div>

              <h3 className="font-display font-black text-lg lg:text-xl text-white group-hover:text-gray-100 transition-colors leading-snug mb-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] line-clamp-2">
                {story.title}
              </h3>

              <div className="text-[12.5px] text-gray-200 font-medium pt-2.5 border-t border-white/25 flex items-center justify-between drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                <span>{story.author}</span>
                <span className="underline underline-offset-2">{story.publishedDate}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
