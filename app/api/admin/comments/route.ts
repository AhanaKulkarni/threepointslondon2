import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, isAdminUser } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { sanitizeUserText } from "@/lib/community-store";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      success: true,
      storageMode: "unconfigured",
      comments: [],
    });
  }

  const statusFilter = req.nextUrl.searchParams.get("status") || "all";

  let query = supabase
    .from("article_comments")
    .select(
      "id, article_slug, parent_id, user_id, author_email, author_name, author_avatar, body, status, created_at, updated_at"
    )
    .order("created_at", { ascending: false })
    .limit(250);

  if (["visible", "hidden", "deleted"].includes(statusFilter)) {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { success: false, error: "Failed to load comments from Supabase." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    storageMode: "supabase",
    comments: data || [],
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: "Supabase service client is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      commentId?: string;
      status?: "visible" | "hidden" | "deleted";
    };

    if (!body.commentId || !body.status || !["visible", "hidden", "deleted"].includes(body.status)) {
      return NextResponse.json(
        { success: false, error: "Valid commentId and status are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("article_comments")
      .update({
        status: body.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.commentId)
      .select("id, status")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { success: false, error: "Comment not found or could not be updated." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, comment: data });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to moderate comment." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!isAdminUser(user) || !user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: "Supabase service client is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      articleSlug?: string;
      parentId?: string;
      body?: string;
    };

    const cleanBody = sanitizeUserText(body.body || "", 1500);
    if (!body.articleSlug || !body.parentId || cleanBody.length < 2) {
      return NextResponse.json(
        { success: false, error: "articleSlug, parentId, and reply body are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("article_comments")
      .insert({
        article_slug: body.articleSlug,
        parent_id: body.parentId,
        user_id: user.id,
        author_email: user.email,
        author_name: user.name || "Three Points London",
        author_avatar: user.picture || null,
        body: cleanBody,
        status: "visible",
      })
      .select(
        "id, article_slug, parent_id, user_id, author_email, author_name, author_avatar, body, status, created_at, updated_at"
      )
      .single();

    if (error || !data) {
      return NextResponse.json(
        { success: false, error: "Failed to save editorial reply." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, comment: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to post reply." },
      { status: 500 }
    );
  }
}
