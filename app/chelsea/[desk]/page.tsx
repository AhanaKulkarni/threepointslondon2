import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getHybridArticles } from "@/lib/wordpress";
import { fetchClubFootballData } from "@/lib/api-football";
import ClubHubView from "@/components/ClubHubView";

export const revalidate = 60;

const VALID_DESKS = ["news", "transfers", "matchday", "features"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string }>;
}): Promise<Metadata> {
  const { desk } = await params;
  const lower = desk.toLowerCase();
  const label = lower.charAt(0).toUpperCase() + lower.slice(1);
  return {
    title: `Chelsea ${label} | Three Points London`,
    description: `Independent Chelsea ${lower} coverage, tactical analysis, and reporting from Three Points London.`,
    alternates: {
      canonical: `/chelsea/${lower}`,
    },
  };
}

export default async function ChelseaDeskPage({
  params,
}: {
  params: Promise<{ desk: string }>;
}) {
  const { desk } = await params;
  if (!VALID_DESKS.includes(desk.toLowerCase())) {
    notFound();
  }

  const articles = await getHybridArticles("chelsea", desk.toLowerCase());
  const liveStandings = await fetchClubFootballData("chelsea");

  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-400">Loading Chelsea {desk}...</div>}>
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
