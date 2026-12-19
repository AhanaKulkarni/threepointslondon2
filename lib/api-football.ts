import "server-only";
import {
  ClubStandings,
  LeagueTableRow,
  MatchEvent,
  MatchResult,
  MatchStatPair,
  UpcomingFixture,
} from "@/lib/types";

export type ClubKey = "arsenal" | "chelsea" | "tottenham";

const API_BASE = "https://v3.football.api-sports.io";
const PREMIER_LEAGUE_ID = 39;
const REQUEST_TIMEOUT_MS = 8000;

export const CLUB_TEAM_IDS: Record<ClubKey, number> = {
  arsenal: 42,
  chelsea: 49,
  tottenham: 47,
};

const TEAM_ID_TO_CLUB: Record<number, ClubKey> = {
  42: "arsenal",
  49: "chelsea",
  47: "tottenham",
};

// Official API-Football v3 status classifications
export const LIVE_STATUSES = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE"]);
export const INTERRUPTED_STATUSES = new Set(["SUSP", "INT"]);
export const FINISHED_STATUSES = new Set(["FT", "AET", "PEN"]);
export const DISRUPTED_STATUSES = new Set(["PST", "CANC", "ABD", "AWD", "WO"]);
export const SCHEDULED_STATUSES = new Set(["NS", "TBD"]);

// Raw API-Football v3 response interfaces (subset used by mappers)
export interface ApiFootballEnvelope<T> {
  get?: string;
  parameters?: Record<string, string>;
  errors?: Record<string, string> | string[];
  results?: number;
  response?: T[];
}

export interface ApiFootballFixtureItem {
  fixture: {
    id: number;
    date: string;
    timestamp: number;
    venue?: { id?: number | null; name?: string | null; city?: string | null };
    status: {
      long: string;
      short: string;
      elapsed: number | null;
      extra?: number | null;
    };
  };
  league: {
    id: number;
    name: string;
    country?: string;
    season: number;
    round?: string;
  };
  teams: {
    home: { id: number; name: string; winner?: boolean | null };
    away: { id: number; name: string; winner?: boolean | null };
  };
  goals: {
    home: number | null;
    away: number | null;
  };
  score?: {
    halftime?: { home: number | null; away: number | null };
    fulltime?: { home: number | null; away: number | null };
    extratime?: { home: number | null; away: number | null };
    penalty?: { home: number | null; away: number | null };
  };
}

export interface ApiFootballStandingRow {
  rank: number;
  team: { id: number; name: string };
  points: number;
  goalsDiff: number;
  form?: string;
  all: {
    played: number;
    win: number;
    draw: number;
    lose: number;
    goals: { for: number; against: number };
  };
}

export interface ApiFootballEventItem {
  time: { elapsed: number; extra?: number | null };
  team: { id: number; name: string };
  player: { id?: number | null; name?: string | null };
  assist?: { id?: number | null; name?: string | null };
  type: string;
  detail: string;
}

export interface ApiFootballStatTeamBlock {
  team: { id: number; name: string };
  statistics: Array<{ type: string; value: string | number | null }>;
}

/**
 * Reads the server-only API-Football key from environment variables.
 * Never exposes, logs, or returns the key value.
 */
function getApiKey(): string | null {
  return (
    process.env.API_FOOTBALL_KEY ||
    process.env.APISPORTS_API_KEY ||
    process.env.API_SPORTS_KEY ||
    process.env.FOOTBALL_API_KEY ||
    null
  );
}

export function isApiFootballConfigured(): boolean {
  return Boolean(getApiKey());
}

/**
 * Computes the European football season year (e.g. Aug 2026 -> May 2027 is season 2026).
 */
export function getCurrentFootballSeason(now: Date = new Date()): number {
  const month = now.getUTCMonth(); // 0-based: 7 = August
  const year = now.getUTCFullYear();
  return month >= 7 ? year : year - 1;
}

function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function formatLondonDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

function formatLondonTime(isoDate: string, statusShort?: string): string {
  if (statusShort === "TBD") return "TBD";
  if (statusShort === "PST") return "Postponed";
  if (statusShort === "CANC") return "Cancelled";
  if (statusShort === "SUSP") return "Suspended";
  if (statusShort === "ABD") return "Abandoned";
  try {
    const t = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(isoDate));
    return `${t} UK`;
  } catch {
    return "TBD";
  }
}

/**
 * Low-level server-only API-Football v3 fetch wrapper with Next.js ISR caching,
 * timeout protection, and rate-limit/error handling.
 */
