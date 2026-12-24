import { Article } from "@/lib/types";
import { EditorialPlacementConfig } from "@/lib/engagement";

export interface ClubDeskSelection {
  lead: Article;
  secondary: Article[];
}

export interface HomepageSelection {
  hero: Article;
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
  editorial: EditorialPlacementConfig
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

  // 3. THE THREE DESKS (Dynamic lead + 3 secondary articles per club, excluding Hero article)
  const isHeroArticle = (a: Article) =>
    Boolean(hero && (a.id === hero.id || a.slug === hero.slug));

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
    newsroom,
    desks: {
      arsenal: resolveClubDesk("arsenal"),
      chelsea: resolveClubDesk("chelsea"),
      tottenham: resolveClubDesk("tottenham"),
    },
  };
}
