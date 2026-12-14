import React from "react";

export const metadata = {
  title: "Who We Are | Three Points London",
  description:
    "Three Points London is an independent football media brand built around a single commitment: every story we publish earns its place through sourcing, not speed.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="w-full max-w-[1720px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-8 sm:py-12">
      <div className="max-w-3xl">
        <section id="who-we-are" className="space-y-5">
          <h1 className="font-display font-black text-2xl sm:text-4xl text-navy pb-3 border-b border-hairline">
            Who We Are
          </h1>
          <div className="space-y-5 font-body text-base sm:text-[17px] text-[#222] leading-relaxed">
            <p>
              Three Points London is an independent football media brand built around a single commitment: every story we publish earns its place through sourcing, not speed.
              <br />
              We cover Arsenal, Chelsea, and Tottenham Hotspur, three of English football&apos;s most scrutinised clubs, and three fanbases that deserve reporting as serious as the rivalries themselves.
              <br />
              Our day-to-day coverage draws on reporters based in and around London, close to the clubs, feeding the transfer lines, match reaction, and news that supporters expect in real time.
              <br />
              Nothing reaches the site, however, without passing through a second layer of scrutiny: sourcing is weighed, corroborated wherever possible, and judged against the reporter&apos;s track record before it&apos;s published.
              <br />
              We are an aggregator in nature but our moat remains accuracy over clicks. We are building a publication that treats football journalism as a craft worth doing properly: one story, one verified line, at a time.
              <br />
              This is Three Points London: where Arsenal, Chelsea, and Tottenham fans come for coverage built to last longer than a headline cycle.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
