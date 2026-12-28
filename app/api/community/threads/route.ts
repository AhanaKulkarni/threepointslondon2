import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, isAdminUser } from "@/lib/auth";
import {
  createCommunityThread,
  getCommunityStorageMode,
  listCommunityThreads,
  removeCommunityContent,
  replyToCommunityThread,
  toggleCommunityUpvote,
} from "@/lib/community-store";

export async function GET(req: NextRequest) {
  try {
    const club = req.nextUrl.searchParams.get("club")?.toLowerCase();
    const threadId = req.nextUrl.searchParams.get("thread");
    const threads = await listCommunityThreads();

    const filtered = threads.filter((t) => {
      if (threadId) return t.id === threadId;
      if (!club || club === "all") return true;
      return t.club === club || t.club === "all";
    });

    const publicThreads = filtered.map(({ authorEmail: _e, upvotedBy: _u, replies, ...t }) => ({
      ...t,
      replies: (replies || []).map(({ authorEmail: _re, ...r }) => r),
    }));

    return NextResponse.json({
      success: true,
      storageMode: getCommunityStorageMode(),
      threads: publicThreads,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load discussions";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Google sign-in is required to participate in Community." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      action?: "create" | "reply" | "upvote";
      club?: "arsenal" | "chelsea" | "tottenham" | "all";
      desk?: string;
      title?: string;
      content?: string;
      threadId?: string;
      text?: string;
    };

    const action = body.action || "create";

    if (action === "reply") {
      if (!body.threadId) {
        return NextResponse.json({ success: false, error: "threadId required" }, { status: 400 });
      }
      const res = await replyToCommunityThread({
        threadId: body.threadId,
        text: body.text || "",
        userId: user.id,
        authorEmail: user.email,
        authorName: user.name,
        authorPicture: user.picture,
        isAdmin: isAdminUser(user),
      });
      if (res.error || !res.reply) {
        return NextResponse.json(
          { success: false, error: res.error || "Unable to post reply" },
          { status: res.statusCode || 400 }
        );
      }
      const { authorEmail: _e, ...publicReply } = res.reply;
      return NextResponse.json({ success: true, reply: publicReply }, { status: 201 });
    }

    if (action === "upvote") {
      if (!body.threadId) {
        return NextResponse.json({ success: false, error: "threadId required" }, { status: 400 });
      }
      const res = await toggleCommunityUpvote({
        threadId: body.threadId,
        userId: user.id,
        userEmail: user.email,
      });
      if (!res) {
        return NextResponse.json({ success: false, error: "Thread not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, ...res });
    }

    const validClub = ["arsenal", "chelsea", "tottenham", "all"].includes(body.club || "")
      ? (body.club as "arsenal" | "chelsea" | "tottenham" | "all")
      : "all";

    const res = await createCommunityThread({
      club: validClub,
      desk: body.desk || "General",
      title: body.title || "",
      content: body.content || "",
      userId: user.id,
      authorEmail: user.email,
      authorName: user.name,
      authorPicture: user.picture,
      isAdmin: isAdminUser(user),
    });

    if (res.error || !res.thread) {
      return NextResponse.json(
        { success: false, error: res.error || "Unable to create thread" },
        { status: res.statusCode || 400 }
      );
    }

    const { authorEmail: _e, upvotedBy: _u, ...publicThread } = res.thread;
    return NextResponse.json({ success: true, thread: publicThread }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Community request failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!isAdminUser(user)) {
    return NextResponse.json(
      { success: false, error: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const threadId = req.nextUrl.searchParams.get("threadId") || "";
    const replyId = req.nextUrl.searchParams.get("replyId");
    if (!threadId) {
      return NextResponse.json({ success: false, error: "threadId required" }, { status: 400 });
    }
    const removed = await removeCommunityContent({ threadId, replyId });
    if (!removed) {
      return NextResponse.json({ success: false, error: "Content not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Moderation failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
