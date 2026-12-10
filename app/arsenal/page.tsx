import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getArticles, getSiteData } from "@/lib/store";
import ClubHubView from "@/components/ClubHubView";

export const metadata: Metadata = {
  title: "Arsenal News, Tactics & Transfers | Three Points London",
  description: "Tactics, data, recruitment, and academy reporting on Arsenal from London Colney.",
  alternates: {
    canonical: "/arsenal",
  },
};

export const revalidate = 0;

export default async function ArsenalPage({
  searchParams,
}: {
  searchParams?: Promise<{ desk?: string }>;
}) {
  const resolved = searchParams ? await searchParams : {};
  const desk = resolved.desk;
  const articles = getArticles("arsenal");
  const siteData = getSiteData();

  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-400">Loading Arsenal Desk...</div>}>
      <ClubHubView
        club="arsenal"
        clubTitle="Arsenal"
        tagline="Tactics, data, recruitment, and academy reporting from London Colney."
        themeColor="text-[#E8192C]"
        borderColor="border-[#E8192C]"
        standings={siteData.standings.arsenal}
        articles={articles}
        initialDesk={desk}
      />
    </Suspense>
  );
}
