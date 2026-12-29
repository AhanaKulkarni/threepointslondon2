"use client";

import React, { useEffect, useState } from "react";
import { Article } from "@/lib/types";
import {
  ClubKey,
  DEFAULT_EDITORIAL_LAYOUT,
  EditorialLayoutConfig,
  EditorialLayoutState,
  EditorialTickerItem,
} from "@/lib/editorial-layout-types";
import { getArticleUrl } from "@/lib/utils";
import {
  Save,
  UploadCloud,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Type,
  Radio,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

interface TextAndLinksEditorProps {
  articles: Article[];
  onNotify: (msg: string) => void;
}

export default function TextAndLinksEditor({
  articles,
  onNotify,
}: TextAndLinksEditorProps) {
  const [layoutState, setLayoutState] = useState<EditorialLayoutState | null>(null);
  const [draft, setDraft] = useState<EditorialLayoutConfig>(DEFAULT_EDITORIAL_LAYOUT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [storageMode, setStorageMode] = useState<string>("supabase");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const loadLayout = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/layout", { credentials: "include" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Could not load site text & links configuration.");
        return;
      }
      setStorageMode(data.storageMode || "supabase");
      setLayoutState(data.state);
      setDraft(data.state.draft);
      setDirty(false);
    } catch {
      setErrorMsg("Network error loading editorial configuration.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLayout();
  }, []);

  const tickerItems: EditorialTickerItem[] = draft.tickerItems || [];

  const updateTickerItem = (index: number, patch: Partial<EditorialTickerItem>) => {
    setDirty(true);
    setDraft((prev) => {
      const next = [...(prev.tickerItems || [])];
      next[index] = { ...next[index], ...patch };
      return { ...prev, tickerItems: next };
    });
  };

  const addTickerItem = () => {
    setDirty(true);
    const newItem: EditorialTickerItem = {
      id: `tk_${Date.now()}`,
      text: "New breaking news headline",
      club: "arsenal",
      link: "/arsenal",
      active: true,
    };
    setDraft((prev) => ({
      ...prev,
      tickerItems: [newItem, ...(prev.tickerItems || [])],
    }));
  };

  const removeTickerItem = (index: number) => {
    setDirty(true);
    setDraft((prev) => ({
      ...prev,
      tickerItems: (prev.tickerItems || []).filter((_, i) => i !== index),
    }));
  };

  const moveTickerItem = (index: number, dir: -1 | 1) => {
    setDirty(true);
    setDraft((prev) => {
      const next = [...(prev.tickerItems || [])];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, tickerItems: next };
    });
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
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
      setDirty(false);
      onNotify("Text & Links draft saved.");
    } catch {
      setErrorMsg("Network error saving draft.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!confirm("Publish these text, link, and Breaking News changes live to threepointslondon.com?")) {
      return;
    }
    setPublishing(true);
    setErrorMsg(null);
    try {
      if (dirty) {
        const saveRes = await fetch("/api/admin/layout", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ draft }),
        });
        if (!saveRes.ok) throw new Error("Failed to save draft before publishing.");
      }
      const res = await fetch("/api/admin/layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "publish" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Publish failed.");
        return;
      }
      setLayoutState(data.state);
      setDraft(data.state.draft);
      setDirty(false);
      onNotify("Published live to Three Points London!");
    } catch {
      setErrorMsg("Error publishing changes.");
    } finally {
      setPublishing(false);
    }
  };

  const handleRestore = async () => {
    if (!layoutState?.previous) return;
    if (!confirm("Restore the previously published version of your website text & layout?")) return;
    setPublishing(true);
    try {
      const res = await fetch("/api/admin/layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "restore" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLayoutState(data.state);
        setDraft(data.state.draft);
        setDirty(false);
        onNotify("Previous published version restored.");
      }
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-xs text-muted">Loading Text &amp; Links Editor...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="bg-white border border-hairline rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-black text-xl text-navy flex items-center gap-2">
            <Type className="w-5 h-5 text-indigo" />
            Edit Text &amp; Links
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Storage: <strong className="text-navy uppercase">{storageMode}</strong>
            {dirty && (
              <span className="ml-2 text-amber-700 font-bold">• Unsaved changes</span>
            )}
            {!dirty && layoutState?.publishedAt && (
              <span className="ml-2 text-emerald-700 font-semibold inline-flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Last published {new Date(layoutState.publishedAt).toLocaleString()}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {layoutState?.previous && (
            <button
              type="button"
              onClick={handleRestore}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-hairline hover:bg-surface text-navy text-xs font-bold rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Previous
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface hover:bg-gray-200 border border-hairline text-navy text-xs font-bold rounded-md cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Save Draft"}
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#E8192C] hover:bg-red-700 text-white text-xs font-extrabold uppercase tracking-wider rounded-md cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            {publishing ? "Publishing..." : "Publish Changes"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* A. BREAKING NEWS TICKER EDITOR */}
      <section className="bg-white border border-hairline rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-black text-base uppercase tracking-wider text-navy flex items-center gap-2">
              <Radio className="w-4 h-4 text-ember" />
              Breaking News Ticker
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Headlines scroll live across the top bar of the entire website. Leave empty to use the default ticker.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={draft.sectionVisibility.ticker !== false}
                onChange={(e) => {
                  setDirty(true);
                  setDraft((prev) => ({
                    ...prev,
                    sectionVisibility: {
                      ...prev.sectionVisibility,
                      ticker: e.target.checked,
                    },
                  }));
                }}
              />
              Show Ticker
            </label>
            <button
              type="button"
              onClick={addTickerItem}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-navy hover:bg-indigo text-white text-xs font-bold rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Headline
            </button>
          </div>
        </div>

        {/* Live Preview Bar */}
        {tickerItems.filter((t) => t.active).length > 0 && (
          <div className="bg-[#1D2B45] text-white rounded-md px-4 py-2 text-xs flex items-center gap-3 overflow-x-auto whitespace-nowrap">
            <span className="font-black uppercase text-[10px] tracking-wider flex items-center gap-1.5 shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#CE3426]" />
              LIVE PREVIEW
            </span>
            {tickerItems
              .filter((t) => t.active)
              .map((t) => (
                <span key={t.id} className="inline-flex items-center gap-2">
                  <span>{t.text}</span>
                  <span className="text-[#CE3426]">•</span>
                </span>
              ))}
          </div>
        )}

        {tickerItems.length === 0 ? (
          <div className="py-6 text-center bg-surface border border-dashed border-hairline rounded-lg text-xs text-muted">
            No custom ticker headlines added yet. Click <strong>Add Headline</strong> to override the default Breaking News bar.
          </div>
        ) : (
          <div className="space-y-3">
            {tickerItems.map((item, idx) => (
              <div
                key={item.id}
                className="bg-surface/60 border border-hairline rounded-lg p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
              >
                <div className="lg:col-span-5">
                  <label className="block text-[10px] font-black uppercase text-muted mb-1">
                    Display Text
                  </label>
                  <input
                    type="text"
                    value={item.text}
                    onChange={(e) => updateTickerItem(idx, { text: e.target.value })}
                    className="w-full bg-white border border-hairline rounded px-3 py-1.5 text-xs text-ink"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-muted mb-1">
                    Club
                  </label>
                  <select
                    value={item.club}
                    onChange={(e) =>
                      updateTickerItem(idx, { club: e.target.value as ClubKey })
                    }
                    className="w-full bg-white border border-hairline rounded px-2.5 py-1.5 text-xs text-ink"
                  >
                    <option value="arsenal">Arsenal</option>
                    <option value="chelsea">Chelsea</option>
                    <option value="tottenham">Tottenham</option>
                  </select>
                </div>
                <div className="lg:col-span-3">
                  <label className="block text-[10px] font-black uppercase text-muted mb-1">
                    Destination (Article or URL)
                  </label>
                  <select
                    value={
                      articles.some((a) => getArticleUrl(a) === item.link)
                        ? item.link
                        : "__custom__"
                    }
                    onChange={(e) => {
                      if (e.target.value !== "__custom__") {
                        updateTickerItem(idx, { link: e.target.value });
                      }
                    }}
                    className="w-full bg-white border border-hairline rounded px-2.5 py-1.5 text-xs text-ink mb-1"
                  >
                    <option value="__custom__">Custom link below</option>
                    {articles.slice(0, 25).map((a) => (
                      <option key={a.id} value={getArticleUrl(a)}>
                        {a.club.toUpperCase()} — {a.title.slice(0, 40)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={item.link}
                    onChange={(e) => updateTickerItem(idx, { link: e.target.value })}
                    placeholder="/arsenal or https://..."
                    className="w-full bg-white border border-hairline rounded px-2.5 py-1 text-[11px] text-ink"
                  />
                </div>
                <div className="lg:col-span-2 flex items-center justify-end gap-1.5 pt-4 lg:pt-0">
                  <button
                    type="button"
                    onClick={() => updateTickerItem(idx, { active: !item.active })}
                    className={`px-2 py-1 rounded text-[10px] font-bold uppercase cursor-pointer ${
                      item.active
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {item.active ? "On" : "Off"}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveTickerItem(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 bg-white border border-hairline rounded disabled:opacity-40 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveTickerItem(idx, 1)}
                    disabled={idx === tickerItems.length - 1}
                    className="p-1.5 bg-white border border-hairline rounded disabled:opacity-40 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTickerItem(idx)}
                    className="p-1.5 bg-red-50 border border-red-200 text-red-700 rounded cursor-pointer"
                    title="Remove headline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* B. HOMEPAGE & SITE COPY EDITOR */}
      <section className="bg-white border border-hairline rounded-xl p-5 sm:p-6 space-y-4">
        <h3 className="font-display font-black text-base uppercase tracking-wider text-navy">
          Section Headings &amp; Supporting Copy
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-navy mb-1">
              Three Desks Heading
            </label>
            <input
              type="text"
              value={draft.copy.threeDesksTitle}
              onChange={(e) => {
                setDirty(true);
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, threeDesksTitle: e.target.value },
                }));
              }}
              className="w-full bg-surface border border-hairline rounded-md px-3 py-2 text-xs text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy mb-1">
              Most Read Heading
            </label>
            <input
              type="text"
              value={draft.copy.mostReadTitle}
              onChange={(e) => {
                setDirty(true);
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, mostReadTitle: e.target.value },
                }));
              }}
              className="w-full bg-surface border border-hairline rounded-md px-3 py-2 text-xs text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy mb-1">
              Community Heading
            </label>
            <input
              type="text"
              value={draft.copy.communityTitle}
              onChange={(e) => {
                setDirty(true);
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, communityTitle: e.target.value },
                }));
              }}
              className="w-full bg-surface border border-hairline rounded-md px-3 py-2 text-xs text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy mb-1">
              Community Subtitle
            </label>
            <input
              type="text"
              value={draft.copy.communitySubtitle}
              onChange={(e) => {
                setDirty(true);
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, communitySubtitle: e.target.value },
                }));
              }}
              className="w-full bg-surface border border-hairline rounded-md px-3 py-2 text-xs text-ink"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-navy mb-1">
              About Page Intro Line
            </label>
            <textarea
              rows={2}
              value={draft.copy.aboutIntro}
              onChange={(e) => {
                setDirty(true);
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, aboutIntro: e.target.value },
                }));
              }}
              className="w-full bg-surface border border-hairline rounded-md px-3 py-2 text-xs text-ink"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-navy mb-1">
              Contact Page Intro Line
            </label>
            <textarea
              rows={2}
              value={draft.copy.contactIntro || ""}
              onChange={(e) => {
                setDirty(true);
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, contactIntro: e.target.value },
                }));
              }}
              className="w-full bg-surface border border-hairline rounded-md px-3 py-2 text-xs text-ink"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
