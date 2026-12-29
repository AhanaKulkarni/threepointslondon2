import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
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
    const user = await getSessionUser();
    const visitorId = user?.id || req.cookies.get(VISITOR_COOKIE)?.value || null;
    const stats = await getArticleEngagementAsync(slug, visitorId);
    return NextResponse.json({ success: true, slug, ...stats });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch likes";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Sign in with Google to like this article." },
      { status: 401 }
    );
  }

  try {
    const { slug } = await params;
    const result = await toggleArticleLikeAsync(slug, user.id);

    return NextResponse.json({
      success: true,
      slug,
      ...result,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to toggle like";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
