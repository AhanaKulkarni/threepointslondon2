import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getHybridArticles } from "@/lib/wordpress";
import { fetchClubFootballData } from "@/lib/api-football";
import ClubHubView from "@/components/ClubHubView";

export const metadata: Metadata = {
  title: "Tottenham News, Tactics & Transfers | Three Points London",
  description: "Tactics, data-led reporting, and recruitment strategy on Tottenham from Tottenham Hotspur Way.",
  alternates: {
    canonical: "/tottenham",
  },
};

export const revalidate = 60;

export default async function TottenhamPage({
  searchParams,
}: {
  searchParams?: Promise<{ desk?: string }>;
}) {
  const resolved = searchParams ? await searchParams : {};
  const desk = resolved.desk;
  const articles = await getHybridArticles("tottenham");
  const liveStandings = await fetchClubFootballData("tottenham");

  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-400">Loading Tottenham Desk...</div>}>
      <ClubHubView
        club="tottenham"
        clubTitle="Tottenham"
        tagline="Tactics, data-led reporting, and recruitment strategy from Tottenham Hotspur Way."
        themeColor="text-[#24376B]"
        borderColor="border-[#24376B]"
        standings={liveStandings}
        articles={articles}
        initialDesk={desk}
      />
    </Suspense>
  );
}
