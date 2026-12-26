import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSessionUser, isAdminUser } from "@/lib/auth";
import {
  getEditorialLayoutState,
  getLayoutStorageMode,
  publishDraftLayout,
  restorePreviousLayout,
  saveDraftLayout,
} from "@/lib/editorial-layout";

function revalidateEditorialRoutes() {
  revalidatePath("/");
  revalidatePath("/arsenal");
  revalidatePath("/chelsea");
  revalidatePath("/tottenham");
  revalidatePath("/community");
  revalidatePath("/about");
}

export async function GET() {
  const user = await getSessionUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const state = await getEditorialLayoutState();
  return NextResponse.json({
    success: true,
    storageMode: getLayoutStorageMode(),
    wpEditBaseUrl: (
      process.env.WORDPRESS_API_URL || "https://cms.threepointslondon.com"
    ).replace(/\/$/, ""),
    state,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const state = await saveDraftLayout(body.draft || body, user!.email);
    return NextResponse.json({
      success: true,
      storageMode: getLayoutStorageMode(),
      state,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to save draft layout";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    const action = body.action || "publish";

    if (action === "restore") {
      const state = await restorePreviousLayout(user!.email);
      revalidateEditorialRoutes();
      return NextResponse.json({
        success: true,
        action: "restore",
        storageMode: getLayoutStorageMode(),
        state,
      });
    }

    const state = await publishDraftLayout(user!.email);
    revalidateEditorialRoutes();
    return NextResponse.json({
      success: true,
      action: "publish",
      storageMode: getLayoutStorageMode(),
      state,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update published layout";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
