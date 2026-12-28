"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Article, ClubStandings } from "@/lib/types";
import AdSlot from "@/components/AdSlot";
import EditorialGraphic from "@/components/EditorialGraphic";
import { formatPublishedRelative, getArticleUrl } from "@/lib/utils";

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
  let secondaryArticles = displayedArticles.slice(1, 4);
  let moreArticles = displayedArticles.slice(4);
  if (displayedArticles.length >= 2 && displayedArticles.length <= 4) {
    const splitAt = displayedArticles.length === 4 ? 3 : displayedArticles.length === 3 ? 2 : 1;
    secondaryArticles = displayedArticles.slice(1, splitAt);
    moreArticles = displayedArticles.slice(splitAt);
  }

  const latestFourArticles = [...articles]
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )
    .slice(0, 4);

  const moreHeading =
    activeFilter === "all"
      ? `More ${clubNameCapitalized}`
      : `More ${clubNameCapitalized} ${
          activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)
        }`;

  const clubAccentHex =
    club === "arsenal"
      ? "#EF0107"
      : club === "chelsea"
        ? "#034694"
        : "#132257";

  const activeTabClass =
    club === "arsenal"
      ? "bg-[#EF0107] text-white font-bold"
      : club === "chelsea"
        ? "bg-[#034694] text-white font-bold"
        : "bg-[#132257] text-white font-bold";

  const vignetteStyle: React.CSSProperties =
    club === "arsenal"
      ? {
          backgroundImage:
            "radial-gradient(ellipse 95% 110% at 50% 0%, rgba(239, 1, 7, 0.24) 0%, rgba(239, 1, 7, 0.09) 52%, rgba(255, 255, 255, 0) 100%), linear-gradient(180deg, rgba(239, 1, 7, 0.07) 0%, rgba(255, 255, 255, 0.96) 90%, #ffffff 100%)",
        }
      : club === "chelsea"
        ? {
            backgroundImage:
              "radial-gradient(ellipse 95% 110% at 50% 0%, rgba(3, 70, 148, 0.26) 0%, rgba(3, 70, 148, 0.1) 52%, rgba(255, 255, 255, 0) 100%), linear-gradient(180deg, rgba(3, 70, 148, 0.08) 0%, rgba(255, 255, 255, 0.96) 90%, #ffffff 100%)",
          }
        : {
            backgroundImage:
              "radial-gradient(ellipse 95% 110% at 50% 0%, rgba(19, 34, 87, 0.26) 0%, rgba(19, 34, 87, 0.1) 52%, rgba(255, 255, 255, 0) 100%), linear-gradient(180deg, rgba(19, 34, 87, 0.08) 0%, rgba(255, 255, 255, 0.96) 90%, #ffffff 100%)",
          };

  return (
    <div className="w-full">
      {/* ========================================================
          1. TOP CLUB-COLOURED VIGNETTE SECTION
         ======================================================== */}
      <div
        style={vignetteStyle}
        className="text-navy pt-6 sm:pt-8 pb-0 px-4 sm:px-6 md:px-8 lg:px-10 border-b border-hairline"
      >
        <div className="w-full max-w-[1720px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pb-6">
          {/* LEFT: Desk Title & Club Switcher (4 cols) */}
          <div className="lg:col-span-4 space-y-3 flex flex-col justify-center">
            {/* Club Switcher Navigation Pills */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 font-bold">
              <span className="text-[11px] uppercase tracking-wider text-navy/70 font-mono">
                DESK:
              </span>
              <Link
                href="/arsenal"
                className={`shrink-0 px-3 sm:px-3.5 py-1 rounded-md transition-colors text-[13px] sm:text-sm font-black uppercase tracking-wider ${
                  club === "arsenal"
                    ? "bg-[#EF0107] text-white"
                    : "bg-white/90 text-navy hover:bg-white border border-hairline"
                }`}
              >
                Arsenal
              </Link>
              <Link
                href="/chelsea"
                className={`shrink-0 px-3 sm:px-3.5 py-1 rounded-md transition-colors text-[13px] sm:text-sm font-black uppercase tracking-wider ${
                  club === "chelsea"
                    ? "bg-[#034694] text-white"
                    : "bg-white/90 text-navy hover:bg-white border border-hairline"
                }`}
              >
                Chelsea
              </Link>
              <Link
                href="/tottenham"
                className={`shrink-0 px-3 sm:px-3.5 py-1 rounded-md transition-colors text-[13px] sm:text-sm font-black uppercase tracking-wider ${
                  club === "tottenham"
                    ? "bg-[#132257] text-white"
                    : "bg-white/90 text-navy hover:bg-white border border-hairline"
                }`}
              >
                Tottenham
              </Link>
            </div>

            <div>
              <h1 className="font-display font-bold text-2xl sm:text-[28px] text-navy tracking-tight">
                The <span className="font-black text-navy">{clubNameCapitalized}</span> Desk
              </h1>
              {standings &&
                ((typeof standings.played === "number" && standings.played > 0) ||
                  standings.points > 0 ||
                  (Boolean(standings.position) && standings.position !== "—" && standings.position !== "-")) && (
                <div className="mt-2.5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 bg-white/85 border border-hairline rounded-lg px-3 py-1.5 text-[11px] font-bold text-navy">
                  <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: clubAccentHex }}
                    />
                    {standings.position}
                  </span>
                  <span className="text-hairline">|</span>
                  <span>{standings.points} PTS</span>
                  {typeof standings.played === "number" && (
                    <>
                      <span className="text-hairline">|</span>
                      <span className="text-muted font-semibold">
                        P{standings.played} · W{standings.won ?? 0} · D{standings.drawn ?? 0} · L{standings.lost ?? 0}
                      </span>
                    </>
                  )}
                  {typeof standings.goalDifference === "number" && (
                    <>
                      <span className="text-hairline">|</span>
                      <span className="text-muted font-semibold">
                        GD {standings.goalDifference > 0 ? `+${standings.goalDifference}` : standings.goalDifference}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Four Most Recent Stories (8 cols) */}
          <div className="lg:col-span-8 bg-[#142036]/95 border border-[#273859] rounded-xl p-4 flex flex-col justify-center">
            <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-gray-300 mb-2.5">
              LATEST {clubNameCapitalized.toUpperCase()}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
              {latestFourArticles.map((item, idx) => (
                <Link
                  key={item.id || item.slug}
                  href={getArticleUrl(item)}
                  className="flex items-start gap-2.5 group"
                >
                  <span className="font-display font-black text-sm text-gray-400 group-hover:text-white shrink-0 w-4">
                    {idx + 1}.
                  </span>
                  <div className="min-w-0">
                    <span className="text-[9px] font-black uppercase tracking-wider text-gray-400 block leading-none mb-1">
                      {item.subDesk || item.desk}
                    </span>
                    <span className="font-headline font-bold text-xs sm:text-[13px] text-white group-hover:text-gray-200 leading-snug line-clamp-2 block">
                      {item.title}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Tab Bar inside the Dark Banner */}
        <div className="flex flex-wrap items-center justify-between border-t border-hairline/70 pt-3 pb-3 gap-3">
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none text-sm sm:text-[15px] font-semibold">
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
                className={`px-3.5 py-1 rounded-full text-sm sm:text-[15px] transition-colors cursor-pointer ${
                  activeFilter === tab.key
                    ? activeTabClass
                    : "text-navy/75 hover:text-navy hover:bg-white/60"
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
            <div className="lg:col-span-12 space-y-8">
              {/* Lead Story: Image First, Desk Label, Headline & Meta Underneath */}
              {leadArticle && (
                <div className="group max-w-3xl">
                  <Link
                    href={getArticleUrl(leadArticle)}
                    className="aspect-[16/10] w-full rounded-xl overflow-hidden block relative bg-slate-100 border border-hairline/60 mb-3.5"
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
                  <div className="flex items-center gap-2 mb-2">
                    {leadArticle.isExclusive && (
                      <span className="bg-[#CE3426] text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider">
                        EXCLUSIVE
                      </span>
                    )}
                    <span
                      className="w-3 h-[2px] shrink-0"
                      style={{ backgroundColor: clubAccentHex }}
                    />
                    <span className="text-[10px] font-black uppercase tracking-wider text-muted">
                      {leadArticle.subDesk || leadArticle.desk?.toUpperCase()}
                    </span>
                  </div>
                  <Link
                    href={getArticleUrl(leadArticle)}
                    className="font-display font-black text-xl sm:text-2xl lg:text-[28px] text-ink hover:text-indigo transition-colors leading-tight block mb-2"
                  >
                    {leadArticle.title}
                  </Link>
                  <div className="text-[13.5px] text-muted font-medium">
                    {leadArticle.authorName} · {formatPublishedRelative(leadArticle.publishedAt)}
                  </div>
                </div>
              )}

              {/* 3 Secondary Cards Row */}
              {secondaryArticles.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-hairline">
                  {secondaryArticles.map((article, idx) => (
                    <div key={article.id || article.slug} className="group">
                      <Link
                        href={getArticleUrl(article)}
                        className="aspect-[16/10] w-full rounded-xl overflow-hidden mb-2.5 block relative bg-slate-100 border border-hairline/60 transition-colors"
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
                        href={getArticleUrl(article)}
                        className="font-headline font-bold text-xs sm:text-[13px] text-ink hover:text-indigo leading-snug block mb-1.5"
                      >
                        {article.title}
                      </Link>
                      <div className="text-[12px] text-muted">
                        {article.authorName} · {formatPublishedRelative(article.publishedAt)}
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

              {/* "MORE [CLUB] [DESK]" Section */}
              {moreArticles.length > 0 && (
                <div className="space-y-6 pt-2">
                  <div className="flex items-center gap-4">
                    <span
                      className="w-3.5 h-[3px] shrink-0"
                      style={{ backgroundColor: clubAccentHex }}
                    />
                    <h3 className="font-display font-black text-base sm:text-lg lg:text-xl uppercase tracking-wider text-navy shrink-0">
                      {moreHeading.toUpperCase()}
                    </h3>
                    <div className="h-[1px] bg-hairline flex-1 hidden sm:block"></div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {moreArticles.slice(0, 2).map((article) => (
                      <div
                        key={article.id || article.slug}
                        className="group"
                      >
                        <Link
                          href={getArticleUrl(article)}
                          className="w-full aspect-[16/10] rounded-xl overflow-hidden block relative bg-slate-100 border border-hairline/60 mb-2.5 transition-colors"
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
                        <div className="flex items-center gap-1.5 mb-1">
                          {article.isExclusive && (
                            <span className="bg-[#CE3426] text-white text-[8px] font-black uppercase px-1.5 py-0.2 rounded-sm">
                              EXCLUSIVE
                            </span>
                          )}
                          <span
                            className="w-2.5 h-[2px] shrink-0"
                            style={{ backgroundColor: clubAccentHex }}
                          />
                          <span className="text-[9px] font-black uppercase text-muted tracking-wider">
                            {article.subDesk || article.desk?.toUpperCase()}
                          </span>
                        </div>
                        <Link
                          href={getArticleUrl(article)}
                          className="font-headline font-bold text-sm sm:text-base text-ink hover:text-indigo leading-snug block mb-1.5"
                        >
                          {article.title}
                        </Link>
                        <div className="text-[12px] text-muted">
                          {article.authorName} · {formatPublishedRelative(article.publishedAt)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Mid-Feed Ad Unit 2 */}
                  <div className="pt-2 pb-2">
                    <AdSlot
                      id="infeed_336x280"
                      label="AD — 336×280 IN-FEED · UNIT 2 OF 2 · AFTER LISTING ITEM 2 · LAZY-LOADED"
                    />
                  </div>

                  {moreArticles.slice(2).length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                      {moreArticles.slice(2).map((article) => (
                        <div
                          key={article.id || article.slug}
                          className="group"
                        >
                          <Link
                            href={getArticleUrl(article)}
                            className="w-full aspect-[16/10] rounded-xl overflow-hidden block relative bg-slate-100 border border-hairline/60 mb-2.5 transition-colors"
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
                          <div className="flex items-center gap-1.5 mb-1">
                            {article.isExclusive && (
                              <span className="bg-[#CE3426] text-white text-[8px] font-black uppercase px-1.5 py-0.2 rounded-sm">
                                EXCLUSIVE
                              </span>
                            )}
                            <span
                              className="w-2.5 h-[2px] shrink-0"
                              style={{ backgroundColor: clubAccentHex }}
                            />
                            <span className="text-[9px] font-black uppercase text-muted tracking-wider">
                              {article.subDesk || article.desk?.toUpperCase()}
                            </span>
                          </div>
                          <Link
                            href={getArticleUrl(article)}
                            className="font-headline font-bold text-sm sm:text-base text-ink hover:text-indigo leading-snug block mb-1.5"
                          >
                            {article.title}
                          </Link>
                          <div className="text-[12px] text-muted font-medium">
                            {article.authorName} · {formatPublishedRelative(article.publishedAt)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Load More Button */}
                  <div className="pt-6 text-center">
                    <button className="px-6 py-2 bg-white border border-hairline text-ink text-xs font-bold rounded-md hover:bg-surface transition-colors cursor-pointer">
                      Load more {clubNameCapitalized}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
