import fs from "node:fs";
import path from "node:path";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  ClubKey,
  DEFAULT_EDITORIAL_LAYOUT,
  EditorialCopyConfig,
  EditorialLayoutConfig,
  EditorialLayoutState,
  EditorialMediaOverride,
  EditorialTickerItem,
} from "@/lib/editorial-layout-types";

export {
  DEFAULT_EDITORIAL_LAYOUT,
  type ClubKey,
  type EditorialCopyConfig,
  type EditorialLayoutConfig,
  type EditorialLayoutState,
  type EditorialMediaOverride,
  type EditorialTickerItem,
};

const VALID_CLUBS: ClubKey[] = ["arsenal", "chelsea", "tottenham"];
const LOCAL_LAYOUT_FILE = path.join(process.cwd(), "data", "editorial-layout.json");
const TMP_LAYOUT_FILE = path.join("/tmp", "tpl-editorial-layout.json");

function sanitizeTickerItems(raw: unknown): EditorialTickerItem[] {
  if (!Array.isArray(raw)) return [];
  const out: EditorialTickerItem[] = [];
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<EditorialTickerItem>;
    const text = typeof obj.text === "string" ? obj.text.trim().slice(0, 180) : "";
    if (!text) continue;
    const club: ClubKey = VALID_CLUBS.includes(obj.club as ClubKey)
      ? (obj.club as ClubKey)
      : "arsenal";
    const rawLink = typeof obj.link === "string" ? obj.link.trim() : "";
    const safeLink =
      rawLink.startsWith("/") && !rawLink.startsWith("//")
        ? rawLink
        : rawLink.startsWith("https://")
          ? rawLink
          : `/${club}`;
    out.push({
      id: typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : `tk_${Date.now()}_${out.length}`,
      text,
      club,
      link: safeLink,
      active: obj.active !== false,
    });
  }
  return out;
}

function normalizeLayout(raw: unknown): EditorialLayoutConfig {
  const input = (raw && typeof raw === "object" ? raw : {}) as Partial<EditorialLayoutConfig>;
  const sec = Array.isArray(input.heroSecondarySlugs) ? input.heroSecondarySlugs : [];
  const rawOrder = Array.isArray(input.clubOrder) ? input.clubOrder : [];
  const cleanOrder = rawOrder.filter((c): c is ClubKey => VALID_CLUBS.includes(c as ClubKey));
  for (const club of VALID_CLUBS) {
    if (!cleanOrder.includes(club)) cleanOrder.push(club);
  }

  return {
    heroSlug: typeof input.heroSlug === "string" && input.heroSlug.trim() ? input.heroSlug.trim() : null,
    heroSecondarySlugs: [
      typeof sec[0] === "string" && sec[0].trim() ? sec[0].trim() : null,
      typeof sec[1] === "string" && sec[1].trim() ? sec[1].trim() : null,
    ],
    clubLeads: {
      arsenal:
        typeof input.clubLeads?.arsenal === "string" && input.clubLeads.arsenal.trim()
          ? input.clubLeads.arsenal.trim()
          : null,
      chelsea:
        typeof input.clubLeads?.chelsea === "string" && input.clubLeads.chelsea.trim()
          ? input.clubLeads.chelsea.trim()
          : null,
      tottenham:
        typeof input.clubLeads?.tottenham === "string" && input.clubLeads.tottenham.trim()
          ? input.clubLeads.tottenham.trim()
          : null,
    },
    clubOrder: cleanOrder.slice(0, 3),
    sectionVisibility: {
      ticker: input.sectionVisibility?.ticker ?? true,
      numbers: input.sectionVisibility?.numbers ?? true,
      mostRead: input.sectionVisibility?.mostRead ?? true,
      community: input.sectionVisibility?.community ?? true,
    },
    copy: {
      threeDesksTitle:
        typeof input.copy?.threeDesksTitle === "string" && input.copy.threeDesksTitle.trim()
          ? input.copy.threeDesksTitle.trim()
          : DEFAULT_EDITORIAL_LAYOUT.copy.threeDesksTitle,
      mostReadTitle:
        typeof input.copy?.mostReadTitle === "string" && input.copy.mostReadTitle.trim()
          ? input.copy.mostReadTitle.trim()
          : DEFAULT_EDITORIAL_LAYOUT.copy.mostReadTitle,
      communityTitle:
        typeof input.copy?.communityTitle === "string" && input.copy.communityTitle.trim()
          ? input.copy.communityTitle.trim()
          : DEFAULT_EDITORIAL_LAYOUT.copy.communityTitle,
      communitySubtitle:
        typeof input.copy?.communitySubtitle === "string" && input.copy.communitySubtitle.trim()
          ? input.copy.communitySubtitle.trim()
          : DEFAULT_EDITORIAL_LAYOUT.copy.communitySubtitle,
      aboutIntro:
        typeof input.copy?.aboutIntro === "string" && input.copy.aboutIntro.trim()
          ? input.copy.aboutIntro.trim()
          : DEFAULT_EDITORIAL_LAYOUT.copy.aboutIntro,
      contactIntro:
        typeof input.copy?.contactIntro === "string" && input.copy.contactIntro.trim()
          ? input.copy.contactIntro.trim()
          : DEFAULT_EDITORIAL_LAYOUT.copy.contactIntro,
    },
    tickerItems: sanitizeTickerItems(input.tickerItems),
    mediaOverrides:
      input.mediaOverrides && typeof input.mediaOverrides === "object"
        ? sanitizeMediaOverrides(input.mediaOverrides)
        : {},
  };
}

