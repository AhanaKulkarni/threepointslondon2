export type ClubKey = "arsenal" | "chelsea" | "tottenham";

export interface EditorialCopyConfig {
  threeDesksTitle: string;
  mostReadTitle: string;
  communityTitle: string;
  communitySubtitle: string;
  aboutIntro: string;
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
    numbers: boolean;
    mostRead: boolean;
    community: boolean;
  };
  copy: EditorialCopyConfig;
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
  },
  mediaOverrides: {},
};
