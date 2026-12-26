import { NextRequest, NextResponse } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth";
import {
  createServerSupabaseClient,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const redirectTo = sanitizeRedirectPath(
    req.nextUrl.searchParams.get("redirectTo")
  );

  if (!isSupabaseAuthConfigured()) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Supabase Google Auth is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in environment variables.",
      },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: "Supabase Auth client unavailable." },
      { status: 503 }
    );
  }

  const callbackUrl = new URL("/api/auth/callback", req.nextUrl.origin);
  callbackUrl.searchParams.set("next", redirectTo);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl.toString(),
      queryParams: {
        prompt: "select_account",
      },
    },
  });

  if (error || !data?.url) {
    return NextResponse.redirect(
      `${req.nextUrl.origin}${redirectTo}?authError=supabase_oauth_init_failed`
    );
  }

  return NextResponse.redirect(data.url);
}
