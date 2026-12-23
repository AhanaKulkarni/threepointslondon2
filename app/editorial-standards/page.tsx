import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata = {
  title: "Editorial Standards & AI Policy | Three Points London",
  description: "Editorial guidelines, attribution policies, and AI standards for Three Points London.",
  alternates: { canonical: "/editorial-standards" },
};

export default function EditorialStandardsPage() {
  return (
    <div className="w-full max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-8 sm:py-12 space-y-10">
      {/* Header */}
      <div className="max-w-4xl pb-6 border-b border-hairline">
        <h1 className="font-display font-black text-3xl sm:text-5xl text-navy uppercase leading-tight mb-3">
          Editorial Standards
        </h1>
        <p className="font-headline font-semibold text-xs sm:text-sm text-muted">
          Last reviewed October 2026 · Owner: <strong className="text-navy">Vayam Lahoti</strong>, Founder &amp; Editor-in-Chief
        </p>
      </div>

      {/* Main Content (Prepared for final Editorial Standards PDF once supplied) */}
      <div className="max-w-3xl space-y-6 font-body text-base text-[#222] leading-relaxed">
        <p>
          <strong className="text-navy">Sourcing:</strong> Every story carries an attribution. When a story originates, we credit the outlet and reporter. When we report something first, we say so. We corroborate independent sources whenever possible and weigh a reporter’s record before repeating them.
        </p>

        <p>
          <strong className="text-navy">Transfers:</strong> Football runs on sourcing, not certainty, and we will not pretend otherwise. We separate what has been argued from what is being discussed and what is briefed - and we will tell you which one you are reading.
        </p>

        <p>
          <strong className="text-navy">Artificial Intelligence:</strong> We use AI to search records, check data and interrogate numbers. However, we do not use it to write. No article, headline or caption on the website is AI-generated. Every line is written by a person, checked by a second, and checked again before publication. We believe in humans.
        </p>

        <p>
          <strong className="text-navy">Independence:</strong> We are not affiliated with, endorsed by or connected to Arsenal, Chelsea or Tottenham Hotspur Football Clubs.
        </p>

        {/* Cross-Navigation */}
        <div className="pt-8 border-t border-hairline flex flex-wrap items-center gap-4">
          <Link
            href="/about"
            className="px-5 py-2.5 bg-navy text-white text-xs font-bold rounded-xs hover:bg-navy/90 transition-colors inline-flex items-center gap-1.5"
          >
            <span>Read Who We Are</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/about/vision"
            className="text-xs font-bold text-indigo hover:text-ember transition-colors inline-flex items-center gap-1"
          >
            <span>Read Founder’s Vision</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
