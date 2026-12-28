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

function hasTagSlug(article: Article, slugs: string[]): boolean {
  const tags = article.tags || [];
  return tags.some((t) => slugs.includes((t.slug || "").toLowerCase()));
}

function getEditorialOrderPriority(article: Article): number {
  const tags = article.tags || [];
  let best = Number.POSITIVE_INFINITY;
  for (const tag of tags) {
    const slug = (tag.slug || "").toLowerCase();
    const match = slug.match(/^(?:order|priority|slot|seq)-(\d+)$/);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (Number.isFinite(n) && n < best) {
        best = n;
      }
    }
  }
  return best;
}

function sortByEditorialPriorityThenNewest(articles: Article[]): Article[] {
  return [...articles].sort((a, b) => {
    const orderA = getEditorialOrderPriority(a);
    const orderB = getEditorialOrderPriority(b);
    if (orderA !== orderB) return orderA - orderB;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });
}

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
  // Source-of-truth hierarchy:
  // 1) Visual Editorial CMS explicit overrides (/admin)
  // 2) WordPress editorial tags: hero-main / hero / homepage-hero, hero-2 / hero-secondary-1, hero-3 / hero-secondary-2, order-N / priority-N
  // 3) Newest WordPress published articles
  // 4) Curated fallback seed articles
  const heroOverride = editorial.heroSlug
    ? allArticles.find((a) => a.slug === editorial.heroSlug)
    : undefined;
  const wpOrdered = sortByEditorialPriorityThenNewest(
    allArticles.filter((a) => a.id.startsWith("wp-"))
  );
  const wpMainTag = wpOrdered.find((a) =>
    hasTagSlug(a, ["hero-main", "hero", "homepage-hero"])
  );
  const wpLead = wpOrdered.find((a) => a.isLead);
  const defaultHero =
    allArticles.find((a) => a.slug === DEFAULT_HERO_SLUG) || allArticles[0];

  const hero = heroOverride || wpMainTag || wpLead || wpOrdered[0] || defaultHero;

  // 1B. Supporting 2 Hero stories (total 3 exclusive Hero stories)
  const heroSecondaryPool = [
    ...wpOrdered,
    ...sortByEditorialPriorityThenNewest(allArticles.filter((a) => !a.id.startsWith("wp-"))),
  ];
  const heroSecondary: Article[] = [];
  const heroExcludedIds = new Set<string>(hero?.id ? [hero.id] : []);
  const heroExcludedSlugs = new Set<string>(hero?.slug ? [hero.slug] : []);

  const addHeroSecondary = (candidate?: Article) => {
    if (!candidate || heroSecondary.length >= 2) return;
    if (heroExcludedIds.has(candidate.id) || heroExcludedSlugs.has(candidate.slug)) return;
    heroSecondary.push(candidate);
    heroExcludedIds.add(candidate.id);
    heroExcludedSlugs.add(candidate.slug);
  };

  // Honour explicit supporting Hero slot overrides from the Visual Editorial CMS first
  if (Array.isArray(heroSecondarySlugs)) {
    for (const overrideSlug of heroSecondarySlugs) {
      if (!overrideSlug) continue;
      addHeroSecondary(allArticles.find((a) => a.slug === overrideSlug));
    }
  }

  // Next honour WordPress supporting Hero tags (hero-2 / hero-secondary-1, hero-3 / hero-secondary-2)
  addHeroSecondary(wpOrdered.find((a) => hasTagSlug(a, ["hero-2", "hero-secondary-1"])));
  addHeroSecondary(wpOrdered.find((a) => hasTagSlug(a, ["hero-3", "hero-secondary-2"])));

  for (const item of heroSecondaryPool) {
    if (heroSecondary.length === 2) break;
    addHeroSecondary(item);
  }

  // 2. LATEST FROM THE NEWSROOM (3 latest articles across all three desks, no duplicates)
  const curatedNewest = sortNewestFirst(allArticles.filter((a) => !a.id.startsWith("wp-")));
  const newsroomPool = [...wpOrdered, ...curatedNewest];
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
    const clubArticles = sortByEditorialPriorityThenNewest(
      allArticles.filter((a) => a.club === club && !isHeroArticle(a))
    );
    const clubWp = clubArticles.filter((a) => a.id.startsWith("wp-"));
    const overrideSlug = editorial.clubLeads?.[club];
    const overrideLead = overrideSlug
      ? clubArticles.find((a) => a.slug === overrideSlug)
      : undefined;
    const clubLeadTagged = clubWp.find((a) =>
      hasTagSlug(a, [`${club}-lead`, "club-lead", "desk-lead"])
    );
    const defaultClubLead =
      clubArticles.find((a) => a.slug === DEFAULT_CLUB_LEADS[club]) ||
      clubArticles[0];

    const lead = overrideLead || clubLeadTagged || clubWp[0] || defaultClubLead;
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