function sanitizeMediaOverrides(
  raw: Record<string, EditorialMediaOverride>
): Record<string, EditorialMediaOverride> {
  const out: Record<string, EditorialMediaOverride> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!val || typeof val !== "object" || typeof val.url !== "string") continue;
    const url = val.url.trim();
    // Only allow relative local assets or WordPress CMS media URLs so attribution cannot be bypassed.
    const isAllowed =
      url.startsWith("/") ||
      url.startsWith("https://cms.threepointslondon.com/") ||
      url.startsWith("https://www.threepointslondon.com/");
    if (!isAllowed) continue;
    out[key] = {
      url,
      alt: typeof val.alt === "string" ? val.alt.trim() : undefined,
      credit: typeof val.credit === "string" ? val.credit.trim() : undefined,
      mediaId: typeof val.mediaId === "number" ? val.mediaId : undefined,
    };
  }
  return out;
}

export function getLayoutStorageMode(): "supabase" | "local-fallback" {
  return createAdminSupabaseClient() ? "supabase" : "local-fallback";
}

function readLocalState(): EditorialLayoutState {
  for (const file of [LOCAL_LAYOUT_FILE, TMP_LAYOUT_FILE]) {
    try {
      if (fs.existsSync(file)) {
        const parsed = JSON.parse(fs.readFileSync(file, "utf-8")) as Partial<EditorialLayoutState>;
        return {
          draft: normalizeLayout(parsed.draft),
          published: normalizeLayout(parsed.published),
          previous: parsed.previous ? normalizeLayout(parsed.previous) : null,
          updatedBy: parsed.updatedBy || null,
          publishedBy: parsed.publishedBy || null,
          draftUpdatedAt: parsed.draftUpdatedAt || null,
          publishedAt: parsed.publishedAt || null,
        };
      }
    } catch {
      // continue
    }
  }
  return {
    draft: normalizeLayout(DEFAULT_EDITORIAL_LAYOUT),
    published: normalizeLayout(DEFAULT_EDITORIAL_LAYOUT),
    previous: null,
    updatedBy: null,
    publishedBy: null,
    draftUpdatedAt: null,
    publishedAt: null,
  };
}

function writeLocalState(state: EditorialLayoutState): void {
  const payload = JSON.stringify(state, null, 2);
  try {
    fs.mkdirSync(path.dirname(LOCAL_LAYOUT_FILE), { recursive: true });
    fs.writeFileSync(LOCAL_LAYOUT_FILE, payload, "utf-8");
  } catch {
    try {
      fs.writeFileSync(TMP_LAYOUT_FILE, payload, "utf-8");
    } catch {
      // ignore readonly fallback
    }
  }
}

