import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getHybridArticles } from "@/lib/wordpress";
import { fetchClubFootballData } from "@/lib/api-football";
import ClubHubView from "@/components/ClubHubView";

export const metadata: Metadata = {
  title: "Chelsea News, Tactics & Transfers | Three Points London",
  description: "Tactics, recruitment, and financial accounting on Chelsea from Stamford Bridge to Cobham.",
  alternates: {
    canonical: "/chelsea",
  },
};

export const revalidate = 60;

export default async function ChelseaPage({
  searchParams,
}: {
  searchParams?: Promise<{ desk?: string }>;
}) {
  const resolved = searchParams ? await searchParams : {};
  const desk = resolved.desk;
  const articles = await getHybridArticles("chelsea");
  const liveStandings = await fetchClubFootballData("chelsea");

  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-400">Loading Chelsea Desk...</div>}>
      <ClubHubView
        club="chelsea"
        clubTitle="Chelsea"
        tagline="Tactics, recruitment, and financial accounting from Stamford Bridge to Cobham."
        themeColor="text-[#1C6BB0]"
        borderColor="border-[#1C6BB0]"
        standings={liveStandings}
        articles={articles}
        initialDesk={desk}
      />
    </Suspense>
  );
}
