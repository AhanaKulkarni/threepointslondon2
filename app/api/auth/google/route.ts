import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth";
import {
  getSupabaseServerPublishableKey,
  getSupabaseServerUrl,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/server";

function getRequestOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedHost) {
    const proto = forwardedProto || (forwardedHost.startsWith("localhost") ? "http" : "https");
    return `${proto}://${forwardedHost}`;
  }
  return req.nextUrl.origin;
}

function buildErrorRedirect(origin: string, redirectTo: string, code: string): NextResponse {
  const target = new URL(redirectTo, origin);
  target.searchParams.set("authError", code);
  const res = NextResponse.redirect(target);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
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

  const supabaseUrl = getSupabaseServerUrl();
  const supabaseKey = getSupabaseServerPublishableKey();
  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: Parameters<NextResponse["cookies"]["set"]>[2];
  }> = [];

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.push({ name, value, options });
        });
      },
    },
  });

  const callbackUrl = new URL("/api/auth/callback", origin);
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
    return buildErrorRedirect(origin, redirectTo, "supabase_oauth_init_failed");
  }

  const res = NextResponse.redirect(data.url);
  res.headers.set("Cache-Control", "private, no-store");
  for (const cookie of pendingCookies) {
    res.cookies.set(cookie.name, cookie.value, cookie.options);
  }
  return res;
}