export async function getEditorialLayoutState(): Promise<EditorialLayoutState> {
  const supabase = createAdminSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("editorial_layouts")
        .select("*")
        .eq("id", "homepage")
        .maybeSingle();

      if (!error && data) {
        return {
          draft: normalizeLayout(data.draft_layout),
          published: normalizeLayout(data.published_layout),
          previous: data.previous_layout ? normalizeLayout(data.previous_layout) : null,
          updatedBy: data.updated_by || null,
          publishedBy: data.published_by || null,
          draftUpdatedAt: data.draft_updated_at || null,
          publishedAt: data.published_at || null,
        };
      }
    } catch {
      // fallback below
    }
  }
  return readLocalState();
}

export async function getPublishedEditorialLayout(): Promise<EditorialLayoutConfig> {
  const state = await getEditorialLayoutState();
  return state.published;
}

export async function saveDraftLayout(
  layoutInput: Partial<EditorialLayoutConfig>,
  updatedBy: string
): Promise<EditorialLayoutState> {
  const current = await getEditorialLayoutState();
  const nextDraft = normalizeLayout({
    ...current.draft,
    ...layoutInput,
    clubLeads: {
      ...current.draft.clubLeads,
      ...(layoutInput.clubLeads || {}),
    },
    sectionVisibility: {
      ...current.draft.sectionVisibility,
      ...(layoutInput.sectionVisibility || {}),
    },
    copy: {
      ...current.draft.copy,
      ...(layoutInput.copy || {}),
    },
    mediaOverrides: {
      ...current.draft.mediaOverrides,
      ...(layoutInput.mediaOverrides || {}),
    },
  });

  const now = new Date().toISOString();
  const supabase = createAdminSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("editorial_layouts").upsert(
      {
        id: "homepage",
        draft_layout: nextDraft,
        published_layout: current.published,
        previous_layout: current.previous,
        updated_by: updatedBy,
        published_by: current.publishedBy,
        draft_updated_at: now,
        published_at: current.publishedAt,
        updated_at: now,
      },
      { onConflict: "id" }
    );
    if (!error) {
      return {
        ...current,
        draft: nextDraft,
        updatedBy,
        draftUpdatedAt: now,
      };
    }
  }

  const nextState: EditorialLayoutState = {
    ...current,
    draft: nextDraft,
    updatedBy,
    draftUpdatedAt: now,
  };
  writeLocalState(nextState);
  return nextState;
}

export async function publishDraftLayout(
  publishedBy: string
): Promise<EditorialLayoutState> {
  const current = await getEditorialLayoutState();
  const now = new Date().toISOString();
  const nextState: EditorialLayoutState = {
    draft: current.draft,
    published: current.draft,
    previous: current.published,
    updatedBy: current.updatedBy || publishedBy,
    publishedBy,
    draftUpdatedAt: current.draftUpdatedAt || now,
    publishedAt: now,
  };

  const supabase = createAdminSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("editorial_layouts").upsert(
      {
        id: "homepage",
        draft_layout: nextState.draft,
        published_layout: nextState.published,
        previous_layout: nextState.previous,
        updated_by: nextState.updatedBy,
        published_by: publishedBy,
        draft_updated_at: nextState.draftUpdatedAt,
        published_at: now,
        updated_at: now,
      },
      { onConflict: "id" }
    );
    if (!error) return nextState;
  }

  writeLocalState(nextState);
  return nextState;
}

export async function restorePreviousLayout(
  restoredBy: string
): Promise<EditorialLayoutState> {
  const current = await getEditorialLayoutState();
  if (!current.previous) return current;

  const now = new Date().toISOString();
  const nextState: EditorialLayoutState = {
    draft: current.previous,
    published: current.previous,
    previous: current.published,
    updatedBy: restoredBy,
    publishedBy: restoredBy,
    draftUpdatedAt: now,
    publishedAt: now,
  };

  const supabase = createAdminSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("editorial_layouts").upsert(
      {
        id: "homepage",
        draft_layout: nextState.draft,
        published_layout: nextState.published,
        previous_layout: nextState.previous,
        updated_by: restoredBy,
        published_by: restoredBy,
        draft_updated_at: now,
        published_at: now,
        updated_at: now,
      },
      { onConflict: "id" }
    );
    if (!error) return nextState;
  }

  writeLocalState(nextState);
  return nextState;
}
