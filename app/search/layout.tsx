import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Search Newsroom | Three Points London",
  description: "Search Three Points London articles across Arsenal, Chelsea, and Tottenham.",
  robots: {
    index: false,
    follow: false,
  },
  alternates: {
    canonical: "/search",
  },
};

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
