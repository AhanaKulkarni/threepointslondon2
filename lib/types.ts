export type Club = "arsenal" | "chelsea" | "tottenham" | "all";

export type Desk = "news" | "transfers" | "matchday" | "features";

export interface Author {
  id: string;
  name: string;
  slug: string;
  role: string;
  desk: string;
  bio: string;
  initials: string;
  avatarUrl?: string;
  twitter?: string;
  linkedin?: string;
  email?: string;
  piecesCount: number;
  exclusivesCount: number;
  writingSince: string;
}

export interface ArticleTag {
  id: number;
  name: string;
  slug: string;
  count?: number;
  description?: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  club: "arsenal" | "chelsea" | "tottenham" | "all";
  desk: Desk;
  authorId: string;
  authorName: string;
  publishedAt: string;
  updatedAt?: string;
  readTime: string;
  views: number;
  isExclusive: boolean;
  isLead: boolean;
  imageUrl?: string;
  imageCaption?: string;
  imageCredit?: string;
  subDesk?: string; // e.g. "DATA ANALYSIS", "INVESTIGATION", "ACADEMY", "INTERVIEW"
  tags?: ArticleTag[];
  trackedViews?: number;
  likes?: number;
  isAutoIngested?: boolean;
  sourceUrl?: string;
  sourceName?: string;
}

export interface TickerItem {
  id: string;
  text: string;
  club: "arsenal" | "chelsea" | "tottenham";
  link?: string;
  active: boolean;
  timestamp: string;
}

export interface DataStat {
  club: "arsenal" | "chelsea" | "tottenham";
  stat: string;
  label: string;
  subtext: string;
  articleTitle: string;
  articleSlug: string;
}

export interface SponsorSlot {
  id: string; // e.g. "billboard_970x250", "infeed_728x90", "rail_300x600", "sticky_floor_728x90", "rail_300x250"
  name: string;
  size: string;
  width: number;
  height: number;
  imageUrl: string | null;
  targetUrl: string | null;
  altText: string;
  isActive: boolean;
}

export interface CommunityPost {
  id: string;
  club: "arsenal" | "chelsea" | "tottenham";
  authorName: string;
  authorHandle: string;
  authorBadge?: string; // e.g. "TOP CONTRIBUTOR", "EDITOR", "WRITER"
  title: string;
  content: string;
  category: "matchday" | "transfers" | "tactics" | "academy" | "off-topic";
  isHot: boolean;
  upvotes: number;
  repliesCount: number;
  lastReplyTime: string;
  replies?: CommunityReply[];
  poll?: {
    question: string;
    options: { text: string; votes: number }[];
    totalVotes: number;
  };
}

export interface CommunityReply {
  id: string;
  authorName: string;
  authorBadge?: string;
  content: string;
  timestamp: string;
  upvotes: number;
}

export interface MatchEvent {
  elapsed: number;
  extra?: number | null;
  teamId: number;
  teamName: string;
  player: string;
  assist?: string | null;
  type: string; // "Goal" | "Card" | "subst" | "Var"
  detail: string; // "Normal Goal" | "Yellow Card" | "Red Card" | "Substitution 1" | etc.
}

export interface MatchStatPair {
  type: string;
  home: string | number | null;
  away: string | number | null;
}

export interface MatchResult {
  id: string;
  fixtureId?: number;
  opponent: string;
  venueType: "H" | "A";
  result: "W" | "L" | "D";
  score: string;
  date: string;
  competition?: string;
  round?: string;
  venue?: string;
  statusShort?: string;
  homeTeam?: string;
  awayTeam?: string;
  homeScore?: number | null;
  awayScore?: number | null;
  events?: MatchEvent[];
  statistics?: MatchStatPair[];
}

export interface UpcomingFixture {
  id: string;
  fixtureId?: number;
  opponent: string;
  venueType: "H" | "A";
  date: string;
  time: string;
  timestamp?: number;
  competition: string;
  round?: string;
  venue: string;
  statusShort?: string;
  statusLong?: string;
}

export interface LeagueTableRow {
  rank: number;
  teamId: number;
  teamName: string;
  clubSlug?: "arsenal" | "chelsea" | "tottenham";
  played: number;
  win: number;
  draw: number;
  loss: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form?: string;
}

export interface ScorelineComparison {
  vsClub: "arsenal" | "chelsea" | "tottenham";
  lastScore: string;
  venue: string;
  outcome: "W" | "L" | "D";
  nextMeeting: string;
  date: string;
}

export interface ClubStandings {
  club: "arsenal" | "chelsea" | "tottenham";
  position: string;
  rank?: number;
  points: number;
  inGameUpdate?: string;
  played?: number;
  won?: number;
  drawn?: number;
  lost?: number;
  goalDifference?: number;
  form?: string;
  source?: "api-football" | "unavailable";
  error?: string;
  liveMatch?: {
    fixtureId?: number;
    status: string;
    statusShort?: string;
    minute?: string;
    elapsed?: number | null;
    homeTeam: string;
    awayTeam: string;
    homeScore: number;
    awayScore: number;
    competition?: string;
    venue?: string;
    events?: MatchEvent[];
    statistics?: MatchStatPair[];
  };
  nextMatch?: {
    fixtureId?: number;
    opponent: string;
    date: string;
    competition: string;
    round?: string;
    venue: string;
    statusShort?: string;
  };
  lastMatch?: {
    fixtureId?: number;
    opponent: string;
    result: string;
    score: string;
    date?: string;
    competition?: string;
    events?: MatchEvent[];
    statistics?: MatchStatPair[];
  };
  recentResults?: MatchResult[];
  upcomingFixtures?: UpcomingFixture[];
  scorelineComparisons?: ScorelineComparison[];
  leagueTable?: LeagueTableRow[];
}

export interface SiteData {
  authors: Author[];
  articles: Article[];
  ticker: TickerItem[];
  dataStats: Record<string, DataStat>;
  sponsors: Record<string, SponsorSlot>;
  community: CommunityPost[];
  standings: Record<string, ClubStandings>;
}
