"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import EditorialGraphic from "@/components/EditorialGraphic";
import ImageCreditBadge from "@/components/ImageCreditBadge";
import { Article } from "@/lib/types";
import { formatDate } from "@/lib/utils";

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
        publishedDate: formatDate(a.publishedAt),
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
          <div
            key={`mobile-${story.id}`}
            className="bg-white border border-hairline/80 rounded-xl p-4 shadow-[0_1px_4px_rgba(15,23,42,0.06)] group"
          >
            {/* Picture-Led Mobile Image with Subtle Shadow and Red Rank Badge */}
            <Link
              href={`/article/${story.slug}`}
              className="block relative aspect-[16/10] w-full rounded-lg overflow-hidden mb-3 shadow-[0_1px_4px_rgba(15,23,42,0.06)] border border-hairline/60 bg-slate-100 group/img cursor-pointer"
              title={story.title}
            >
              {story.imageUrl ? (
                <>
                  <img
                    src={story.imageUrl}
                    alt={story.imageCredit || story.title}
                    className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                  />
                  <ImageCreditBadge credit={story.imageCredit} />
                </>
              ) : (
                <EditorialGraphic type="contour" />
              )}
              {/* Refined Rank badge */}
              <div className="absolute top-2.5 left-2.5 w-7 h-7 bg-[#CE3426] text-white flex items-center justify-center font-display font-black text-xs rounded-md shadow-xs z-10">
                {story.rank}
              </div>
            </Link>

            <div className="flex items-center gap-1.5 mb-1.5">
              <span className={`w-3 h-[2px] ${getClubLineColor(story.club)}`}></span>
              <span className="text-[10px] font-black uppercase tracking-wider text-muted">
                {getClubLabel(story.club)} • {story.desk}
              </span>
            </div>

            <Link
              href={`/article/${story.slug}`}
              className="font-headline font-bold text-base text-ink group-hover:text-indigo transition-colors leading-snug block mb-2"
            >
              {story.title}
            </Link>

            {/* Clickable Date/Timestamp with 20% increased Author & Read Time */}
            <div className="text-[13.5px] text-muted font-medium pt-2 border-t border-hairline/60 flex items-center justify-between">
              <span>{story.author}</span>
              <Link
                href={`/article/${story.slug}`}
                className="hover:text-indigo font-semibold underline underline-offset-2 transition-colors cursor-pointer"
                title="View story published date and details"
              >
                {story.publishedDate || "Yesterday"} · {story.readTime}
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* ========================================================
          DESKTOP VIEW: Enlarged 2x2 Cards with Consistent Rounded Corners
         ======================================================== */}
      <div className="hidden md:grid md:grid-cols-2 gap-5 lg:gap-6">
        {currentStories.map((story) => (
          <div
            key={`desktop-${story.id}`}
            className="bg-white border border-hairline rounded-xl p-4 sm:p-5 shadow-[0_1px_4px_rgba(15,23,42,0.06)] hover:shadow-[0_2px_8px_rgba(15,23,42,0.08)] hover:border-gray-300 transition-all group flex flex-col justify-between"
          >
            <div>
              {/* Picture-led Photo with Subtle Shadow and Red rank square badge */}
              <Link
                href={`/article/${story.slug}`}
                className="block relative aspect-[16/10] w-full rounded-lg overflow-hidden mb-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.06)] border border-hairline/60 bg-slate-100 group/img cursor-pointer"
                title={story.title}
              >
                {story.imageUrl ? (
                  <>
                    <img
                      src={story.imageUrl}
                      alt={story.imageCredit || story.title}
                      className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                    />
                    <ImageCreditBadge credit={story.imageCredit} />
                  </>
                ) : (
                  <EditorialGraphic type="contour" />
                )}
                {/* Red rank square badge */}
                <div className="absolute top-2.5 left-2.5 w-7 h-7 sm:w-8 sm:h-8 bg-[#CE3426] text-white flex items-center justify-center font-display font-black text-xs sm:text-sm rounded-md shadow-xs z-10">
                  {story.rank}
                </div>
              </Link>

              {/* Eyebrow with colored rule */}
              <div className="flex items-center gap-2 mb-2">
                <span className={`w-3.5 h-[2px] ${getClubLineColor(story.club)}`}></span>
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-muted">
                  {getClubLabel(story.club)} • {story.desk}
                </span>
              </div>

              {/* Title: enlarged for superior readability */}
              <Link
                href={`/article/${story.slug}`}
                className="font-headline font-bold text-base sm:text-lg lg:text-[18px] xl:text-[19px] text-ink group-hover:text-indigo transition-colors leading-snug block mb-2"
              >
                {story.title}
              </Link>
            </div>

            {/* Clickable Date and Author Byline with 20% increased Author & Read Time */}
            <div className="text-[14.5px] text-muted font-medium pt-3 border-t border-hairline/60 flex items-center justify-between mt-2">
              <span>{story.author}</span>
              <Link
                href={`/article/${story.slug}`}
                className="hover:text-indigo font-semibold underline underline-offset-2 transition-colors cursor-pointer"
                title="View story published date and details"
              >
                {story.publishedDate || "Yesterday"} · {story.readTime}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
