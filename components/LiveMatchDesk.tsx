"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ClubStandings,
  LeagueTableRow,
  MatchEvent,
  MatchResult,
  MatchStatPair,
  UpcomingFixture,
} from "@/lib/types";
import { Calendar, Trophy, Activity, RefreshCw, AlertCircle, Clock } from "lucide-react";

interface LiveMatchDeskProps {
  club?: "arsenal" | "chelsea" | "tottenham" | "all";
  standings?: Record<string, ClubStandings> | ClubStandings;
  className?: string;
}

export default function LiveMatchDesk({
  club = "all",
  standings: initialStandings,
  className = "",
}: LiveMatchDeskProps) {
  const [selectedClub, setSelectedClub] = useState<"arsenal" | "chelsea" | "tottenham">(
    club !== "all" ? club : "arsenal"
  );
  const [venueFilter, setVenueFilter] = useState<"all" | "H" | "A">("all");
  const [standingsState, setStandingsState] = useState<
    Record<string, ClubStandings> | ClubStandings | undefined
  >(initialStandings);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  // Expanded completed match details state
  const [expandedFixtureId, setExpandedFixtureId] = useState<number | null>(null);
  const [matchDetailsCache, setMatchDetailsCache] = useState<
    Record<number, { loading: boolean; events: MatchEvent[]; statistics: MatchStatPair[]; error?: string }>
  >({});

  useEffect(() => {
    setStandingsState(initialStandings);
  }, [initialStandings]);

  const getClubData = useCallback(
    (c: "arsenal" | "chelsea" | "tottenham"): ClubStandings | undefined => {
      if (!standingsState) return undefined;
      if ("club" in standingsState) {
        return standingsState as ClubStandings;
      }
      return (standingsState as Record<string, ClubStandings>)[c];
    },
    [standingsState]
  );

  const currentData = getClubData(selectedClub);
  const hasAnyLiveMatch =
    Boolean(getClubData("arsenal")?.liveMatch) ||
    Boolean(getClubData("chelsea")?.liveMatch) ||
    Boolean(getClubData("tottenham")?.liveMatch);

  const refreshData = useCallback(async () => {
    try {
      setRefreshing(true);
      setFetchError(null);
      const endpoint =
        club !== "all" ? `/api/live-rankings?club=${club}` : "/api/live-rankings";
      const res = await fetch(endpoint);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      if (club !== "all" && json.data) {
        setStandingsState(json.data);
      } else if (json.standings) {
        setStandingsState(json.standings);
      }
      if (json.error && !json.success) {
        setFetchError(json.error);
      }
    } catch {
      setFetchError("Unable to refresh live football data right now.");
    } finally {
      setRefreshing(false);
    }
  }, [club]);

  // Sensible rate-limit-friendly auto-refresh: 60s during live matches, 5 minutes otherwise
  useEffect(() => {
    const intervalMs = hasAnyLiveMatch ? 60_000 : 300_000;
    const timer = setInterval(() => {
      refreshData();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [hasAnyLiveMatch, refreshData]);

  const handleToggleMatchDetails = async (match: MatchResult) => {
    const fId = match.fixtureId;
    if (!fId) return;

    if (expandedFixtureId === fId) {
      setExpandedFixtureId(null);
      return;
    }

    setExpandedFixtureId(fId);
    if (match.events || match.statistics) {
      setMatchDetailsCache((prev) => ({
        ...prev,
        [fId]: {
          loading: false,
          events: match.events || [],
          statistics: match.statistics || [],
        },
      }));
      return;
    }

    if (matchDetailsCache[fId]) return;

    setMatchDetailsCache((prev) => ({
      ...prev,
      [fId]: { loading: true, events: [], statistics: [] },
    }));

    try {
      const res = await fetch(`/api/football/match?fixture=${fId}`);
      const json = await res.json();
      setMatchDetailsCache((prev) => ({
        ...prev,
        [fId]: {
          loading: false,
          events: json.events || [],
          statistics: json.statistics || [],
          error: json.error,
        },
      }));
    } catch {
      setMatchDetailsCache((prev) => ({
        ...prev,
        [fId]: {
          loading: false,
          events: [],
          statistics: [],
          error: "Failed to load match events & statistics.",
        },
      }));
    }
  };

  const getResultBadge = (res: "W" | "L" | "D") => {
    if (res === "W") {
      return { bg: "bg-[#10B981]", text: "text-white", label: "WIN" };
    }
    if (res === "L") {
      return { bg: "bg-[#CE3426]", text: "text-white", label: "LOSS" };
    }
    return { bg: "bg-gray-400", text: "text-white", label: "DRAW" };
  };

  const filteredResults: MatchResult[] = (currentData?.recentResults || []).filter((r) =>
    venueFilter === "all" ? true : r.venueType === venueFilter
  );

  const filteredFixtures: UpcomingFixture[] = (currentData?.upcomingFixtures || []).filter((f) =>
    venueFilter === "all" ? true : f.venueType === venueFilter
  );

  const leagueTable: LeagueTableRow[] = currentData?.leagueTable || [];
  const isUnavailable = currentData?.source === "unavailable" || !currentData;

  return (
    <div className={`w-full bg-white border border-hairline rounded-2xl overflow-hidden ${className}`}>
      {/* Top Header Bar */}
      <div className="bg-[#1D2B45] text-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`w-2 h-2 rounded-full ${
                currentData?.liveMatch ? "bg-[#10B981] animate-pulse" : "bg-gray-400"
              }`}
            ></span>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-300">
              {currentData?.liveMatch ? "LIVE MATCH CENTRE · PREMIER LEAGUE" : "PREMIER LEAGUE MATCH CENTRE"}
            </span>
          </div>
          <h2 className="font-display font-black text-xl sm:text-2xl text-white tracking-tight">
            Live Rankings & Matchday Intelligence
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {club === "all" && (
            <div className="flex items-center gap-1.5 bg-[#142036] p-1 rounded-md border border-[#273859]">
              {(["arsenal", "chelsea", "tottenham"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setSelectedClub(c);
                    setExpandedFixtureId(null);
                  }}
                  className={`px-3 py-1 text-xs font-bold uppercase rounded-md transition-colors cursor-pointer ${
                    selectedClub === c
                      ? "bg-white text-navy shadow-xs"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={refreshData}
            disabled={refreshing}
            title="Refresh live football data"
            className="px-2.5 py-1.5 rounded-md bg-[#142036] hover:bg-[#1f3152] border border-[#273859] text-xs font-bold text-gray-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{refreshing ? "Updating..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 sm:p-6 space-y-6">
        {(isUnavailable || fetchError) && (
          <div className="bg-surface border border-hairline rounded-xl p-3.5 text-xs text-muted flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#CE3426] shrink-0" />
            <span>
              {fetchError ||
                currentData?.error ||
                "Live football data is currently unavailable."}
            </span>
          </div>
        )}

        {/* Active Live Match Centre Banner (only shown when an official live/interrupted fixture is active) */}
        {currentData?.liveMatch && (
          <div className="bg-[#142036] text-white rounded-xl p-4 sm:p-5 border border-[#273859] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="bg-[#10B981] text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-xs tracking-wider">
                  {currentData.liveMatch.statusShort || "LIVE"} · {currentData.liveMatch.minute}
                </span>
                <span className="text-gray-300 font-semibold">
                  {currentData.liveMatch.competition || "Premier League"}
                  {currentData.liveMatch.venue ? ` · ${currentData.liveMatch.venue}` : ""}
                </span>
              </div>
              <span className="text-[11px] font-mono text-gray-300 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {currentData.liveMatch.status}
              </span>
            </div>

            <div className="flex items-center justify-center gap-4 sm:gap-8 py-2 text-center">
              <div className="flex-1 text-right font-display font-black text-base sm:text-xl">
                {currentData.liveMatch.homeTeam}
              </div>
              <div className="px-4 py-1.5 bg-[#1D2B45] rounded-lg border border-[#2B3C5C] font-mono font-black text-xl sm:text-2xl tracking-wider">
                {currentData.liveMatch.homeScore} – {currentData.liveMatch.awayScore}
              </div>
              <div className="flex-1 text-left font-display font-black text-base sm:text-xl">
                {currentData.liveMatch.awayTeam}
              </div>
            </div>

            {/* Live Match Events & Key Stats */}
            {((currentData.liveMatch.events && currentData.liveMatch.events.length > 0) ||
              (currentData.liveMatch.statistics && currentData.liveMatch.statistics.length > 0)) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#273859] text-xs">
                {currentData.liveMatch.events && currentData.liveMatch.events.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-400">
                      MATCH EVENTS
                    </div>
                    <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                      {currentData.liveMatch.events.map((ev, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 text-gray-200">
                          <span>
                            <strong className="font-mono text-white">
                              {ev.elapsed}
                              {ev.extra ? `+${ev.extra}` : ""}&apos;
                            </strong>{" "}
                            · {ev.player}
                            {ev.assist ? ` (${ev.assist})` : ""}
                          </span>
                          <span className="text-[10px] font-bold uppercase text-gray-400 shrink-0">
                            {ev.detail} · {ev.teamName}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {currentData.liveMatch.statistics && currentData.liveMatch.statistics.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-400">
                      MATCH STATISTICS
                    </div>
                    <div className="space-y-1">
                      {currentData.liveMatch.statistics.slice(0, 6).map((stat) => (
                        <div key={stat.type} className="flex items-center justify-between text-gray-200">
                          <span className="font-mono font-bold w-12 text-left">{stat.home ?? "0"}</span>
                          <span className="text-[11px] text-gray-400 text-center flex-1">{stat.type}</span>
                          <span className="font-mono font-bold w-12 text-right">{stat.away ?? "0"}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4 Summary Boxes: Position, Points, Played/GD, Next Fixture */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface border border-hairline rounded-xl p-3.5 sm:p-4 min-h-[110px] flex flex-col justify-between shadow-xs">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted mb-1 flex items-center justify-between">
              <span>LEAGUE POSITION</span>
              <Trophy className="w-3.5 h-3.5 text-muted" />
            </div>
            <div className="font-display font-black text-2xl sm:text-3xl text-navy my-0.5">
              {currentData?.position || "—"}
            </div>
            <div className="text-[11px] font-bold text-muted">
              {selectedClub.toUpperCase()} · Premier League
            </div>
          </div>

          <div className="bg-surface border border-hairline rounded-xl p-3.5 sm:p-4 min-h-[110px] flex flex-col justify-between shadow-xs">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted mb-1 flex items-center justify-between">
              <span>TOTAL POINTS</span>
              <Activity className="w-3.5 h-3.5 text-muted" />
            </div>
            <div className="flex items-baseline gap-2 my-0.5">
              <span className="font-display font-black text-2xl sm:text-3xl text-navy">
                {currentData?.points ?? "—"}
              </span>
              <span className="text-xs font-bold text-muted uppercase">PTS</span>
            </div>
            <div className="text-[10px] font-bold text-[#CE3426] truncate">
              {currentData?.inGameUpdate || "Awaiting table data"}
            </div>
          </div>

          <div className="bg-surface border border-hairline rounded-xl p-3.5 sm:p-4 min-h-[110px] flex flex-col justify-between shadow-xs">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted mb-1">
              PLAYED & GOAL DIFF
            </div>
            <div className="font-display font-black text-2xl sm:text-3xl text-navy my-0.5">
              {currentData?.played ?? "—"}{" "}
              <span className="text-lg font-bold text-muted">
                (
                {currentData?.goalDifference !== undefined
                  ? currentData.goalDifference > 0
                    ? `+${currentData.goalDifference}`
                    : currentData.goalDifference
                  : "—"}
                {" GD)"}
              </span>
            </div>
            <div className="text-[11px] text-muted font-medium">
              {currentData?.won ?? 0}W · {currentData?.drawn ?? 0}D · {currentData?.lost ?? 0}L
            </div>
          </div>

          <div className="bg-[#1D2B45] text-white rounded-xl p-3.5 sm:p-4 min-h-[110px] flex flex-col justify-between shadow-xs">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-400 mb-1 flex items-center justify-between">
              <span>NEXT FIXTURE</span>
              <Calendar className="w-3.5 h-3.5 text-gray-400" />
            </div>
            <div className="my-1">
              {currentData?.nextMatch ? (
                <>
                  <div className="font-display font-black text-lg text-white leading-snug">
                    vs {currentData.nextMatch.opponent}
                  </div>
                  <Link
                    href={`/${selectedClub}/matchday`}
                    className="text-xs text-gray-300 hover:text-white font-medium underline underline-offset-2 transition-colors block cursor-pointer"
                  >
                    {currentData.nextMatch.date}
                  </Link>
                </>
              ) : (
                <div className="text-xs text-gray-300 font-medium">No upcoming fixture scheduled</div>
              )}
            </div>
            <div className="text-[10px] text-gray-400 font-semibold truncate">
              {currentData?.nextMatch?.venue || "—"}
            </div>
          </div>
        </div>

        {/* Venue Filter & Premier League Table Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
          <div className="text-xs font-black uppercase tracking-wider text-navy">
            {selectedClub.toUpperCase()} RECENT RESULTS & UPCOMING FIXTURES
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {leagueTable.length > 0 && (
              <button
                type="button"
                onClick={() => setShowTable((v) => !v)}
                className="px-3 py-1 rounded-md text-[11px] font-bold uppercase border border-hairline bg-surface hover:bg-gray-200 text-navy cursor-pointer transition-colors"
              >
                {showTable ? "Hide League Table" : "Premier League Table"}
              </button>
            )}

            <div className="flex items-center gap-1 text-xs font-bold bg-surface p-1 rounded-md border border-hairline w-fit">
              <span className="text-[10px] font-mono uppercase text-muted px-2">VENUE:</span>
              {(["all", "H", "A"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVenueFilter(v)}
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                    venueFilter === v
                      ? "bg-[#1D2B45] text-white shadow-2xs"
                      : "text-muted hover:text-navy"
                  }`}
                >
                  {v === "all" ? "All" : v === "H" ? "Home (H)" : "Away (A)"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Premier League Standings Table (when toggled) */}
        {showTable && leagueTable.length > 0 && (
          <div className="overflow-x-auto border border-hairline rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface text-[10px] font-mono uppercase text-muted border-b border-hairline">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Club</th>
                  <th className="py-2.5 px-2 text-center">P</th>
                  <th className="py-2.5 px-2 text-center">W</th>
                  <th className="py-2.5 px-2 text-center">D</th>
                  <th className="py-2.5 px-2 text-center">L</th>
                  <th className="py-2.5 px-2 text-center">GD</th>
                  <th className="py-2.5 px-3 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {leagueTable.map((row) => {
                  const isHighlighted =
                    row.clubSlug === "arsenal" ||
                    row.clubSlug === "chelsea" ||
                    row.clubSlug === "tottenham";
                  return (
                    <tr
                      key={row.teamId}
                      className={isHighlighted ? "bg-blue-50/50 font-bold text-navy" : "text-ink"}
                    >
                      <td className="py-2 px-3 font-mono">{row.rank}</td>
                      <td className="py-2 px-3">{row.teamName}</td>
                      <td className="py-2 px-2 text-center font-mono">{row.played}</td>
                      <td className="py-2 px-2 text-center font-mono">{row.win}</td>
                      <td className="py-2 px-2 text-center font-mono">{row.draw}</td>
                      <td className="py-2 px-2 text-center font-mono">{row.loss}</td>
                      <td className="py-2 px-2 text-center font-mono">
                        {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-black">{row.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Results & Fixtures Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Completed Matches (clickable for events & stats) */}
          <div className="lg:col-span-6 space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-muted flex items-center justify-between pb-1 border-b border-hairline">
              <span>COMPLETED MATCHES</span>
              <span className="text-[10px] font-semibold text-muted">
                Click match for timeline & stats
              </span>
            </div>

            <div className="divide-y divide-hairline">
              {filteredResults.length === 0 ? (
                <div className="py-4 text-xs text-muted">No completed matches available.</div>
              ) : (
                filteredResults.map((match) => {
                  const badge = getResultBadge(match.result);
                  const isExpanded =
                    match.fixtureId !== undefined && expandedFixtureId === match.fixtureId;
                  const details = match.fixtureId ? matchDetailsCache[match.fixtureId] : undefined;

                  return (
                    <div key={match.id} className="py-3 text-xs space-y-2">
                      <button
                        type="button"
                        onClick={() => handleToggleMatchDetails(match)}
                        className="w-full flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-surface/60 rounded-md p-1 -m-1 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-md ${badge.bg} ${badge.text} font-display font-black text-xs flex items-center justify-center shrink-0 shadow-2xs`}
                            title={badge.label}
                          >
                            {match.result}
                          </span>
                          <div className="min-w-0">
                            <div className="font-headline font-bold text-sm text-ink truncate">
                              vs {match.opponent}
                            </div>
                            <div className="text-[10px] text-muted font-medium">
                              {match.date} · {match.competition || "Premier League"}
                              {match.round ? ` · ${match.round}` : ""}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-black text-sm text-navy bg-surface px-2 py-0.5 rounded-md border border-hairline">
                            {match.score}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-2xs ${
                              match.venueType === "H"
                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {match.venueType === "H" ? "Home" : "Away"}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="bg-surface border border-hairline rounded-lg p-3 space-y-2.5 text-[11px]">
                          {details?.loading ? (
                            <div className="text-muted">Loading match timeline & statistics...</div>
                          ) : details?.error ? (
                            <div className="text-[#CE3426]">{details.error}</div>
                          ) : (
                            <>
                              {details?.events && details.events.length > 0 ? (
                                <div className="space-y-1">
                                  <div className="font-mono font-bold uppercase text-[10px] text-muted">
                                    TIMELINE & EVENTS
                                  </div>
                                  {details.events.map((ev, i) => (
                                    <div key={i} className="flex items-center justify-between gap-2">
                                      <span>
                                        <strong className="font-mono">
                                          {ev.elapsed}
                                          {ev.extra ? `+${ev.extra}` : ""}&apos;
                                        </strong>{" "}
                                        {ev.player}
                                        {ev.assist ? ` (${ev.assist})` : ""}
                                      </span>
                                      <span className="text-muted text-[10px]">
                                        {ev.detail} · {ev.teamName}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-muted">No event timeline available for this fixture.</div>
                              )}

                              {details?.statistics && details.statistics.length > 0 && (
                                <div className="pt-2 border-t border-hairline space-y-1">
                                  <div className="font-mono font-bold uppercase text-[10px] text-muted">
                                    STATISTICS ({match.homeTeam || "Home"} vs {match.awayTeam || "Away"})
                                  </div>
                                  {details.statistics.slice(0, 6).map((s) => (
                                    <div key={s.type} className="flex items-center justify-between">
                                      <span className="font-mono font-bold w-12">{s.home ?? "0"}</span>
                                      <span className="text-muted text-center flex-1">{s.type}</span>
                                      <span className="font-mono font-bold w-12 text-right">{s.away ?? "0"}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Upcoming Fixtures */}
          <div className="lg:col-span-6 space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-muted flex items-center justify-between pb-1 border-b border-hairline">
              <span>UPCOMING FIXTURES</span>
              <span className="text-[10px] font-semibold text-muted">
                H = Home · A = Away
              </span>
            </div>

            <div className="divide-y divide-hairline">
              {filteredFixtures.length === 0 ? (
                <div className="py-4 text-xs text-muted">No upcoming fixtures available.</div>
              ) : (
                filteredFixtures.map((fix) => (
                  <div
                    key={fix.id}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-md font-display font-black text-xs flex items-center justify-center shrink-0 border ${
                          fix.venueType === "H"
                            ? "bg-blue-50 text-blue-800 border-blue-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                        title={fix.venueType === "H" ? "Home Match" : "Away Match"}
                      >
                        {fix.venueType}
                      </span>

                      <div className="min-w-0">
                        <div className="font-headline font-bold text-sm text-ink truncate">
                          vs {fix.opponent}
                        </div>
                        <div className="text-[10px] text-muted font-medium">
                          {fix.competition}
                          {fix.round ? ` · ${fix.round}` : ""} · {fix.venue}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-xs text-navy">
                        {fix.time}
                      </div>
                      <div className="text-[10px] text-muted">{fix.date}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