async function apiFootballGet<T>(
  path: string,
  params: Record<string, string | number>,
  revalidateSeconds: number
): Promise<{ ok: boolean; data: T[]; error?: string; rateLimited?: boolean }> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      ok: false,
      data: [],
      error: "API-Football key is not configured on the server.",
    };
  }

  const url = new URL(`${API_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }

  try {
    const res = await fetch(url.toString(), {
      headers: {
        "x-apisports-key": apiKey,
        Accept: "application/json",
      },
      next: { revalidate: revalidateSeconds },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (res.status === 429) {
      return {
        ok: false,
        data: [],
        rateLimited: true,
        error: "API-Football rate limit reached. Showing cached or unavailable state.",
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        data: [],
        error: `API-Football returned HTTP ${res.status}.`,
      };
    }

    const json = (await res.json()) as ApiFootballEnvelope<T>;

    if (json.errors && !Array.isArray(json.errors) && Object.keys(json.errors).length > 0) {
      const firstErr = Object.values(json.errors)[0];
      return {
        ok: false,
        data: [],
        error: firstErr || "API-Football returned an error response.",
      };
    }

    if (Array.isArray(json.errors) && json.errors.length > 0) {
      return {
        ok: false,
        data: [],
        error: json.errors[0],
      };
    }

    return {
      ok: true,
      data: json.response || [],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Network error contacting API-Football";
    return {
      ok: false,
      data: [],
      error: message,
    };
  }
}

export function mapStandingRow(row: ApiFootballStandingRow): LeagueTableRow {
  return {
    rank: row.rank,
    teamId: row.team.id,
    teamName: row.team.name,
    clubSlug: TEAM_ID_TO_CLUB[row.team.id],
    played: row.all.played,
    win: row.all.win,
    draw: row.all.draw,
    loss: row.all.lose,
    goalsFor: row.all.goals.for,
    goalsAgainst: row.all.goals.against,
    goalDifference: row.goalsDiff,
    points: row.points,
    form: row.form,
  };
}

export function mapUpcomingFixture(item: ApiFootballFixtureItem, teamId: number): UpcomingFixture {
  const isHome = item.teams.home.id === teamId;
  const opponent = isHome ? item.teams.away.name : item.teams.home.name;
  const short = item.fixture.status.short;

  return {
    id: `fix-${item.fixture.id}`,
    fixtureId: item.fixture.id,
    opponent,
    venueType: isHome ? "H" : "A",
    date: formatLondonDate(item.fixture.date),
    time: formatLondonTime(item.fixture.date, short),
    timestamp: item.fixture.timestamp,
    competition: item.league.name,
    round: item.league.round,
    venue: item.fixture.venue?.name || "Venue TBC",
    statusShort: short,
    statusLong: item.fixture.status.long,
  };
}

export function mapCompletedFixture(
  item: ApiFootballFixtureItem,
  teamId: number,
  events?: MatchEvent[],
  statistics?: MatchStatPair[]
): MatchResult {
  const isHome = item.teams.home.id === teamId;
  const opponent = isHome ? item.teams.away.name : item.teams.home.name;
  const homeGoals = item.goals.home ?? 0;
  const awayGoals = item.goals.away ?? 0;
  const teamGoals = isHome ? homeGoals : awayGoals;
  const oppGoals = isHome ? awayGoals : homeGoals;

  let result: "W" | "L" | "D" = "D";
  if (teamGoals > oppGoals) result = "W";
  else if (teamGoals < oppGoals) result = "L";

  return {
    id: `res-${item.fixture.id}`,
    fixtureId: item.fixture.id,
    opponent,
    venueType: isHome ? "H" : "A",
    result,
    score: `${homeGoals}–${awayGoals}`,
    date: formatLondonDate(item.fixture.date),
    competition: item.league.name,
    round: item.league.round,
    venue: item.fixture.venue?.name || undefined,
    statusShort: item.fixture.status.short,
    homeTeam: item.teams.home.name,
    awayTeam: item.teams.away.name,
    homeScore: item.goals.home,
    awayScore: item.goals.away,
    events,
    statistics,
  };
}

export function mapLiveFixture(
  item: ApiFootballFixtureItem,
  events?: MatchEvent[],
  statistics?: MatchStatPair[]
): NonNullable<ClubStandings["liveMatch"]> {
  const short = item.fixture.status.short;
  const elapsed = item.fixture.status.elapsed;
  const minute =
    short === "HT"
      ? "HT"
      : short === "SUSP"
      ? "SUSP"
      : short === "INT"
      ? "INT"
      : elapsed !== null && elapsed !== undefined
      ? `${elapsed}'`
      : short;

  return {
    fixtureId: item.fixture.id,
    status: item.fixture.status.long || short,
    statusShort: short,
    minute,
    elapsed,
    homeTeam: item.teams.home.name,
    awayTeam: item.teams.away.name,
    homeScore: item.goals.home ?? 0,
    awayScore: item.goals.away ?? 0,
    competition: item.league.name,
    venue: item.fixture.venue?.name || undefined,
    events,
    statistics,
  };
}

