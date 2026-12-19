import { NextResponse } from "next/server";
import { fetchMatchDetails } from "@/lib/api-football";

export const revalidate = 60;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const fixtureParam = searchParams.get("fixture");
    const fixtureId = Number(fixtureParam);

    if (!fixtureParam || !Number.isInteger(fixtureId) || fixtureId <= 0) {
      return NextResponse.json(
        { success: false, error: "Valid fixture ID is required" },
        { status: 400 }
      );
    }

    const details = await fetchMatchDetails(fixtureId);

    return NextResponse.json(
      {
        success: !details.error,
        fixtureId,
        events: details.events,
        statistics: details.statistics,
        error: details.error,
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
      { success: false, error: "Failed to retrieve match events and statistics" },
      { status: 500 }
    );
  }
}
