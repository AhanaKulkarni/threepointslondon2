import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommunityContent } from "../page";

export const revalidate = 0;

const VALID_CLUBS = ["arsenal", "chelsea", "tottenham"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ club: string }>;
}): Promise<Metadata> {
  const { club } = await params;
  const lower = club.toLowerCase();
  const name = lower.charAt(0).toUpperCase() + lower.slice(1);
  return {
    title: `${name} Community Room | Three Points London`,
    description: `Join the ${name} fan discussion room on Three Points London.`,
    alternates: {
      canonical: `/community/${lower}`,
    },
  };
}

export default async function CommunityClubPage({
  params,
}: {
  params: Promise<{ club: string }>;
}) {
  const { club } = await params;
  if (!VALID_CLUBS.includes(club.toLowerCase())) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="w-full py-16 text-center text-xs text-muted font-mono">
          Loading {club} Community Room...
        </div>
      }
    >
      <CommunityContent initialClub={club} />
    </Suspense>
  );
}
