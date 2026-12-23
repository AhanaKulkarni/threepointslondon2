import { NextRequest, NextResponse } from "next/server";
import {
  generateVisitorId,
  getArticleEngagementAsync,
  toggleArticleLikeAsync,
} from "@/lib/engagement";

const VISITOR_COOKIE = "tpl_vid";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const visitorId = req.cookies.get(VISITOR_COOKIE)?.value || null;
    const stats = await getArticleEngagementAsync(slug, visitorId);
    return NextResponse.json({ success: true, slug, ...stats });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch likes";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const existingVid = req.cookies.get(VISITOR_COOKIE)?.value;
    const visitorId = existingVid || generateVisitorId();

    const result = await toggleArticleLikeAsync(slug, visitorId);

    const res = NextResponse.json({
      success: true,
      slug,
      ...result,
    });

    if (!existingVid) {
      res.cookies.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }

    return res;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to toggle like";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
