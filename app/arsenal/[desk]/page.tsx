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
    title: `Arsenal ${label} | Three Points London`,
    description: `Independent Arsenal ${lower} coverage, tactical analysis, and reporting from Three Points London.`,
    alternates: {
      canonical: `/arsenal/${lower}`,
    },
  };
}

export default async function ArsenalDeskPage({
  params,
}: {
  params: Promise<{ desk: string }>;
}) {
  const { desk } = await params;
  if (!VALID_DESKS.includes(desk.toLowerCase())) {
    notFound();
  }

  const articles = await getHybridArticles("arsenal", desk.toLowerCase());
  const liveStandings = await fetchClubFootballData("arsenal");

  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-400">Loading Arsenal {desk}...</div>}>
      <ClubHubView
        club="arsenal"
        clubTitle="Arsenal"
        tagline="Tactics, data, recruitment, and academy reporting from London Colney."
        themeColor="text-[#E8192C]"
        borderColor="border-[#E8192C]"
        standings={liveStandings}
        articles={articles}
        initialDesk={desk}
      />
    </Suspense>
  );
}
