import { NextRequest, NextResponse } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const nextPath = sanitizeRedirectPath(
    req.nextUrl.searchParams.get("next") ||
      req.nextUrl.searchParams.get("redirectTo")
  );

  if (!code) {
    return NextResponse.redirect(
      `${req.nextUrl.origin}${nextPath}?authError=missing_code`
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${req.nextUrl.origin}${nextPath}?authError=supabase_not_configured`
    );
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      `${req.nextUrl.origin}${nextPath}?authError=code_exchange_failed`
    );
  }

  return NextResponse.redirect(`${req.nextUrl.origin}${nextPath}`);
}