export function mapFixtureEvents(raw: ApiFootballEventItem[]): MatchEvent[] {
  return raw.map((ev) => ({
    elapsed: ev.time.elapsed,
    extra: ev.time.extra ?? null,
    teamId: ev.team.id,
    teamName: ev.team.name,
    player: ev.player?.name || "Unknown",
    assist: ev.assist?.name || null,
    type: ev.type,
    detail: ev.detail,
  }));
}

export function mapFixtureStatistics(raw: ApiFootballStatTeamBlock[]): MatchStatPair[] {
  if (!raw || raw.length < 2) return [];
  const homeStats = raw[0].statistics || [];
  const awayMap = new Map<string, string | number | null>(
    (raw[1].statistics || []).map((s) => [s.type, s.value])
  );
  return homeStats.map((s) => ({
    type: s.type,
    home: s.value,
    away: awayMap.get(s.type) ?? null,
  }));
}

/**
 * Fetches Premier League standings table (cached 15 minutes).
 */
export async function fetchPremierLeagueTable(
  season: number = getCurrentFootballSeason()
): Promise<{ ok: boolean; table: LeagueTableRow[]; error?: string }> {
  const res = await apiFootballGet<{
    league: { standings: ApiFootballStandingRow[][] };
  }>("/standings", { league: PREMIER_LEAGUE_ID, season }, 900);

  if (!res.ok) {
    return { ok: false, table: [], error: res.error };
  }

  const rawRows = res.data[0]?.league?.standings?.[0] || [];
  return {
    ok: true,
    table: rawRows.map(mapStandingRow),
  };
}

/**
 * Fetches events and statistics for a specific fixture ID (cached 60s for live/recent).
 */
export async function fetchMatchDetails(fixtureId: number): Promise<{
  events: MatchEvent[];
  statistics: MatchStatPair[];
  error?: string;
}> {
  const [eventsRes, statsRes] = await Promise.all([
    apiFootballGet<ApiFootballEventItem>("/fixtures/events", { fixture: fixtureId }, 60),
    apiFootballGet<ApiFootballStatTeamBlock>("/fixtures/statistics", { fixture: fixtureId }, 60),
  ]);

  return {
    events: eventsRes.ok ? mapFixtureEvents(eventsRes.data) : [],
    statistics: statsRes.ok ? mapFixtureStatistics(statsRes.data) : [],
    error: eventsRes.error || statsRes.error,
  };
}

/**
 * Fetches live, completed, and upcoming fixtures + standings for a single club.
 */
