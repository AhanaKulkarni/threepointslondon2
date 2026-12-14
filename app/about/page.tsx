import React from "react";

export const metadata = {
  title: "About Us · Editorial & Administration | Three Points London",
  description:
    "One city. Three clubs. One newsroom that covers nothing else. Three Points London is an independent publication covering Arsenal, Chelsea, and Tottenham Hotspur.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="w-full max-w-[1720px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-8 sm:py-12">
      <div className="max-w-3xl space-y-12">
        <section id="vision" className="space-y-5">
          <h1 className="font-display font-black text-2xl sm:text-4xl text-navy pb-3 border-b border-hairline">
            Founder’s Vision
          </h1>
          <div className="space-y-5 font-body text-base sm:text-[17px] text-[#222] leading-relaxed">
            <p>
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
              <br />
              That discipline is something I&apos;ve spent nearly six years building long before this project existed. It is worth noting that Three Points London will continue to rely on reporters close to the ground in London, feeding the day-to-day transfer and news lines that keep supporters informed in real time.
              <br />
              However, every line is weighed, not just relayed. This is a one-stop destination for a reliable, rigorously corroborated roundup of everything being said in and around Arsenal, Chelsea and Tottenham, built by a team who believe football deserves journalism as serious as the game itself.
            </p>
          </div>
        </section>

        <section id="who-we-are" className="space-y-5 pt-2">
          <h2 className="font-display font-black text-2xl sm:text-4xl text-navy pb-3 border-b border-hairline">
            Who We Are
          </h2>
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
