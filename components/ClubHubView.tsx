"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Article, ClubStandings } from "@/lib/types";
import AdSlot from "@/components/AdSlot";
import EditorialGraphic from "@/components/EditorialGraphic";
import MostRead from "@/components/MostRead";
import LiveMatchDesk from "@/components/LiveMatchDesk";

interface ClubHubViewProps {
  club: "arsenal" | "chelsea" | "tottenham";
  clubTitle: string;
  tagline: string;
  themeColor?: string;
  borderColor?: string;
  standings?: ClubStandings;
  articles?: Article[];
  initialDesk?: string;
}

export default function ClubHubView({
  club,
  clubTitle,
  tagline,
  standings,
  articles = [],
  initialDesk,
}: ClubHubViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const deskFromQuery = searchParams.get("desk");
  const effectiveInitial = (deskFromQuery || initialDesk || "all").toLowerCase();

  const [activeFilter, setActiveFilter] = useState<string>(effectiveInitial);
  const [exclusivesOnly, setExclusivesOnly] = useState<boolean>(false);

  useEffect(() => {
    const updated = (searchParams.get("desk") || initialDesk || "all").toLowerCase();
    setActiveFilter(updated);
  }, [searchParams, initialDesk]);

  const handleTabClick = (key: string) => {
    setActiveFilter(key);
    setExclusivesOnly(false);
    if (key === "all") {
      router.push(`/${club}`);
    } else {
      router.push(`/${club}/${key}`);
    }
  };

  const clubNameCapitalized = club.charAt(0).toUpperCase() + club.slice(1);

  // Filter articles based on active tab and exclusives
  let displayedArticles = [...articles];
  if (activeFilter !== "all") {
    displayedArticles = displayedArticles.filter(
      (a) =>
        a.desk?.toLowerCase() === activeFilter.toLowerCase() ||
        a.subDesk?.toLowerCase() === activeFilter.toLowerCase()
    );
  }
  if (exclusivesOnly) {
    displayedArticles = displayedArticles.filter((a) => a.isExclusive);
  }

  // Pin the curated Arsenal lead only when no newer WordPress article is available
  const hasWordPressArticle = displayedArticles.some((a) => a.id.startsWith("wp-"));
  if (club === "arsenal" && !hasWordPressArticle && !exclusivesOnly && activeFilter === "all") {
    const leadIndex = displayedArticles.findIndex(
      (a) => a.slug === "the-press-is-working-the-rest-defence-is-not"
    );
    if (leadIndex > 0) {
      const lead = displayedArticles[leadIndex];
      displayedArticles = [
        lead,
        ...displayedArticles.slice(0, leadIndex),
        ...displayedArticles.slice(leadIndex + 1),
      ];
    }
  }

  const leadArticle = displayedArticles[0];
  const secondaryArticles = displayedArticles.slice(1, 4);
  const moreArticles = displayedArticles.slice(4);

  return (
    <div className="w-full">
      {/* ========================================================
          1. TOP BLUE STRIP (#1D2B45):
             Club Title, Switcher, Centered Live Rankings & Scoreline,
             Recent Results & Upcoming Fixtures, and Desk Filter Tabs
         ======================================================== */}
      <div className="bg-[#1D2B45] text-white pt-6 sm:pt-8 pb-0 px-4 sm:px-6 md:px-8 lg:px-10 border-b border-[#2B3C5C]">
        <div className="w-full max-w-[1720px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pb-6">
          {/* LEFT: Desk Title, Club Switcher, Tagline (4 cols) */}
          <div className="lg:col-span-4 space-y-2.5 flex flex-col justify-center">
            {/* Club Switcher Navigation Pills */}
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 text-xs font-bold">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 font-mono">
                DESK:
              </span>
              <Link
                href="/arsenal"
                className={`shrink-0 px-2.5 sm:px-3 py-1 rounded-md transition-colors text-xs font-black uppercase tracking-wider ${
                  club === "arsenal"
                    ? "bg-[#E8192C] text-white shadow-xs"
                    : "bg-[#142036] text-gray-300 hover:text-white border border-[#273859]"
                }`}
              >
                Arsenal
              </Link>
              <Link
                href="/chelsea"
                className={`shrink-0 px-2.5 sm:px-3 py-1 rounded-md transition-colors text-xs font-black uppercase tracking-wider ${
                  club === "chelsea"
                    ? "bg-[#1C6BB0] text-white shadow-xs"
                    : "bg-[#142036] text-gray-300 hover:text-white border border-[#273859]"
                }`}
              >
                Chelsea
              </Link>
              <Link
                href="/tottenham"
                className={`shrink-0 px-2.5 sm:px-3 py-1 rounded-md transition-colors text-xs font-black uppercase tracking-wider ${
                  club === "tottenham"
                    ? "bg-[#24376B] text-white border border-[#3B82F6] shadow-xs"
                    : "bg-[#142036] text-gray-300 hover:text-white border border-[#273859]"
                }`}
              >
                Tottenham
              </Link>
            </div>

            <div>
              <h1 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight mb-1">
                The <span className="font-black text-white">{clubNameCapitalized}</span> Desk
              </h1>
              <p className="text-xs text-gray-300 font-normal leading-relaxed">
                {tagline ||
                  `Tactics, data, recruitment, and academy reporting for ${clubNameCapitalized}.`}
              </p>
            </div>
          </div>

          {/* CENTER: Position & Points in Center + Live In-Game Match Scoreline (4 cols) */}
          <div className="lg:col-span-4 bg-[#142036]/80 border border-[#273859] rounded-xl grid grid-rows-2 h-[106px] sm:h-[114px] text-center shadow-xs overflow-hidden">
            {/* Top Half: Position and Points centered - Clearly visible and prominent */}
            <div className="h-full flex items-center justify-center gap-6 px-3">
              <div className="text-center">
                <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase text-gray-300 tracking-wider block leading-none mb-1">
                  POSITION
                </span>
                <span className="font-display font-black text-base sm:text-lg lg:text-xl text-white leading-none">
                  {standings?.position || "—"}
                </span>
              </div>
              <div className="w-[1px] h-6 bg-[#273859]"></div>
              <div className="text-center">
                <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase text-gray-300 tracking-wider block leading-none mb-1">
                  POINTS
                </span>
                <span className="font-display font-black text-base sm:text-lg lg:text-xl text-white leading-none">
                  {standings?.points ?? "—"}
                </span>
              </div>
            </div>

            {/* Bottom Half: In-Game Live Match Scoreline or Match Status */}
            <div className="h-full border-t border-[#273859] flex items-center justify-center gap-2 px-3">
              {standings?.liveMatch ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></span>
                  <span className="bg-[#10B981] text-white text-[9px] font-black uppercase px-1.5 py-0.5 rounded-xs tracking-wider">
                    {standings.liveMatch.statusShort || "LIVE"} {standings.liveMatch.minute}
                  </span>
                  <span className="font-display font-black text-xs sm:text-sm text-white tracking-tight truncate">
                    {standings.liveMatch.homeTeam} {standings.liveMatch.homeScore} – {standings.liveMatch.awayScore} {standings.liveMatch.awayTeam}
                  </span>
                </>
              ) : (
                <span className="text-[11px] font-mono font-semibold text-gray-300 truncate">
                  {standings?.source === "unavailable"
                    ? "Live match data unavailable"
                    : "No live match in progress"}
                </span>
              )}
            </div>
          </div>

          {/* RIGHT: Recent Results & Upcoming Fixtures (4 cols - Enlarged size) */}
          <div className="lg:col-span-4 bg-[#142036]/60 border border-[#273859] rounded-xl grid grid-rows-2 h-[106px] sm:h-[114px] text-xs shadow-xs overflow-hidden">
            {/* Top Half: Last Result & Form */}
            <div className="h-full flex items-center justify-between gap-3 px-3.5 sm:px-4">
              <div>
                <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase text-gray-300 block leading-none mb-1">
                  LAST MATCH:
                </span>
                <span className="font-bold text-white text-xs sm:text-sm leading-none">
                  {standings?.lastMatch
                    ? `${standings.lastMatch.score} vs ${standings.lastMatch.opponent}`
                    : "No recent result"}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {(standings?.recentResults || []).slice(0, 5).map((r, i) => (
                  <span
                    key={i}
                    className={`w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-xs flex items-center justify-center text-[10px] sm:text-[11px] font-black ${
                      r.result === "W"
                        ? "bg-[#10B981] text-white shadow-xs"
                        : r.result === "L"
                        ? "bg-[#CE3426] text-white shadow-xs"
                        : "bg-gray-400 text-white shadow-xs"
                    }`}
                    title={`${r.opponent} (${r.score})`}
                  >
                    {r.result}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Half: Upcoming Fixture with exact 50% middle line & UK local time */}
            <div className="h-full border-t border-[#273859] flex items-center justify-between gap-3 px-3.5 sm:px-4">
              <div>
                <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase text-gray-300 block leading-none mb-1">
                  NEXT FIXTURE:
                </span>
                <span className="font-bold text-white text-xs sm:text-sm leading-none">
                  {standings?.nextMatch ? `vs ${standings.nextMatch.opponent}` : "TBC"}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] sm:text-xs text-gray-200 font-bold block leading-tight">
                  <Link href={`/${club}/matchday`} className="hover:text-white underline underline-offset-2 transition-colors cursor-pointer">
                    {standings?.nextMatch?.date || "Schedule TBC"}
                  </Link>
                </span>
                <span className="text-[9px] text-gray-400 block leading-tight mt-0.5">
                  {standings?.nextMatch?.venue || "—"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Tab Bar inside the Dark Banner */}
        <div className="flex flex-wrap items-center justify-between border-t border-[#2B3C5C] pt-3 pb-3 gap-3">
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none text-xs font-semibold">
            {[
              { key: "all", label: "All" },
              { key: "news", label: "News" },
              { key: "transfers", label: "Transfers" },
              { key: "matchday", label: "Matchday" },
              { key: "features", label: "Features" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => handleTabClick(tab.key)}
                className={`px-3.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                  activeFilter === tab.key
                    ? "bg-white text-navy font-bold shadow-xs"
                    : "text-gray-300 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>

      {/* ========================================================
          2. MAIN CONTENT (Padding container)
         ======================================================== */}
      <div className="w-full max-w-[1720px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-8 space-y-8">
        {displayedArticles.length === 0 ? (
          <div className="py-16 text-center text-muted font-body">
            <p className="text-sm">No articles found matching this filter.</p>
            <button
              onClick={() => {
                setActiveFilter("all");
                setExclusivesOnly(false);
              }}
              className="mt-4 px-4 py-2 bg-navy text-white text-xs font-bold rounded-md"
            >
              Reset filters
            </button>
          </div>
        ) : (
          /* Split Grid: Left Main Stream (8 cols) + Right Sticky Rail (4 cols) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Main 8-Column Area */}
            <div className="lg:col-span-8 space-y-8">
              {/* Lead Story: Relevant Photography / Graphic + Typography */}
              {leadArticle && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <Link
                    href={`/article/${leadArticle.slug}`}
                    className="md:col-span-6 aspect-[16/10] w-full rounded-xl overflow-hidden block relative bg-slate-100 group shadow-md"
                  >
                    {leadArticle.imageUrl ? (
                      <img
                        src={leadArticle.imageUrl}
                        alt={leadArticle.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <EditorialGraphic type="contour" label="1600 × 900" />
                    )}
                  </Link>
                  <div className="md:col-span-6">
                    <div className="flex items-center gap-2 mb-2">
                      {leadArticle.isExclusive && (
                        <span className="bg-[#CE3426] text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider text-[8.5px]">
                          EXCLUSIVE
                        </span>
                      )}
                      <span className="text-[10px] font-black uppercase tracking-wider text-muted">
                        {leadArticle.subDesk || leadArticle.desk?.toUpperCase()}
                      </span>
                    </div>
                    <Link
                      href={`/article/${leadArticle.slug}`}
                      className="font-display font-black text-xl sm:text-2xl text-ink hover:text-indigo transition-colors leading-tight block mb-2"
                    >
                      {leadArticle.title}
                    </Link>
                    <p className="font-body text-xs sm:text-sm text-[#444] leading-relaxed mb-4 line-clamp-3">
                      {leadArticle.excerpt}
                    </p>
                    <div className="text-[13.5px] text-muted font-medium">
                      {leadArticle.authorName} · {leadArticle.readTime} · 2 hours ago
                    </div>
                  </div>
                </div>
              )}

              {/* 3 Secondary Cards Row */}
              {secondaryArticles.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-hairline">
                  {secondaryArticles.map((article, idx) => (
                    <div key={article.id || article.slug} className="group">
                      <Link
                        href={`/article/${article.slug}`}
                        className="aspect-[16/10] w-full rounded-xl overflow-hidden mb-2.5 block relative bg-slate-100 shadow-md group-hover:shadow-lg transition-all"
                      >
                        {article.imageUrl ? (
                          <img
                            src={article.imageUrl}
                            alt={article.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <EditorialGraphic type={idx === 2 ? "pitch" : "contour"} />
                        )}
                      </Link>
                      <div className="flex items-center gap-1.5 mb-1">
                        {article.isExclusive && (
                          <span className="bg-[#CE3426] text-white text-[8px] font-black uppercase px-1.5 py-0.2 rounded-sm">
                            EXCLUSIVE
                          </span>
                        )}
                        <span className="text-[9px] font-black uppercase text-muted tracking-wider">
                          {article.subDesk || article.desk?.toUpperCase()}
                        </span>
                      </div>
                      <Link
                        href={`/article/${article.slug}`}
                        className="font-headline font-bold text-xs sm:text-[13px] text-ink hover:text-indigo leading-snug block mb-1.5"
                      >
                        {article.title}
                      </Link>
                      <div className="text-[12px] text-muted">
                        {article.authorName} · {idx + 4}h
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* In-Feed Ad Banner */}
              <AdSlot
                id="infeed_728x90"
                label="AD — 728×90 IN-FEED · UNIT 1 OF 2 · HEIGHT RESERVED"
              />

              {/* Most Read Section for this Club */}
              <div className="pt-2">
                <MostRead club={club} defaultTab={club} />
              </div>

              {/* "MORE [CLUB]" Section */}
              {moreArticles.length > 0 && (
                <div className="space-y-6 pt-2">
                  <div className="flex items-center gap-4">
                    <h3 className="font-display font-black text-base sm:text-lg lg:text-xl uppercase tracking-wider text-navy shrink-0">
                      MORE {clubNameCapitalized.toUpperCase()}
                    </h3>
                    <div className="h-[1px] bg-hairline flex-1 hidden sm:block"></div>
                  </div>

                  {moreArticles.slice(0, 2).map((article) => (
                    <div
                      key={article.id || article.slug}
                      className="flex gap-4 items-center pt-2 first:pt-0 group"
                    >
                      <Link
                        href={`/article/${article.slug}`}
                        className="w-48 sm:w-56 md:w-64 aspect-[16/10] shrink-0 rounded-xl overflow-hidden block relative bg-slate-100 shadow-md group-hover:shadow-lg transition-all"
                      >
                        {article.imageUrl ? (
                          <img
                            src={article.imageUrl}
                            alt={article.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <EditorialGraphic type="contour" />
                        )}
                      </Link>
                      <div className="flex-1">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          {article.isExclusive && (
                            <span className="bg-[#CE3426] text-white text-[8px] font-black uppercase px-1.5 py-0.2 rounded-sm">
                              EXCLUSIVE
                            </span>
                          )}
                          <span className="text-[9px] font-black uppercase text-muted tracking-wider">
                            {article.subDesk || article.desk?.toUpperCase()}
                          </span>
                        </div>
                        <Link
                          href={`/article/${article.slug}`}
                          className="font-headline font-bold text-sm sm:text-base text-ink hover:text-indigo leading-snug block mb-1"
                        >
                          {article.title}
                        </Link>
                        <p className="text-xs text-muted font-normal line-clamp-1 mb-1">
                          {article.excerpt}
                        </p>
                        <div className="text-[12px] text-muted">
                          {article.authorName} · {article.readTime} · Yesterday
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Mid-Feed Ad Unit 2 */}
                  <div className="pt-2 pb-2">
                    <AdSlot
                      id="infeed_336x280"
                      label="AD — 336×280 IN-FEED · UNIT 2 OF 2 · AFTER LISTING ITEM 2 · LAZY-LOADED"
                    />
                  </div>

                  {moreArticles.slice(2).map((article) => (
                    <div
                      key={article.id || article.slug}
                      className="flex gap-4 sm:gap-5 items-center pt-4 border-t border-hairline/60 group"
                    >
                      <Link
                        href={`/article/${article.slug}`}
                        className="w-44 sm:w-52 md:w-60 aspect-[16/10] shrink-0 rounded-xl overflow-hidden block relative bg-slate-100 shadow-md group-hover:shadow-lg transition-all"
                      >
                        {article.imageUrl ? (
                          <img
                            src={article.imageUrl}
                            alt={article.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <EditorialGraphic type="contour" />
                        )}
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          {article.isExclusive && (
                            <span className="bg-[#CE3426] text-white text-[8px] font-black uppercase px-1.5 py-0.2 rounded-sm">
                              EXCLUSIVE
                            </span>
                          )}
                          <span className="text-[9px] font-black uppercase text-muted tracking-wider">
                            {article.subDesk || article.desk?.toUpperCase()}
                          </span>
                        </div>
                        <Link
                          href={`/article/${article.slug}`}
                          className="font-headline font-bold text-sm sm:text-base lg:text-lg text-ink hover:text-indigo leading-snug block mb-1"
                        >
                          {article.title}
                        </Link>
                        <p className="text-xs text-muted font-normal line-clamp-2 mb-1.5">
                          {article.excerpt}
                        </p>
                        <div className="text-[12px] text-muted font-medium">
                          {article.authorName} · {article.readTime} · 2 days ago
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Load More Button */}
                  <div className="pt-6 text-center">
                    <button className="px-6 py-2 bg-white border border-hairline text-ink text-xs font-bold rounded-md hover:bg-surface transition-colors shadow-2xs cursor-pointer">
                      Load more {clubNameCapitalized}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Rail: 300x600 Sticky Ad (4 cols) */}
            <div className="lg:col-span-4 sticky top-20">
              <AdSlot
                id="rail_300x600"
                label="AD — 300×600 HALF-PAGE · STICKY · SEQUENTIAL · 30s VIEWABLE REFRESH"
              />
            </div>
          </div>
        )}

        {/* Club-Specific Live Match Centre, Fixtures, Completed Matches & Premier League Standings */}
        <LiveMatchDesk club={club} standings={standings} />
      </div>
    </div>
  );
}
