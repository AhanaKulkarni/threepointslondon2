"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Article } from "@/lib/types";
import {
  ClubKey,
  DEFAULT_EDITORIAL_LAYOUT,
  EditorialLayoutConfig,
  EditorialLayoutState,
} from "@/lib/editorial-layout-types";
import {
  GripVertical,
  Search,
  Save,
  Eye,
  UploadCloud,
  RotateCcw,
  Monitor,
  Tablet,
  Smartphone,
  ExternalLink,
  Image as ImageIcon,
  CheckCircle,
  AlertCircle,
  EyeOff,
  X,
} from "lucide-react";

interface WpMediaItem {
  id: number;
  url: string;
  title: string;
  alt: string;
  credit: string;
}

interface VisualEditorialCmsProps {
  articles: Article[];
  onNotify: (msg: string) => void;
}

const CLUB_META: Record<
  ClubKey,
  { label: string; border: string; badge: string; bg: string }
> = {
  arsenal: {
    label: "ARSENAL",
    border: "border-[#E8192C]",
    badge: "bg-[#E8192C] text-white",
    bg: "bg-red-50/40",
  },
  chelsea: {
    label: "CHELSEA",
    border: "border-[#1C6BB0]",
    badge: "bg-[#1C6BB0] text-white",
    bg: "bg-blue-50/40",
  },
  tottenham: {
    label: "TOTTENHAM",
    border: "border-[#24376B]",
    badge: "bg-[#24376B] text-white",
    bg: "bg-indigo-50/40",
  },
};

