import { NextResponse } from "next/server";
import {
  ClubKey,
  fetchAllClubsFootballData,
  fetchClubFootballData,
  isApiFootballConfigured,
} from "@/lib/api-football";

export const revalidate = 60;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const club = searchParams.get("club")?.toLowerCase() as ClubKey | undefined;

    if (club && (club === "arsenal" || club === "chelsea" || club === "tottenham")) {
      const data = await fetchClubFootballData(club);
      return NextResponse.json(
        {
          success: data.source === "api-football",
          configured: isApiFootballConfigured(),
          club,
          data,
          timestamp: new Date().toISOString(),
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
          },
        }
      );
    }

    const result = await fetchAllClubsFootballData();
    return NextResponse.json(
      {
        success: !result.error || result.leagueTable.length > 0,
        configured: result.configured,
        standings: result.standings,
        leagueTable: result.leagueTable,
        error: result.error,
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to retrieve live match & rankings data",
      },
      { status: 500 }
    );
  }
}
