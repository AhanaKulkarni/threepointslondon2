import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact the Newsroom | Three Points London",
  description:
    "Contact Three Points London for advertising, pitching articles, or editorial feedback.",
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
