import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  getEditorialPlacementAsync,
  getEngagementStorageMode,
  updateEditorialPlacementAsync,
} from "@/lib/engagement";

export async function GET() {
  return NextResponse.json({
    success: true,
    storageMode: getEngagementStorageMode(),
    editorial: await getEditorialPlacementAsync(),
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const editorial = await updateEditorialPlacementAsync({
      heroSlug: body.heroSlug,
      clubLeads: body.clubLeads,
    });

    revalidatePath("/");
    revalidatePath("/arsenal");
    revalidatePath("/chelsea");
    revalidatePath("/tottenham");

    return NextResponse.json({
      success: true,
      editorial,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update editorial placement";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
