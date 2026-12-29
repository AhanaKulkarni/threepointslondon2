import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata = {
  title: "Who We Are | Three Points London",
  description:
    "Three Points London is an independent football media brand built around a single commitment: every story we publish earns its place through sourcing, not speed.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="w-full max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-8 sm:py-12 space-y-10">
      {/* Header */}
      <div className="max-w-4xl pb-6 border-b border-hairline">
        <h1 className="font-display font-black text-3xl sm:text-5xl text-navy uppercase leading-tight">
          Who We Are
        </h1>
      </div>

      {/* Main Content */}
      <div className="max-w-3xl space-y-6 font-body text-[18px] text-[#222] leading-relaxed">
        <p className="text-[20px] font-semibold text-navy leading-normal">
          Three Points London is an independent football media brand built around a single commitment: every story we publish earns its place through sourcing, not speed.
        </p>

        <p>
          We cover Arsenal, Chelsea, and Tottenham Hotspur, three of English football&apos;s most scrutinised clubs and three fanbases that deserve reporting as serious as the rivalries themselves.
        </p>

        <p>
          Our day-to-day coverage draws on reporters based in and around London, close to the clubs, feeding the transfer lines, match reaction, and news that supporters expect in real time.
        </p>

        <p>
          Nothing reaches the site, however, without passing through a second layer of scrutiny: sourcing is weighed, corroborated wherever possible, and judged against the reporter&apos;s track record before it&apos;s published.
        </p>

        <p>
          We are an aggregator in nature but our moat remains accuracy over clicks. We are building a publication that treats football journalism as a craft worth doing properly: one story, one verified line, at a time.
        </p>

        <p>
          In addition, we will also produce our own journalism and aim to build a community of football fans keen to chat about the game we all love in an educated, informed, cordial manner.
        </p>

        {/* Cross-Navigation */}
        <div className="pt-8 border-t border-hairline flex flex-wrap items-center gap-4">
          <Link
            href="/about/vision"
            className="px-5 py-2.5 bg-white border border-hairline text-navy text-[14px] font-bold rounded-xs hover:border-navy hover:text-indigo transition-colors inline-flex items-center gap-1.5"
          >
            <span>Read Founder’s Vision</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/editorial-standards"
            className="text-[14px] font-bold text-indigo hover:text-ember transition-colors inline-flex items-center gap-1"
          >
            <span>Read Editorial Standards</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