export default function VisualEditorialCms({
  articles,
  onNotify,
}: VisualEditorialCmsProps) {
  const [layoutState, setLayoutState] = useState<EditorialLayoutState | null>(null);
  const [draft, setDraft] = useState<EditorialLayoutConfig>(DEFAULT_EDITORIAL_LAYOUT);
  const [storageMode, setStorageMode] = useState<"supabase" | "local-fallback">("local-fallback");
  const [wpEditBaseUrl, setWpEditBaseUrl] = useState("https://cms.threepointslondon.com");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [previewMode, setPreviewMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Library filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [clubFilter, setClubFilter] = useState<"all" | ClubKey>("all");
  const [deskFilter, setDeskFilter] = useState<string>("all");

  // Drag state
  const [draggedArticleSlug, setDraggedArticleSlug] = useState<string | null>(null);
  const [draggedClub, setDraggedClub] = useState<ClubKey | null>(null);
  const [activeDropZone, setActiveDropZone] = useState<string | null>(null);

  // WordPress Media picker state
  const [mediaOpenForSlug, setMediaOpenForSlug] = useState<string | null>(null);
  const [wpMedia, setWpMedia] = useState<WpMediaItem[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);

  const loadLayout = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/layout", { credentials: "include" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Unable to load visual layout state.");
        return;
      }
      setLayoutState(data.state);
      setDraft(data.state.draft || DEFAULT_EDITORIAL_LAYOUT);
      if (data.storageMode) setStorageMode(data.storageMode);
      if (data.wpEditBaseUrl) setWpEditBaseUrl(data.wpEditBaseUrl);
    } catch {
      setErrorMsg("Failed to connect to editorial layout endpoint.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLayout();
  }, []);

  const hasUnsavedChanges = useMemo(() => {
    if (!layoutState) return false;
    return JSON.stringify(draft) !== JSON.stringify(layoutState.draft);
  }, [draft, layoutState]);

  const hasUnpublishedChanges = useMemo(() => {
    if (!layoutState) return false;
    return JSON.stringify(draft) !== JSON.stringify(layoutState.published);
  }, [draft, layoutState]);

  const articleBySlug = useMemo(() => {
    const map = new Map<string, Article>();
    for (const a of articles) map.set(a.slug, a);
    return map;
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (clubFilter !== "all" && a.club !== clubFilter) return false;
      if (deskFilter !== "all" && a.desk !== deskFilter) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.slug.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [articles, searchQuery, clubFilter, deskFilter]);

  const handleSaveDraft = async () => {
    try {
      setSaving(true);
      setErrorMsg(null);
      const res = await fetch("/api/admin/layout", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ draft }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Failed to save draft.");
        return;
      }
      setLayoutState(data.state);
      setDraft(data.state.draft);
      onNotify("Draft layout saved.");
    } catch {
      setErrorMsg("Network error while saving draft.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (
      !confirm(
        "Publish this layout live to Three Points London? The previous live layout will be backed up for one-click restore."
      )
    ) {
      return;
    }
    try {
      setPublishing(true);
      setErrorMsg(null);
      // Save latest draft first so unpublished local edits are included
      await fetch("/api/admin/layout", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ draft }),
      });
      const res = await fetch("/api/admin/layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "publish" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Failed to publish layout.");
        return;
      }
      setLayoutState(data.state);
      setDraft(data.state.draft);
      onNotify("Layout published live!");
    } catch {
      setErrorMsg("Network error while publishing.");
    } finally {
      setPublishing(false);
    }
  };

  const handleRestorePrevious = async () => {
    if (!layoutState?.previous) return;
    if (!confirm("Restore the previous published layout and apply it live?")) return;
    try {
      setPublishing(true);
      const res = await fetch("/api/admin/layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "restore" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Failed to restore previous layout.");
        return;
      }
      setLayoutState(data.state);
      setDraft(data.state.draft);
      onNotify("Previous layout restored.");
    } catch {
      setErrorMsg("Network error while restoring layout.");
    } finally {
      setPublishing(false);
    }
  };

  const assignArticleToSlot = (
    slot: "hero" | "hero-1" | "hero-2" | `club-${ClubKey}`,
    slug: string
  ) => {
    const art = articleBySlug.get(slug);
    if (!art) return;

    if (slot.startsWith("club-")) {
      const targetClub = slot.replace("club-", "") as ClubKey;
      if (art.club !== targetClub) {
        setErrorMsg(
          `Cannot place an ${art.club.toUpperCase()} article in the ${targetClub.toUpperCase()} lead slot.`
        );
        return;
      }
      setErrorMsg(null);
      setDraft((prev) => ({
        ...prev,
        clubLeads: { ...prev.clubLeads, [targetClub]: slug },
      }));
      return;
    }

    setErrorMsg(null);
    if (slot === "hero") {
      setDraft((prev) => ({ ...prev, heroSlug: slug }));
    } else if (slot === "hero-1") {
      setDraft((prev) => ({
        ...prev,
        heroSecondarySlugs: [slug, prev.heroSecondarySlugs[1]],
      }));
    } else if (slot === "hero-2") {
      setDraft((prev) => ({
        ...prev,
        heroSecondarySlugs: [prev.heroSecondarySlugs[0], slug],
      }));
    }
  };

  const reorderClubs = (sourceClub: ClubKey, targetClub: ClubKey) => {
    if (sourceClub === targetClub) return;
    setDraft((prev) => {
      const next = [...prev.clubOrder];
      const fromIdx = next.indexOf(sourceClub);
      const toIdx = next.indexOf(targetClub);
      if (fromIdx === -1 || toIdx === -1) return prev;
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, sourceClub);
      return { ...prev, clubOrder: next };
    });
  };

  const openMediaPicker = async (articleSlug: string) => {
    setMediaOpenForSlug(articleSlug);
    if (wpMedia.length > 0) return;
    setLoadingMedia(true);
    try {
      const res = await fetch("/api/admin/wp-media", { credentials: "include" });
      const data = await res.json();
      if (data.media) setWpMedia(data.media);
    } catch {
      // leave empty gracefully
    } finally {
      setLoadingMedia(false);
    }
  };

  const getWpEditUrl = (article: Article | undefined) => {
    if (!article || !article.id.startsWith("wp-")) return null;
    const wpId = article.id.replace("wp-", "");
    return `${wpEditBaseUrl}/wp-admin/post.php?post=${encodeURIComponent(wpId)}&action=edit`;
  };

  const canvasWidthClass =
    previewMode === "mobile"
      ? "max-w-[390px] mx-auto"
      : previewMode === "tablet"
      ? "max-w-[768px] mx-auto"
      : "w-full";

  if (loading) {
    return (
      <div className="p-10 text-center text-xs font-bold text-muted uppercase tracking-wider">
        Loading Visual Editorial Canvas...
      </div>
    );
  }

  const heroArticle = draft.heroSlug ? articleBySlug.get(draft.heroSlug) : undefined;
  const sec1Article = draft.heroSecondarySlugs[0]
    ? articleBySlug.get(draft.heroSecondarySlugs[0])
    : undefined;
  const sec2Article = draft.heroSecondarySlugs[1]
    ? articleBySlug.get(draft.heroSecondarySlugs[1])
    : undefined;

  return (
    <div className="space-y-5">
      {/* Top Action Toolbar */}
      <div className="bg-white border border-hairline rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-display font-black text-sm uppercase tracking-wider text-navy">
            Visual Editorial Layout CMS
          </span>
          <span
            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
              storageMode === "supabase"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {storageMode === "supabase" ? "Supabase Durable" : "Local Fallback"}
          </span>
          {(hasUnsavedChanges || hasUnpublishedChanges) && (
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-red-100 text-[#E8192C]">
              {hasUnsavedChanges ? "Unsaved Changes" : "Draft Pending Publish"}
            </span>
          )}
        </div>

        {/* Viewport toggles + actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center border border-hairline rounded-lg overflow-hidden bg-surface">
            {(
              [
                { id: "desktop", icon: Monitor, label: "Desktop" },
                { id: "tablet", icon: Tablet, label: "Tablet" },
                { id: "mobile", icon: Smartphone, label: "Mobile" },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setPreviewMode(v.id)}
                  className={`px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    previewMode === v.id
                      ? "bg-navy text-white"
                      : "text-muted hover:text-navy"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{v.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving}
            className="px-3 py-1.5 rounded-lg border border-hairline bg-white hover:bg-surface text-xs font-bold text-navy flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Save Draft"}
          </button>

          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-3 py-1.5 rounded-lg border border-hairline bg-white hover:bg-surface text-xs font-bold text-navy flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>

          {layoutState?.previous && (
            <button
              type="button"
              onClick={handleRestorePrevious}
              disabled={publishing}
              className="px-3 py-1.5 rounded-lg border border-hairline bg-white hover:bg-surface text-xs font-bold text-muted hover:text-navy flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Previous
            </button>
          )}

          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing}
            className="px-3.5 py-1.5 rounded-lg bg-[#E8192C] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            {publishing ? "Publishing..." : "Publish Changes"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-[#E8192C] font-semibold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split Editor: Left Library + Right Visual Canvas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: Searchable & Filterable Article Library */}
        <aside className="xl:col-span-4 bg-white border border-hairline rounded-xl overflow-hidden xl:sticky xl:top-4">
          <div className="p-4 border-b border-hairline bg-surface/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-xs uppercase tracking-wider text-navy">
                Article Library ({filteredArticles.length})
              </h3>
              <span className="text-[10px] font-bold text-muted">
                Drag into any slot →
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search headlines..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-hairline rounded-lg focus:outline-none focus:border-navy"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={clubFilter}
                onChange={(e) => setClubFilter(e.target.value as "all" | ClubKey)}
                className="text-[11px] font-bold bg-white border border-hairline rounded-lg px-2 py-1.5"
              >
                <option value="all">All Clubs</option>
                <option value="arsenal">Arsenal</option>
                <option value="chelsea">Chelsea</option>
                <option value="tottenham">Tottenham</option>
              </select>

              <select
                value={deskFilter}
                onChange={(e) => setDeskFilter(e.target.value)}
                className="text-[11px] font-bold bg-white border border-hairline rounded-lg px-2 py-1.5"
              >
                <option value="all">All Desks</option>
                <option value="news">News</option>
                <option value="transfers">Transfers</option>
                <option value="matchday">Matchday</option>
                <option value="features">Features</option>
              </select>
            </div>
          </div>

          <div className="max-h-[600px] overflow-y-auto divide-y divide-hairline">
            {filteredArticles.map((art) => {
              const clubKey: ClubKey =
                art.club === "chelsea" || art.club === "tottenham"
                  ? art.club
                  : "arsenal";
              const wpUrl = getWpEditUrl(art);
              return (
                <div
                  key={art.id}
                  draggable
                  onDragStart={() => {
                    setDraggedArticleSlug(art.slug);
                    setDraggedClub(null);
                  }}
                  onDragEnd={() => {
                    setDraggedArticleSlug(null);
                    setActiveDropZone(null);
                  }}
                  className="p-3 hover:bg-surface/70 transition-colors cursor-grab active:cursor-grabbing flex items-start gap-2.5"
                >
                  <GripVertical className="w-4 h-4 text-muted shrink-0 mt-1" />
                  {art.imageUrl && (
                    <img
                      src={art.imageUrl}
                      alt=""
                      className="w-14 h-10 object-cover rounded shrink-0 border border-hairline"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span
                        className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${CLUB_META[clubKey].badge}`}
                      >
                        {art.club}
                      </span>
                      <span className="text-[9px] font-bold uppercase text-muted">
                        {art.desk}
                      </span>
                      {art.id.startsWith("wp-") && (
                        <span className="text-[9px] font-bold text-emerald-700">
                          WP
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] font-bold text-ink leading-snug line-clamp-2">
                      {art.title}
                    </p>
                    {wpUrl && (
                      <a
                        href={wpUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo hover:underline mt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Edit in WordPress <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* RIGHT: Central Visual Homepage Canvas */}
        <div className="xl:col-span-8 space-y-5">
          <div
            className={`bg-surface/40 border border-hairline rounded-xl p-4 sm:p-5 transition-all ${canvasWidthClass}`}
          >
            {/* HERO CANVAS */}
            <div className="mb-5">
              <div className="text-[10px] font-black uppercase tracking-wider text-muted mb-2">
                Homepage Hero (3 Exclusive Stories — Zero Duplicates Below)
              </div>
              <div
                className={`grid gap-3 ${
                  previewMode === "mobile" ? "grid-cols-1" : "grid-cols-12"
                }`}
              >
                {/* Primary Hero Slot */}
                <DropSlot
                  className={previewMode === "mobile" ? "" : "col-span-7 min-h-[210px]"}
                  zoneId="hero"
                  label="Main Hero (Shows IMAGO Credit Top-Right)"
                  article={heroArticle}
                  overrideImage={draft.mediaOverrides.hero?.url}
                  isActive={activeDropZone === "hero"}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setActiveDropZone("hero");
                  }}
                  onDragLeave={() => setActiveDropZone(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setActiveDropZone(null);
                    if (draggedArticleSlug) assignArticleToSlot("hero", draggedArticleSlug);
                  }}
                  onClear={() => setDraft((prev) => ({ ...prev, heroSlug: null }))}
                  onPickMedia={() => openMediaPicker("hero")}
                  isPrimaryHero
                />

                {/* 2 Supporting Hero Slots */}
                <div
                  className={
                    previewMode === "mobile"
                      ? "space-y-3"
                      : "col-span-5 flex flex-col gap-3"
                  }
                >
                  {(
                    [
                      { id: "hero-1", label: "Supporting Hero #1", article: sec1Article },
                      { id: "hero-2", label: "Supporting Hero #2", article: sec2Article },
                    ] as const
                  ).map((slot) => (
                    <DropSlot
                      key={slot.id}
                      className="flex-1 min-h-[98px]"
                      zoneId={slot.id}
                      label={slot.label}
                      article={slot.article}
                      isActive={activeDropZone === slot.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setActiveDropZone(slot.id);
                      }}
                      onDragLeave={() => setActiveDropZone(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setActiveDropZone(null);
                        if (draggedArticleSlug) assignArticleToSlot(slot.id, draggedArticleSlug);
                      }}
                      onClear={() =>
                        setDraft((prev) => ({
                          ...prev,
                          heroSecondarySlugs:
                            slot.id === "hero-1"
                              ? [null, prev.heroSecondarySlugs[1]]
                              : [prev.heroSecondarySlugs[0], null],
                        }))
                      }
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* THREE DESKS REORDERABLE CANVAS */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-muted">
                  {draft.copy.threeDesksTitle} (Drag club headers to reorder columns)
                </span>
              </div>
              <div
                className={`grid gap-3 ${
                  previewMode === "mobile" ? "grid-cols-1" : "grid-cols-3"
                }`}
              >
                {draft.clubOrder.map((club) => {
                  const meta = CLUB_META[club];
                  const leadSlug = draft.clubLeads[club];
                  const leadArt = leadSlug ? articleBySlug.get(leadSlug) : undefined;
                  return (
                    <div
                      key={club}
                      draggable
                      onDragStart={() => {
                        setDraggedClub(club);
                        setDraggedArticleSlug(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (draggedClub) setActiveDropZone(`col-${club}`);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedClub) {
                          reorderClubs(draggedClub, club);
                          setDraggedClub(null);
                          setActiveDropZone(null);
                        }
                      }}
                      className={`rounded-lg border-t-4 ${meta.border} border border-hairline bg-white p-2.5 space-y-2 ${
                        activeDropZone === `col-${club}` ? "ring-2 ring-indigo" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between cursor-grab">
                        <span className="font-display font-black text-xs text-navy flex items-center gap-1">
                          <GripVertical className="w-3.5 h-3.5 text-muted" />
                          {meta.label}
                        </span>
                        <span className="text-[9px] font-bold text-muted uppercase">
                          Lead Slot
                        </span>
                      </div>

                      <DropSlot
                        className="min-h-[110px]"
                        zoneId={`club-${club}`}
                        label={`Drop ${meta.label} article`}
                        article={leadArt}
                        isActive={activeDropZone === `club-${club}`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setActiveDropZone(`club-${club}`);
                        }}
                        onDragLeave={() => setActiveDropZone(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setActiveDropZone(null);
                          if (draggedArticleSlug) {
                            assignArticleToSlot(`club-${club}`, draggedArticleSlug);
                          }
                        }}
                        onClear={() =>
                          setDraft((prev) => ({
                            ...prev,
                            clubLeads: { ...prev.clubLeads, [club]: null },
                          }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* MODULE VISIBILITY */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  { key: "numbers", label: "Numbers Behind Football" },
                  { key: "mostRead", label: draft.copy.mostReadTitle },
                  { key: "community", label: draft.copy.communityTitle },
                ] as const
              ).map((mod) => {
                const visible = draft.sectionVisibility[mod.key];
                return (
                  <button
                    key={mod.key}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        sectionVisibility: {
                          ...prev.sectionVisibility,
                          [mod.key]: !visible,
                        },
                      }))
                    }
                    className={`p-3 rounded-lg border text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                      visible
                        ? "bg-white border-hairline text-navy"
                        : "bg-gray-100 border-dashed border-gray-300 text-muted line-through"
                    }`}
                  >
                    <span className="truncate">{mod.label}</span>
                    {visible ? (
                      <Eye className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-muted shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* EDITABLE SITE COPY PANEL */}
          <div className="bg-white border border-hairline rounded-xl p-5 space-y-4">
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-navy border-b border-hairline pb-2">
              Editable Section Headings &amp; Intro Copy
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-muted mb-1">
                  Three Desks Heading
                </label>
                <input
                  type="text"
                  value={draft.copy.threeDesksTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: { ...prev.copy, threeDesksTitle: e.target.value },
                    }))
                  }
                  className="w-full border border-hairline rounded-lg px-2.5 py-1.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-muted mb-1">
                  Most Read Heading
                </label>
                <input
                  type="text"
                  value={draft.copy.mostReadTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: { ...prev.copy, mostReadTitle: e.target.value },
                    }))
                  }
                  className="w-full border border-hairline rounded-lg px-2.5 py-1.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-muted mb-1">
                  Community Heading
                </label>
                <input
                  type="text"
                  value={draft.copy.communityTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: { ...prev.copy, communityTitle: e.target.value },
                    }))
                  }
                  className="w-full border border-hairline rounded-lg px-2.5 py-1.5 font-semibold"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-muted mb-1">
                  Community Subtitle
                </label>
                <input
                  type="text"
                  value={draft.copy.communitySubtitle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: { ...prev.copy, communitySubtitle: e.target.value },
                    }))
                  }
                  className="w-full border border-hairline rounded-lg px-2.5 py-1.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-muted mb-1">
                  About Intro Copy
                </label>
                <input
                  type="text"
                  value={draft.copy.aboutIntro}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: { ...prev.copy, aboutIntro: e.target.value },
                    }))
                  }
                  className="w-full border border-hairline rounded-lg px-2.5 py-1.5 font-semibold"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <h4 className="font-display font-black text-base text-navy">
                Draft Layout Summary Preview
              </h4>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1 text-muted hover:text-navy cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-2.5 text-ink">
              <p>
                <strong>Main Hero:</strong>{" "}
                {heroArticle?.title || "Auto-selected newest lead article"}
              </p>
              <p>
                <strong>Supporting Hero #1:</strong>{" "}
                {sec1Article?.title || "Auto-selected"}
              </p>
              <p>
                <strong>Supporting Hero #2:</strong>{" "}
                {sec2Article?.title || "Auto-selected"}
              </p>
              <p>
                <strong>Club Order:</strong>{" "}
                {draft.clubOrder.map((c) => c.toUpperCase()).join(" → ")}
              </p>
              <p>
                <strong>Visible Modules:</strong>{" "}
                {[
                  draft.sectionVisibility.numbers && "Numbers",
                  draft.sectionVisibility.mostRead && draft.copy.mostReadTitle,
                  draft.sectionVisibility.community && draft.copy.communityTitle,
                ]
                  .filter(Boolean)
                  .join(", ") || "Hero + Three Desks only"}
              </p>
              <p className="text-muted pt-1">
                Last published:{" "}
                {layoutState?.publishedAt
                  ? new Date(layoutState.publishedAt).toLocaleString()
                  : "Using default dynamic layout"}
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-3 py-1.5 border border-hairline rounded-lg text-xs font-bold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPreviewModal(false);
                  handlePublish();
                }}
                className="px-3.5 py-1.5 bg-[#E8192C] text-white rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Publish Live
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WordPress Media Library Picker Modal */}
      {mediaOpenForSlug && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <div>
                <h4 className="font-display font-black text-base text-navy">
                  WordPress Media Library (Attribution Preserved)
                </h4>
                <p className="text-[11px] text-muted">
                  Only verified WordPress CMS assets are permitted so copyright credits remain intact.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMediaOpenForSlug(null)}
                className="p-1 text-muted hover:text-navy cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {loadingMedia ? (
              <div className="py-10 text-center text-xs text-muted font-bold">
                Loading WordPress Media Library...
              </div>
            ) : wpMedia.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted">
                No WordPress media items returned. Upload images directly inside WordPress Media Library.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {wpMedia.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        mediaOverrides: {
                          ...prev.mediaOverrides,
                          [mediaOpenForSlug]: {
                            url: item.url,
                            alt: item.alt,
                            credit: item.credit,
                            mediaId: item.id,
                          },
                        },
                      }));
                      setMediaOpenForSlug(null);
                      onNotify("WordPress media override applied to draft.");
                    }}
                    className="border border-hairline rounded-lg overflow-hidden hover:border-navy text-left cursor-pointer"
                  >
                    <img
                      src={item.url}
                      alt={item.alt || item.title}
                      className="w-full h-24 object-cover"
                    />
                    <div className="p-1.5">
                      <p className="text-[10px] font-bold text-ink truncate">
                        {item.title}
                      </p>
                      {item.credit && (
                        <p className="text-[9px] text-muted truncate">
                          Credit: {item.credit}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface DropSlotProps {
  className?: string;
  zoneId: string;
  label: string;
  article?: Article;
  overrideImage?: string;
  isActive: boolean;
  isPrimaryHero?: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onClear: () => void;
  onPickMedia?: () => void;
}

function DropSlot({
  className = "",
  label,
  article,
  overrideImage,
  isActive,
  isPrimaryHero,
  onDragOver,
  onDragLeave,
  onDrop,
  onClear,
  onPickMedia,
}: DropSlotProps) {
  const imageUrl = overrideImage || article?.imageUrl;
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative rounded-xl overflow-hidden border-2 border-dashed transition-all flex flex-col justify-end ${
        isPrimaryHero
          ? "shadow-[0_10px_28px_-10px_rgba(14,22,38,0.45)]"
          : ""
      } ${
        isActive
          ? "border-[#E8192C] bg-red-50/40 scale-[1.01]"
          : article
          ? "border-navy/30 bg-slate-900"
          : "border-hairline bg-white hover:border-navy/40"
      } ${className}`}
    >
      {imageUrl && (
        <img
          src={imageUrl}
          alt={article?.title || label}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      {article && (
        <div className="absolute inset-0 bg-gradient-to-t from-[#0e1626]/95 via-[#0e1626]/55 to-transparent pointer-events-none" />
      )}

      <div className="relative z-10 p-3 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
              article ? "bg-white/20 text-white" : "bg-surface text-muted"
            }`}
          >
            {label}
          </span>
          <div className="flex items-center gap-1">
            {onPickMedia && (
              <button
                type="button"
                onClick={onPickMedia}
                className="p-1 rounded bg-white/90 text-navy hover:bg-white cursor-pointer"
                aria-label="Choose WordPress Media"
              >
                <ImageIcon className="w-3 h-3" />
              </button>
            )}
            {article && (
              <button
                type="button"
                onClick={onClear}
                className="p-1 rounded bg-white/90 text-[#E8192C] hover:bg-white cursor-pointer"
                aria-label="Reset slot to automatic"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
        {article ? (
          <p className="text-xs font-display font-black text-white leading-snug line-clamp-2">
            {article.title}
          </p>
        ) : (
          <p className="text-[11px] font-semibold text-muted py-3 text-center">
            Auto-selected — or drag an article here
          </p>
        )}
      </div>
    </div>
  );
}
