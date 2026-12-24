import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Article, Club, Desk } from "./types";

const VALID_CLUBS = new Set(["arsenal", "chelsea", "tottenham"]);
const VALID_DESKS = new Set(["news", "transfers", "matchday", "features"]);

export function getArticleUrl(
  article: Pick<Article, "slug"> & { club?: Club | string; desk?: Desk | string }
): string {
  const rawClub = (article.club || "").toLowerCase().trim();
  const club = VALID_CLUBS.has(rawClub) ? rawClub : "arsenal";
  const rawDesk = (article.desk || "").toLowerCase().trim();
  const desk = VALID_DESKS.has(rawDesk) ? rawDesk : "news";
  return `/${club}/${desk}/${article.slug}`;
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function parseLondonTimestamp(dateString: string): Date {
  const trimmed = (dateString || "").trim();
  if (!trimmed) return new Date(NaN);

  // If the timestamp already includes Z or an explicit +/- offset, parse directly
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    return new Date(trimmed);
  }

  // Bare WordPress timestamp (e.g. "2026-12-23T09:29:50") is in Europe/London local time
  const match = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/
  );
  if (!match) {
    return new Date(trimmed);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4] ?? 0);
  const minute = Number(match[5] ?? 0);
  const second = Number(match[6] ?? 0);

  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(new Date(utcGuess));

    const getPart = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value ?? 0);
    const londonAsUtc = Date.UTC(
      getPart("year"),
      getPart("month") - 1,
      getPart("day"),
      getPart("hour") % 24,
      getPart("minute"),
      getPart("second")
    );
    const offsetMs = londonAsUtc - utcGuess;
    return new Date(utcGuess - offsetMs);
  } catch {
    return new Date(utcGuess);
  }
}

export function formatPublishedRelative(dateString: string): string {
  try {
    const date = parseLondonTimestamp(dateString);
    if (Number.isNaN(date.getTime())) return dateString;
    const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

    if (diffSeconds < 60) return "Published Just now";
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) {
      return `Published ${diffMinutes} ${diffMinutes === 1 ? "min" : "mins"} ago`;
    }
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return `Published ${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
    }
    const diffDays = Math.floor(diffHours / 24);
    return `Published ${diffDays} ${diffDays === 1 ? "day" : "days"} ago`;
  } catch {
    return dateString;
  }
}

export function formatTimeAgo(dateString: string): string {
  try {
    const date = parseLondonTimestamp(dateString);
    const now = new Date();
    const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffSeconds < 60) return "Just now";
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch (e) {
    return dateString;
  }
}

export function formatUkDateTime(dateString: string): string {
  try {
    const date = parseLondonTimestamp(dateString);
    if (Number.isNaN(date.getTime())) return dateString;
    const datePart = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
    const timePart = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
      .format(date)
      .toUpperCase();
    return `${datePart} · ${timePart} UK time`;
  } catch {
    return dateString;
  }
}

export function formatRelativeUpdate(
  updatedAt?: string,
  publishedAt?: string
): string | null {
  if (!updatedAt || !publishedAt) return null;
  const upd = parseLondonTimestamp(updatedAt);
  const pub = parseLondonTimestamp(publishedAt);
  if (Number.isNaN(upd.getTime()) || Number.isNaN(pub.getTime())) return null;

  // Only show updated indicator if genuinely edited > 60s after publication
  const diffFromPubMs = upd.getTime() - pub.getTime();
  if (diffFromPubMs <= 60 * 1000) return null;

  const diffFromNowSec = Math.floor((Date.now() - upd.getTime()) / 1000);
  if (diffFromNowSec >= 0 && diffFromNowSec < 3600) {
    const mins = Math.max(1, Math.floor(diffFromNowSec / 60));
    return `Updated ${mins} ${mins === 1 ? "minute" : "minutes"} ago`;
  }
  if (diffFromNowSec >= 3600 && diffFromNowSec < 86400) {
    const hrs = Math.floor(diffFromNowSec / 3600);
    return `Updated ${hrs} ${hrs === 1 ? "hour" : "hours"} ago`;
  }

  return `Last updated ${formatUkDateTime(updatedAt)}`;
}

export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch (e) {
    return dateString;
  }
}

export function getClubBorderClass(club: Club | string): string {
  switch (club) {
    case "arsenal":
      return "border-t-[3px] border-[#E8192C]";
    case "chelsea":
      return "border-t-[3px] border-[#1C6BB0]";
    case "tottenham":
      return "border-t-[3px] border-[#24376B]";
    default:
      return "border-t-[3px] border-indigo";
  }
}

export function getClubTextClass(club: Club | string): string {
  switch (club) {
    case "arsenal":
      return "text-[#E8192C]";
    case "chelsea":
      return "text-[#1C6BB0]";
    case "tottenham":
      return "text-[#24376B]";
    default:
      return "text-indigo";
  }
}

export function getGreeting(name = "Vayam"): { greeting: string; period: string } {
  const hour = new Date().getHours();
  if (hour < 12) {
    return { greeting: `Good morning, ${name}`, period: "Morning" };
  } else if (hour < 17) {
    return { greeting: `Good afternoon, ${name}`, period: "Afternoon" };
  } else {
    return { greeting: `Good evening, ${name}`, period: "Evening" };
  }
}
