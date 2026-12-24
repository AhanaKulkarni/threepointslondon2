import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import MostRead from "@/components/MostRead";
import NumbersBand from "@/components/NumbersBand";
import CommunityTeaser from "@/components/CommunityTeaser";
import EditorialGraphic from "@/components/EditorialGraphic";
import ImageCreditBadge from "@/components/ImageCreditBadge";
import { getSiteData } from "@/lib/store";
import { getHybridArticles } from "@/lib/wordpress";
import { getEditorialPlacementAsync } from "@/lib/engagement";
import { resolveHomepageContent } from "@/lib/homepage";
import { formatPublishedRelative, getArticleUrl } from "@/lib/utils";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export const revalidate = 60;

export default async function HomePage() {
  const siteData = getSiteData();
  const [allArticles, editorial] = await Promise.all([
    getHybridArticles(),
    getEditorialPlacementAsync(),
  ]);
  const { hero: heroLead, desks } = resolveHomepageContent(
    allArticles,
    editorial
  );

  // Exclude Hero article (by id and slug) from all other homepage sections
  const nonHeroArticles = allArticles.filter(
    (a) => !heroLead || (a.id !== heroLead.id && a.slug !== heroLead.slug)
  );

  const heroHref = heroLead ? getArticleUrl(heroLead) : "/arsenal/features/the-press-is-working-the-rest-defence-is-not";
  const heroTitle = heroLead ? heroLead.title : "The press is working. The rest-defence is not.";
  const heroExcerpt = heroLead
    ? heroLead.excerpt
    : "Eleven games into the title defence, one phase of play accounts for almost all of Arsenal's rise in expected goals against — and it is not the one everyone is arguing about.";
  const heroImage = heroLead?.imageUrl || "/articles/the-press-is-working.jpg";
  const heroClub = heroLead ? heroLead.club.toUpperCase() : "ARSENAL";
  const heroDesk = heroLead ? (heroLead.subDesk || heroLead.desk).toUpperCase() : "TACTICS";
  const heroAccent =
    heroLead?.club === "chelsea"
      ? "bg-[#1C6BB0]"
      : heroLead?.club === "tottenham"
        ? "bg-[#24376B]"
        : "bg-[#E8192C]";
  const heroByline = heroLead ? heroLead.authorName : "Vyam Lahoti";
  const heroDateLabel = heroLead ? formatPublishedRelative(heroLead.publishedAt) : "Published 2 hours ago";
  const heroIsExclusive = heroLead ? heroLead.isExclusive : false;

  // Dynamic secondary hero stories (newest published stories excluding heroLead)
  const heroSecondary = [
    ...nonHeroArticles.filter((a) => a.id.startsWith("wp-")),
    ...nonHeroArticles.filter((a) => !a.id.startsWith("wp-")),
  ].slice(0, 3);
  const desktopHeroRight = heroSecondary.slice(0, 2);

  return (
    <div className="w-full max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-3 pb-8 space-y-8 overflow-x-hidden">
      {/* ========================================================
          1. HERO MAGAZINE COVER (Desktop & Mobile - Images 1 & 5)
         ======================================================== */}
      {/* DESKTOP HERO (Full Page Viewport Hero - fills the screen width and height perfectly) */}
      <section className="hidden lg:grid grid-cols-12 gap-6 xl:gap-8 items-stretch lg:h-[calc(100vh-135px)] lg:min-h-[560px] lg:max-h-[760px]">
        {/* Left: Lead Feature Card (7 cols) - Full height majestic magazine cover */}
        <div className="col-span-7 h-full flex flex-col min-h-0">
          <Link
            href={heroHref}
            className="w-full h-full flex-1 relative rounded-xl overflow-hidden group border border-hairline/60 flex flex-col justify-end bg-slate-900 block cursor-pointer"
          >
            {/* Action Image Background */}
            <img
              src={heroImage}
              alt={heroTitle}
              className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
            />
            <ImageCreditBadge credit={heroLead?.imageCredit} />

            {/* Deep Dark Bottom Gradient Scrim for Readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-black/10 pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0e1626] via-[#0e1626]/85 to-transparent pointer-events-none" />

            {/* Text ON the Image with Dropshadow Widget Styling */}
            <div className="relative z-10 p-5 sm:p-6 lg:p-7 xl:p-8 flex flex-col justify-end pointer-events-none">
              <div className="flex items-center gap-2.5 mb-2.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                {heroIsExclusive && (
                  <span className="bg-[#CE3426] text-white text-[14px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider shadow-sm">
                    EXCLUSIVE
                  </span>
                )}
                <div className="flex items-center gap-2 text-[14px] font-extrabold uppercase tracking-wider text-white">
                  <span className={`w-3.5 h-[2.5px] ${heroAccent} shadow-sm`}></span>
                  <span className="text-white font-black">{heroClub}</span>
                  <span className="text-gray-300">•</span>
                  <span className="text-gray-200">{heroDesk}</span>
                </div>
              </div>

              <h2 className="font-display font-black text-2xl sm:text-3xl lg:text-[30px] xl:text-[36px] text-white leading-tight mb-2 drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)] group-hover:text-gray-100 transition-colors">
                {heroTitle}
              </h2>

              <p className="font-body text-xs sm:text-sm lg:text-[15px] text-gray-200 leading-snug mb-3 max-w-2xl font-normal drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] line-clamp-2">
                {heroExcerpt}
              </p>

              {/* Below Line with Dropshadow and Byline (Scaled +20%) */}
              <div className="pt-2.5 border-t border-white/25 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] text-[14px] text-gray-200 font-medium flex items-center justify-between">
                <span className="drop-shadow-md">{heroByline}</span>
                <span className="text-gray-200 drop-shadow-md underline underline-offset-2">{heroDateLabel}</span>
              </div>
            </div>
          </Link>
        </div>

        {/* Right: 2 Stacked Priority Pieces (5 cols) - Hero-style full-bleed overlay cards */}
        <div className="col-span-5 h-full flex flex-col justify-between gap-4 xl:gap-5 min-h-0">
          {desktopHeroRight.map((item) => {
            const barColor =
              item.club === "chelsea"
                ? "bg-[#1C6BB0]"
                : item.club === "tottenham"
                  ? "bg-[#24376B]"
                  : "bg-[#E8192C]";
            return (
              <Link
                key={item.id || item.slug}
                href={getArticleUrl(item)}
                className="flex-1 min-h-0 relative rounded-xl overflow-hidden group border border-hairline/60 flex flex-col justify-end bg-slate-900 cursor-pointer"
              >
                {item.imageUrl ? (
                  <>
                    <img
                      src={item.imageUrl}
                      alt={item.imageCredit || item.title}
                      className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                    <ImageCreditBadge credit={item.imageCredit} position="top-right" />
                  </>
                ) : (
                  <div className="absolute inset-0">
                    <EditorialGraphic type="contour" />
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0e1626]/95 via-[#0e1626]/65 to-transparent pointer-events-none" />

                <div className="relative z-10 p-4 xl:p-5 flex flex-col justify-end pointer-events-none">
                  <div className="flex items-center gap-2 mb-1.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                    <span className={`w-3 h-[2px] ${barColor}`}></span>
                    <span className="text-[12px] font-black uppercase tracking-wider text-white">
                      {item.club.toUpperCase()} • {(item.subDesk || item.desk).toUpperCase()}
                    </span>
                  </div>
                  <h3 className="font-display font-black text-base lg:text-lg xl:text-[20px] text-white leading-snug mb-1.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] line-clamp-2 group-hover:text-gray-100 transition-colors">
                    {item.title}
                  </h3>
                  {item.excerpt && (
                    <p className="font-body text-xs text-gray-200 leading-snug mb-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] line-clamp-1">
                      {item.excerpt}
                    </p>
                  )}
                  <div className="pt-2 border-t border-white/25 text-[12.5px] text-gray-200 font-medium flex items-center justify-between drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                    <span>{item.authorName}</span>
                    <span className="underline underline-offset-2">{formatPublishedRelative(item.publishedAt)}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* MOBILE HERO (Strictly matching Image 5) */}
      <section className="block lg:hidden space-y-4">
        {/* Mobile Lead Card with Direct Photo Link, Text ON Image, and Dropshadow */}
        <Link
          href={heroHref}
          className="relative min-h-[380px] sm:min-h-[440px] rounded-2xl overflow-hidden p-5 sm:p-6 flex flex-col justify-end text-white group border border-hairline/60 bg-slate-900 block cursor-pointer"
        >
          <img
            src={heroImage}
            alt={heroTitle}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <ImageCreditBadge credit={heroLead?.imageCredit} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/65 to-black/20 pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0e1626] via-[#0e1626]/85 to-transparent pointer-events-none" />

          <div className="relative z-10 space-y-2 pointer-events-none">
            <div className="flex items-center gap-2.5 mb-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              {heroIsExclusive && (
                <span className="bg-[#CE3426] text-white text-[14px] font-black uppercase px-2.5 py-0.5 rounded-md tracking-wider shadow-sm">
                  EXCLUSIVE
                </span>
              )}
              <div className="flex items-center gap-2 text-[14px] font-black uppercase tracking-wider text-white">
                <span className={`w-3 h-[2px] ${heroAccent}`}></span>
                <span>{heroClub} · {heroLead ? heroDesk : "DATA"}</span>
              </div>
            </div>

            <h2 className="font-display font-black text-xl sm:text-2xl text-white leading-tight drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)] group-hover:text-gray-200 transition-colors">
              {heroTitle}
            </h2>

            <p className="font-body text-xs sm:text-sm text-gray-200 leading-relaxed font-normal drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] line-clamp-2">
              {heroExcerpt}
            </p>

            <div className="text-[13.5px] text-gray-200 font-medium pt-2.5 border-t border-white/25 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] flex items-center justify-between">
              <span className="drop-shadow-md">{heroByline}</span>
              <span className="text-gray-200 drop-shadow-md underline underline-offset-2">{heroDateLabel}</span>
            </div>
          </div>
        </Link>

        {/* 3 Secondary Stacked Stories (Hero-style full-bleed overlay cards) */}
        <div className="space-y-4">
          {heroSecondary.map((item) => {
            const barColor =
              item.club === "chelsea"
                ? "bg-[#1C6BB0]"
                : item.club === "tottenham"
                  ? "bg-[#24376B]"
                  : "bg-[#E8192C]";
            return (
              <Link
                key={item.id || item.slug}
                href={getArticleUrl(item)}
                className="relative min-h-[240px] sm:min-h-[270px] rounded-2xl overflow-hidden p-4 sm:p-5 flex flex-col justify-end text-white group border border-hairline/60 bg-slate-900 block cursor-pointer"
              >
                {item.imageUrl ? (
                  <>
                    <img
                      src={item.imageUrl}
                      alt={item.imageCredit || item.title}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <ImageCreditBadge credit={item.imageCredit} position="top-right" />
                  </>
                ) : (
                  <div className="absolute inset-0">
                    <EditorialGraphic type="contour" />
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0e1626]/95 via-[#0e1626]/65 to-transparent pointer-events-none" />

                <div className="relative z-10 space-y-1.5 pointer-events-none">
                  <div className="flex items-center gap-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                    <span className={`w-2.5 h-[2px] ${barColor}`}></span>
                    <span className="text-[12px] font-black uppercase tracking-wider text-white">
                      {item.club.toUpperCase()} · {(item.subDesk || item.desk).toUpperCase()}
                    </span>
                  </div>
                  <h3 className="font-display font-black text-lg sm:text-xl text-white leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] line-clamp-2">
                    {item.title}
                  </h3>
                  {item.excerpt && (
                    <p className="font-body text-xs text-gray-200 leading-snug drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] line-clamp-2">
                      {item.excerpt}
                    </p>
                  )}
                  <div className="pt-2 border-t border-white/25 text-[12px] text-gray-200 font-medium flex items-center justify-between drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                    <span>{item.authorName}</span>
                    <span className="underline underline-offset-2">{formatPublishedRelative(item.publishedAt)}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ========================================================
          2. AD — UNIT 1: 970×250 (Desktop) / 320×100 (Mobile)
         ======================================================== */}
      {/* Desktop Billboard (Image 1) */}
      <div className="hidden sm:block">
        <AdSlot
          id="billboard_970x250"
          label="AD — 970×250 BILLBOARD · BELOW THE LEAD STORY, HEIGHT RESERVED"
        />
      </div>
      {/* Mobile Ad 1 (Image 5) */}
      <div className="block sm:hidden">
        <AdSlot
          id="mobile_320x100"
          label={"AD — 320×100 · UNIT 1 OF 2\nFIRST AD, BELOW FOUR STORIES"}
        />
      </div>

      {/* ========================================================
          3. THE THREE DESKS (Desktop & Mobile - Images 1 & 5)
         ======================================================== */}
      {/* DESKTOP: 3 Columns Grid */}
      <section className="hidden md:block w-full">
        <div className="flex items-center gap-4 mb-6">
          <h2 className="font-display font-black text-xl sm:text-2xl lg:text-[26px] uppercase tracking-wider text-navy shrink-0">
            THE THREE DESKS
          </h2>
          <div className="h-[1px] bg-hairline flex-1"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-8">
          {(
            [
              { key: "arsenal", label: "ARSENAL", allLabel: "All Arsenal", border: "border-b-[#E8192C]", bg: "bg-[#E8192C]", hover: "hover:text-[#E8192C]" },
              { key: "chelsea", label: "CHELSEA", allLabel: "All Chelsea", border: "border-b-[#1C6BB0]", bg: "bg-[#1C6BB0]", hover: "hover:text-[#1C6BB0]" },
              { key: "tottenham", label: "TOTTENHAM", allLabel: "All Tottenham", border: "border-b-[#24376B]", bg: "bg-[#24376B]", hover: "hover:text-[#24376B]" },
            ] as const
          ).map((cfg) => {
            const deskData = desks[cfg.key];
            const lead = deskData.lead;
            return (
              <div key={cfg.key} className="group flex flex-col justify-between">
                <div>
                  <div className={`flex items-center justify-between pb-1.5 mb-3 border-b-2 ${cfg.border}`}>
                    <h3 className="font-display font-black text-sm sm:text-base uppercase tracking-wider text-navy">
                      {cfg.label}
                    </h3>
                    <Link
                      href={`/${cfg.key}`}
                      className={`text-[17px] font-bold text-navy ${cfg.hover} transition-colors inline-flex items-center gap-1 group`}
                    >
                      <span>{cfg.allLabel}</span>{" "}
                      <span className="text-lg font-bold inline-block group-hover:translate-x-1.5 transition-transform">
                        →
                      </span>
                    </Link>
                  </div>

                  {lead && (
                    <div className="mb-4">
                      <Link
                        href={getArticleUrl(lead)}
                        className="relative min-h-[260px] lg:min-h-[280px] xl:min-h-[300px] w-full rounded-xl overflow-hidden border border-hairline/60 flex flex-col justify-end bg-slate-900 group/img cursor-pointer"
                      >
                        {lead.imageUrl ? (
                          <>
                            <img
                              src={lead.imageUrl}
                              alt={lead.imageCredit || lead.title}
                              className="absolute inset-0 w-full h-full object-cover object-center group-hover/img:scale-105 transition-transform duration-500 ease-out"
                            />
                            <ImageCreditBadge credit={lead.imageCredit} position="top-right" />
                          </>
                        ) : (
                          <div className="absolute inset-0">
                            <EditorialGraphic type="contour" />
                          </div>
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0e1626]/95 via-[#0e1626]/65 to-transparent pointer-events-none" />
                        <div className="relative z-10 p-4 flex flex-col justify-end pointer-events-none">
                          <div className="flex items-center gap-2 mb-1.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                            <span className={`w-3 h-[2.5px] ${cfg.bg} shrink-0`}></span>
                            <span className="text-[12px] font-black uppercase text-white tracking-wider leading-none">
                              {(lead.subDesk || lead.desk).toUpperCase()}
                            </span>
                          </div>
                          <h4 className="font-display font-black text-base sm:text-lg xl:text-xl text-white group-hover/img:text-gray-100 transition-colors leading-snug line-clamp-2 mb-1.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                            {lead.title}
                          </h4>
                          {lead.excerpt && (
                            <p className="font-body text-xs text-gray-200 line-clamp-2 leading-snug mb-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                              {lead.excerpt}
                            </p>
                          )}
                          <div className="pt-2 border-t border-white/25 text-[12px] text-gray-200 font-medium flex items-center justify-between drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                            <span>{lead.authorName}</span>
                            <span className="underline underline-offset-2">{formatPublishedRelative(lead.publishedAt)}</span>
                          </div>
                        </div>
                      </Link>
                    </div>
                  )}

                  <div className="space-y-3 pt-3 border-t border-hairline/60">
                    {deskData.secondary.map((article, idx) => (
                      <Link
                        key={article.id}
                        href={getArticleUrl(article)}
                        className={`block font-headline font-semibold text-xs sm:text-sm text-ink hover:text-indigo transition-colors leading-snug ${
                          idx > 0 ? "pt-3 border-t border-hairline/60" : ""
                        }`}
                      >
                        {article.title}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* MOBILE: THE THREE DESKS */}
      <section className="block md:hidden space-y-6">
        <div className="flex items-center gap-4 mb-4">
          <h2 className="font-display font-black text-xl sm:text-2xl uppercase tracking-wider text-navy shrink-0">
            THE THREE DESKS
          </h2>
          <div className="h-[1px] bg-hairline flex-1"></div>
        </div>

        {(
          [
            { key: "arsenal", label: "ARSENAL", allLabel: "All Arsenal", border: "border-b-[#E8192C]", bg: "bg-[#E8192C]" },
            { key: "chelsea", label: "CHELSEA", allLabel: "All Chelsea", border: "border-b-[#1C6BB0]", bg: "bg-[#1C6BB0]" },
            { key: "tottenham", label: "TOTTENHAM", allLabel: "All Tottenham", border: "border-b-[#24376B]", bg: "bg-[#24376B]" },
          ] as const
        ).map((cfg) => {
          const deskData = desks[cfg.key];
          const mobileItems = [deskData.lead, ...deskData.secondary].filter(Boolean);
          return (
            <div key={cfg.key}>
              <div className={`flex items-center justify-between pb-1.5 ${cfg.border} border-b-2 mb-3`}>
                <div className="flex items-center gap-1.5">
                  <span className={`w-3 h-[2px] ${cfg.bg}`}></span>
                  <h3 className="font-display font-black text-xs uppercase tracking-wider text-navy">
                    {cfg.label}
                  </h3>
                </div>
                <Link
                  href={`/${cfg.key}`}
                  className="text-[17px] font-bold text-[#2B4BC4] hover:underline inline-flex items-center gap-1 group"
                >
                  <span>{cfg.allLabel}</span>{" "}
                  <span className="text-lg font-bold inline-block group-hover:translate-x-1.5 transition-transform">
                    →
                  </span>
                </Link>
              </div>

              <div className="divide-y divide-hairline">
                {mobileItems.map((article) => (
                  <div key={article.id} className="py-2.5">
                    <div className="text-[14px] font-black uppercase text-muted tracking-wider mb-0.5">
                      {(article.subDesk || article.desk).toUpperCase()}
                    </div>
                    <Link
                      href={getArticleUrl(article)}
                      className="font-headline font-bold text-sm text-ink hover:text-indigo leading-snug block mb-0.5"
                    >
                      {article.title}
                    </Link>
                    <div className="text-[12px] text-muted font-medium">
                      {article.authorName} · {formatPublishedRelative(article.publishedAt)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* ========================================================
          4. THE NUMBERS BEHIND THE FOOTBALL (Image 2)
         ======================================================== */}
      <NumbersBand stats={siteData.dataStats} />

      {/* ========================================================
          5. MOST READ SECTION (Allowed to include Hero if qualified by views)
         ======================================================== */}
      <section className="w-full">
        <MostRead initialArticles={allArticles} />
      </section>

      {/* ========================================================
          7. COMMUNITY SECTION
         ======================================================== */}
      <section className="w-full">
        <CommunityTeaser />
      </section>
    </div>
  );
}
