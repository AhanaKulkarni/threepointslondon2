import type { Metadata, Viewport } from "next";
import { Archivo, Newsreader } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NewsTicker from "@/components/NewsTicker";
import StickyFloorAd from "@/components/StickyFloorAd";
import ScrollAnimationProvider from "@/components/ScrollAnimationProvider";
import PubstackSpaListener from "@/components/PubstackSpaListener";
import { getSiteData } from "@/lib/store";
import { getPublishedEditorialLayout } from "@/lib/editorial-layout";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-archivo",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600"],
  variable: "--font-newsreader",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#1D2B45",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.threepointslondon.com"),
  title:
    "Three Points London | Independent Arsenal, Chelsea & Tottenham Coverage | News, Transfers, Matchday, Features and Community Discussions",
  description:
    "Your one-stop destination for all things Arsenal, Chelsea and Tottenham. The latest news, reliable transfer updates, matchdays and informed community discussions on London's Big Three.",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.png", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/icon.png",
  },
  openGraph: {
    title:
      "Three Points London | Independent Arsenal, Chelsea & Tottenham Coverage | News, Transfers, Matchday, Features and Community Discussions",
    description:
      "Your one-stop destination for all things Arsenal, Chelsea and Tottenham. The latest news, reliable transfer updates, matchdays and informed community discussions on London's Big Three.",
    url: "https://www.threepointslondon.com",
    siteName: "Three Points London",
    locale: "en_GB",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    site: "@threepointsldn",
    creator: "@vayamlahoti",
    title:
      "Three Points London | Independent Arsenal, Chelsea & Tottenham Coverage | News, Transfers, Matchday, Features and Community Discussions",
    description:
      "Your one-stop destination for all things Arsenal, Chelsea and Tottenham. The latest news, reliable transfer updates, matchdays and informed community discussions on London's Big Three.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const data = getSiteData();
  const publishedLayout = await getPublishedEditorialLayout();
  const showTicker = publishedLayout.sectionVisibility.ticker !== false;
  const customTicker = publishedLayout.tickerItems || [];
  const ticker =
    customTicker.length > 0
      ? customTicker.map((item) => ({
          ...item,
          timestamp: "LIVE",
        }))
      : data.ticker || [];

  return (
    <html lang="en" className={`${archivo.variable} ${newsreader.variable} overflow-x-hidden`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "NewsMediaOrganization",
              name: "Three Points London",
              url: "https://www.threepointslondon.com",
              logo: "https://www.threepointslondon.com/logo.png",
              foundingDate: "2026",
              sameAs: [
                "https://x.com/threepointsldn",
                "https://www.instagram.com/threepointsldn/",
                "https://www.facebook.com/profile.php?id=61593299046718",
                "https://www.linkedin.com/company/three-points-london/?viewAsMember=true",
              ],
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "Three Points London",
              url: "https://www.threepointslondon.com",
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: "https://www.threepointslondon.com/search?q={search_term_string}",
                },
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-white text-ink antialiased selection:bg-navy selection:text-white w-full max-w-full overflow-x-hidden">
        <PubstackSpaListener />
        <ScrollAnimationProvider>
          {showTicker && <NewsTicker items={ticker} />}
          <Header />
          <main className="flex-1 w-full max-w-full">{children}</main>
          <Footer />
          <StickyFloorAd />
        </ScrollAnimationProvider>
      </body>
    </html>
  );
}
