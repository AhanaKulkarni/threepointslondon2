import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Founder's Vision | Three Points London",
  description: "The founding manifesto and editorial philosophy behind Three Points London, by Founder & Editor Vyam Lahoti.",
  alternates: { canonical: "/about/vision" },
};

export default function VisionPage() {
  return (
    <div className="w-full max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-8 sm:py-12 space-y-12">
      {/* Header */}
      <div className="max-w-4xl pb-6 border-b border-hairline">
        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#CE3426] mb-2">
          <span>ABOUT</span>
          <span>•</span>
          <span>FOUNDING MANIFESTO</span>
        </div>
        <h1 className="font-display font-black text-3xl sm:text-5xl text-navy uppercase leading-tight mb-4">
          Founder’s Vision
        </h1>
        <p className="font-headline font-semibold text-lg sm:text-xl text-muted">
          By Vyam Lahoti · Founder & Editor-in-Chief
        </p>
      </div>

      {/* Main Manifesto */}
      <div className="max-w-3xl space-y-6 font-body text-base text-[#222] leading-relaxed">
        <p className="text-lg font-medium text-navy leading-normal">
          Three Points London was conceived around a simple observation that modern football media is broken by aggregated gossip, social-media baiting and partisan sensationalism.
        </p>

        <p>
          London is the undisputed capital of world football. In Arsenal, Chelsea and Tottenham Hotspur, the city hosts three global institutions with contrasting identities, immense resources and shared rivalries.
          <br />
          Yet, supporters of all three clubs have long suffered from identical editorial neglect: surface-level match reaction and unverified transfer rumors engineered for social clicks rather than illumination.
        </p>

        <p>
          This is not how football journalism should work and it is not how I was trained to practise it. My own background sits closer to investigation than aggregation - research spent examining structural failures within the English football pyramid, work that demanded months of verification rather than minutes of speculation, and time spent inside national newsrooms learning what rigour actually costs.
        </p>

        <p>
          No publication can report certainty every time; football, by its nature, runs on sourcing, not statute. What separates credible journalism from noise is not the promise of infallibility but the discipline of judgment, knowing which lines deserve to be trusted, corroborating them across independent sources wherever possible.
        </p>

        <p>
          That discipline is something I&apos;ve spent nearly six years building long before this project existed. It is worth noting that Three Points London will continue to rely on reporters close to the ground in London, feeding the day-to-day transfer and news lines that keep supporters informed in real time.
        </p>

        <p>
          However, every line is weighed, not just relayed. This is a one-stop destination for a reliable, rigorously corroborated roundup of everything being said in and around Arsenal, Chelsea and Tottenham, built by a team who believe football deserves journalism as serious as the game itself.
        </p>

        <div className="pt-8 border-t border-hairline flex flex-wrap items-center gap-4">
          <Link
            href="/editorial-standards"
            className="px-5 py-2.5 bg-navy text-white text-xs font-bold rounded-xs hover:bg-navy/90 transition-colors"
          >
            Read Our Editorial Standards
          </Link>
          <Link
            href="/author/vayam-lahoti"
            className="text-xs font-bold text-indigo hover:text-ember transition-colors inline-flex items-center gap-1"
          >
            <span>Learn More About Vyam Lahoti</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
