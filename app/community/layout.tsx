import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Community Hub — Arsenal, Chelsea & Tottenham Rooms | Three Points London",
  description:
    "Moderated London football community rooms for Arsenal, Chelsea, and Tottenham supporters.",
  alternates: {
    canonical: "/community",
  },
};

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
