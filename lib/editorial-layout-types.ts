export type ClubKey = "arsenal" | "chelsea" | "tottenham";

export interface EditorialTickerItem {
  id: string;
  text: string;
  club: ClubKey;
  link: string;
  active: boolean;
}

export interface EditorialCopyConfig {
  threeDesksTitle: string;
  mostReadTitle: string;
  communityTitle: string;
  communitySubtitle: string;
  aboutIntro: string;
  contactIntro: string;
}

export interface EditorialMediaOverride {
  url: string;
  alt?: string;
  credit?: string;
  mediaId?: number;
}

export interface EditorialLayoutConfig {
  heroSlug: string | null;
  heroSecondarySlugs: [string | null, string | null];
  clubLeads: Record<ClubKey, string | null>;
  clubOrder: ClubKey[];
  sectionVisibility: {
    ticker?: boolean;
    numbers: boolean;
    mostRead: boolean;
    community: boolean;
  };
  copy: EditorialCopyConfig;
  tickerItems?: EditorialTickerItem[];
  mediaOverrides: Record<string, EditorialMediaOverride>;
}

export interface EditorialLayoutState {
  draft: EditorialLayoutConfig;
  published: EditorialLayoutConfig;
  previous: EditorialLayoutConfig | null;
  updatedBy: string | null;
  publishedBy: string | null;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
}

export const DEFAULT_EDITORIAL_LAYOUT: EditorialLayoutConfig = {
  heroSlug: null,
  heroSecondarySlugs: [null, null],
  clubLeads: {
    arsenal: null,
    chelsea: null,
    tottenham: null,
  },
  clubOrder: ["arsenal", "chelsea", "tottenham"],
  sectionVisibility: {
    ticker: true,
    numbers: true,
    mostRead: true,
    community: true,
  },
  copy: {
    threeDesksTitle: "THE THREE DESKS",
    mostReadTitle: "MOST READ",
    communityTitle: "COMMUNITY",
    communitySubtitle:
      "Supporter debates across Arsenal, Chelsea and Tottenham.",
    aboutIntro:
      "Independent football journalism built around sourcing, not speed.",
    contactIntro:
      "Tell us what you have in mind and our founder Vayam Lahoti will come back to you. All fields are required.",
  },
  tickerItems: [],
  mediaOverrides: {},
};
