import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, isAdminUser } from "@/lib/auth";
import {
  addArticleComment,
  getCommunityStorageMode,
  listArticleComments,
  removeArticleComment,
} from "@/lib/community-store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const comments = await listArticleComments(slug);
    const publicComments = comments.map(({ authorEmail: _email, ...rest }) => rest);
    return NextResponse.json({
      success: true,
      storageMode: getCommunityStorageMode(),
      comments: publicComments,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load comments";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const user = await getSessionUser();

  try {
    const { slug } = await params;
    const body = (await req.json()) as {
      body?: string;
      parentId?: string | null;
      authorName?: string;
      website?: string;
    };

    // Honeypot anti-spam trap
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json(
        { success: false, error: "Submission rejected." },
        { status: 400 }
      );
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "anonymous";

    const rawGuestName =
      typeof body.authorName === "string"
        ? body.authorName.replace(/<[^>]*>/g, "").trim().slice(0, 60)
        : "";
    const resolvedName = user?.name || rawGuestName || "Reader";
    const resolvedEmail = user?.email || `guest:${ip}`;

    const result = await addArticleComment({
      slug,
      parentId: body.parentId || null,
      userId: user?.id || null,
      authorEmail: resolvedEmail,
      authorName: resolvedName,
      authorPicture: user?.picture,
      isAdmin: isAdminUser(user),
      body: body.body || "",
    });

    if (result.error || !result.comment) {
      return NextResponse.json(
        { success: false, error: result.error || "Unable to post comment." },
        { status: result.statusCode || 400 }
      );
    }

    const { authorEmail: _email, ...publicComment } = result.comment;
    return NextResponse.json({ success: true, comment: publicComment }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to post comment";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const user = await getSessionUser();
  if (!isAdminUser(user)) {
    return NextResponse.json(
      { success: false, error: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const { slug } = await params;
    const commentId = req.nextUrl.searchParams.get("commentId") || "";
    if (!commentId) {
      return NextResponse.json({ success: false, error: "commentId required" }, { status: 400 });
    }
    const removed = await removeArticleComment(slug, commentId);
    if (!removed) {
      return NextResponse.json({ success: false, error: "Comment not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Moderation failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
