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

function buildErrorRedirect(
  origin: string,
  nextPath: string,
  code: string,
  description?: string | null
): NextResponse {
  const target = new URL(nextPath, origin);
  target.searchParams.set("authError", code);
  if (description) {
    target.searchParams.set("authErrorDescription", description.slice(0, 200));
  }
  const res = NextResponse.redirect(target);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const code = req.nextUrl.searchParams.get("code");
  const oauthError = req.nextUrl.searchParams.get("error");
  const oauthErrorDescription = req.nextUrl.searchParams.get("error_description");
  const nextPath = sanitizeRedirectPath(
    req.nextUrl.searchParams.get("next") ||
      req.nextUrl.searchParams.get("redirectTo")
  );

  if (oauthError) {
    return buildErrorRedirect(origin, nextPath, oauthError, oauthErrorDescription);
  }

  if (!code) {
    return buildErrorRedirect(origin, nextPath, "missing_code");
  }

  if (!isSupabaseAuthConfigured()) {
    return buildErrorRedirect(origin, nextPath, "supabase_not_configured");
  }

  const supabaseUrl = getSupabaseServerUrl();
  const supabaseKey = getSupabaseServerPublishableKey();
  const target = new URL(nextPath, origin);
  const res = NextResponse.redirect(target);
  res.headers.set("Cache-Control", "private, no-store");

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          res.cookies.set(name, value, options);
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return buildErrorRedirect(origin, nextPath, "code_exchange_failed", error.message);
  }

  return res;
}
