import { Article } from "@/lib/types";
import { EditorialPlacementConfig } from "@/lib/engagement";

export interface ClubDeskSelection {
  lead: Article;
  secondary: Article[];
}

export interface HomepageSelection {
  hero: Article;
  heroSecondary: Article[];
  heroExcludedIds: string[];
  heroExcludedSlugs: string[];
  newsroom: Article[];
  desks: {
    arsenal: ClubDeskSelection;
    chelsea: ClubDeskSelection;
    tottenham: ClubDeskSelection;
  };
}

const DEFAULT_HERO_SLUG = "the-press-is-working-the-rest-defence-is-not";
const DEFAULT_CLUB_LEADS: Record<"arsenal" | "chelsea" | "tottenham", string> = {
  arsenal: "player-ratings-three-standouts-villa-park",
  chelsea: "alonsos-build-up-has-changed-three-times",
  tottenham: "inside-recruitment-meeting-reshaped-spurs-shortlist",
};

function sortNewestFirst(articles: Article[]): Article[] {
  return [...articles].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

export function resolveHomepageContent(
  allArticles: Article[],
  editorial: EditorialPlacementConfig,
  heroSecondarySlugs?: [string | null, string | null]
): HomepageSelection {
  // 1. Hero Selection (Explicit Override -> WP isLead -> Newest WP -> Curated Default)
  const heroOverride = editorial.heroSlug
    ? allArticles.find((a) => a.slug === editorial.heroSlug)
    : undefined;
  const wpNewest = sortNewestFirst(allArticles.filter((a) => a.id.startsWith("wp-")));
  const wpLead = wpNewest.find((a) => a.isLead);
  const defaultHero =
    allArticles.find((a) => a.slug === DEFAULT_HERO_SLUG) || allArticles[0];

  const hero = heroOverride || wpLead || wpNewest[0] || defaultHero;

  // 1B. Supporting 2 Hero stories (total 3 exclusive Hero stories)
  const heroSecondaryPool = [...wpNewest, ...sortNewestFirst(allArticles.filter((a) => !a.id.startsWith("wp-")))];
  const heroSecondary: Article[] = [];
  const heroExcludedIds = new Set<string>(hero?.id ? [hero.id] : []);
  const heroExcludedSlugs = new Set<string>(hero?.slug ? [hero.slug] : []);

  // Honour explicit supporting Hero slot overrides from the Visual Editorial CMS first
  if (Array.isArray(heroSecondarySlugs)) {
    for (const overrideSlug of heroSecondarySlugs) {
      if (!overrideSlug) continue;
      const found = allArticles.find((a) => a.slug === overrideSlug);
      if (!found || heroExcludedIds.has(found.id) || heroExcludedSlugs.has(found.slug)) continue;
      heroSecondary.push(found);
      heroExcludedIds.add(found.id);
      heroExcludedSlugs.add(found.slug);
      if (heroSecondary.length === 2) break;
    }
  }

  for (const item of heroSecondaryPool) {
    if (heroSecondary.length === 2) break;
    if (heroExcludedIds.has(item.id) || heroExcludedSlugs.has(item.slug)) continue;
    heroSecondary.push(item);
    heroExcludedIds.add(item.id);
    heroExcludedSlugs.add(item.slug);
  }

  // 2. LATEST FROM THE NEWSROOM (3 latest articles across all three desks, no duplicates)
  const curatedNewest = sortNewestFirst(allArticles.filter((a) => !a.id.startsWith("wp-")));
  const newsroomPool = [...wpNewest, ...curatedNewest];
  const seenNewsroom = new Set<string>();
  const newsroom: Article[] = [];
  for (const item of newsroomPool) {
    if (seenNewsroom.has(item.slug)) continue;
    seenNewsroom.add(item.slug);
    newsroom.push(item);
    if (newsroom.length === 3) break;
  }

  // 3. THE THREE DESKS (Dynamic lead + 3 secondary articles per club, excluding ALL 3 Hero stories)
  const isHeroArticle = (a: Article) =>
    heroExcludedIds.has(a.id) || heroExcludedSlugs.has(a.slug);

  const resolveClubDesk = (
    club: "arsenal" | "chelsea" | "tottenham"
  ): ClubDeskSelection => {
    const clubArticles = sortNewestFirst(
      allArticles.filter((a) => a.club === club && !isHeroArticle(a))
    );
    const clubWp = clubArticles.filter((a) => a.id.startsWith("wp-"));
    const overrideSlug = editorial.clubLeads?.[club];
    const overrideLead = overrideSlug
      ? clubArticles.find((a) => a.slug === overrideSlug)
      : undefined;
    const defaultClubLead =
      clubArticles.find((a) => a.slug === DEFAULT_CLUB_LEADS[club]) ||
      clubArticles[0];

    const lead = overrideLead || clubWp[0] || defaultClubLead;
    const secondary = clubArticles
      .filter((a) => a.slug !== lead?.slug)
      .slice(0, 3);

    return { lead, secondary };
  };

  return {
    hero,
    heroSecondary,
    heroExcludedIds: Array.from(heroExcludedIds),
    heroExcludedSlugs: Array.from(heroExcludedSlugs),
    newsroom,
    desks: {
      arsenal: resolveClubDesk("arsenal"),
      chelsea: resolveClubDesk("chelsea"),
      tottenham: resolveClubDesk("tottenham"),
    },
  };
}