export async function fetchClubFootballData(
  club: ClubKey,
  sharedTable?: LeagueTableRow[]
): Promise<ClubStandings> {
  const teamId = CLUB_TEAM_IDS[club];
  const season = getCurrentFootballSeason();

  const [tableResult, liveRes, lastRes, nextRes] = await Promise.all([
    sharedTable
      ? Promise.resolve({ ok: true, table: sharedTable, error: undefined })
      : fetchPremierLeagueTable(season),
    apiFootballGet<ApiFootballFixtureItem>(
      "/fixtures",
      { team: teamId, live: "all", timezone: "Europe/London" },
      60
    ),
    apiFootballGet<ApiFootballFixtureItem>(
      "/fixtures",
      { team: teamId, season, last: 5, timezone: "Europe/London" },
      300
    ),
    apiFootballGet<ApiFootballFixtureItem>(
      "/fixtures",
      { team: teamId, season, next: 5, timezone: "Europe/London" },
      300
    ),
  ]);

  const anyError =
    tableResult.error || liveRes.error || lastRes.error || nextRes.error;

  const table = tableResult.table;
  const clubRow = table.find((r) => r.teamId === teamId);

  // Strictly check official live/interrupted status codes — never assume live by kickoff time
  const activeLiveItem = liveRes.data.find(
    (f) =>
      LIVE_STATUSES.has(f.fixture.status.short) ||
      INTERRUPTED_STATUSES.has(f.fixture.status.short)
  );

  let liveMatch: ClubStandings["liveMatch"] | undefined;
  if (activeLiveItem) {
    const details = await fetchMatchDetails(activeLiveItem.fixture.id);
    liveMatch = mapLiveFixture(activeLiveItem, details.events, details.statistics);
  }

  const completedItems = (lastRes.data || []).filter((f) =>
    FINISHED_STATUSES.has(f.fixture.status.short)
  );

  // Enrich the most recent completed match with events & stats
  let latestDetails: { events: MatchEvent[]; statistics: MatchStatPair[] } | undefined;
  if (completedItems[0]) {
    latestDetails = await fetchMatchDetails(completedItems[0].fixture.id);
  }

  const recentResults: MatchResult[] = completedItems.map((item, idx) =>
    mapCompletedFixture(
      item,
      teamId,
      idx === 0 ? latestDetails?.events : undefined,
      idx === 0 ? latestDetails?.statistics : undefined
    )
  );

  // Upcoming fixtures include scheduled (NS/TBD) and explicitly flagged postponed/cancelled (PST/CANC)
  const upcomingFixtures: UpcomingFixture[] = (nextRes.data || [])
    .filter(
      (f) =>
        SCHEDULED_STATUSES.has(f.fixture.status.short) ||
        DISRUPTED_STATUSES.has(f.fixture.status.short)
    )
    .map((item) => mapUpcomingFixture(item, teamId));

  const latestResult = recentResults[0];
  const nextFix = upcomingFixtures[0];

  const isUnavailable =
    !tableResult.ok && !liveRes.ok && !lastRes.ok && !nextRes.ok;

  return {
    club,
    position: clubRow ? formatOrdinal(clubRow.rank) : "—",
    rank: clubRow?.rank,
    points: clubRow?.points ?? 0,
    played: clubRow?.played ?? 0,
    won: clubRow?.win ?? 0,
    drawn: clubRow?.draw ?? 0,
    lost: clubRow?.loss ?? 0,
    goalDifference: clubRow?.goalDifference ?? 0,
    form: clubRow?.form,
    inGameUpdate: liveMatch
      ? `${liveMatch.statusShort} ${liveMatch.minute}: ${liveMatch.homeTeam} ${liveMatch.homeScore}–${liveMatch.awayScore} ${liveMatch.awayTeam}`
      : clubRow
      ? `${clubRow.win}W ${clubRow.draw}D ${clubRow.loss}L · Premier League`
      : anyError || "Live data unavailable",
    source: isUnavailable ? "unavailable" : "api-football",
    error: isUnavailable ? anyError : undefined,
    liveMatch,
    nextMatch: nextFix
      ? {
          fixtureId: nextFix.fixtureId,
          opponent: nextFix.opponent,
          date: `${nextFix.date} · ${nextFix.time}`,
          competition: nextFix.competition,
          round: nextFix.round,
          venue: nextFix.venue,
          statusShort: nextFix.statusShort,
        }
      : undefined,
    lastMatch: latestResult
      ? {
          fixtureId: latestResult.fixtureId,
          opponent: latestResult.opponent,
          result: latestResult.result,
          score: latestResult.score,
          date: latestResult.date,
          competition: latestResult.competition,
          events: latestResult.events,
          statistics: latestResult.statistics,
        }
      : undefined,
    recentResults,
    upcomingFixtures,
    leagueTable: table,
  };
}

/**
 * Fetches live API-Football data for all three clubs (Arsenal, Chelsea, Tottenham)
 * sharing a single Premier League standings call to conserve API quota.
 */
export async function fetchAllClubsFootballData(): Promise<{
  standings: Record<ClubKey, ClubStandings>;
  leagueTable: LeagueTableRow[];
  configured: boolean;
  error?: string;
}> {
  const configured = isApiFootballConfigured();
  const season = getCurrentFootballSeason();
  const tableRes = await fetchPremierLeagueTable(season);

  const [arsenal, chelsea, tottenham] = await Promise.all([
    fetchClubFootballData("arsenal", tableRes.ok ? tableRes.table : undefined),
    fetchClubFootballData("chelsea", tableRes.ok ? tableRes.table : undefined),
    fetchClubFootballData("tottenham", tableRes.ok ? tableRes.table : undefined),
  ]);

  return {
    standings: { arsenal, chelsea, tottenham },
    leagueTable: tableRes.table,
    configured,
    error: tableRes.error,
  };
}
