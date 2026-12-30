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
  const nextFromCookie = req.cookies.get("tpl_oauth_next")?.value;
  const nextPath = sanitizeRedirectPath(
    nextFromCookie ||
      req.nextUrl.searchParams.get("next") ||
      req.nextUrl.searchParams.get("redirectTo")
  );

  const clearNextCookie = (response: NextResponse) => {
    response.cookies.set("tpl_oauth_next", "", {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: 0,
    });
    return response;
  };

  if (oauthError) {
    return clearNextCookie(
      buildErrorRedirect(origin, nextPath, oauthError, oauthErrorDescription)
    );
  }

  if (!code) {
    return clearNextCookie(buildErrorRedirect(origin, nextPath, "missing_code"));
  }

  if (!isSupabaseAuthConfigured()) {
    return clearNextCookie(
      buildErrorRedirect(origin, nextPath, "supabase_not_configured")
    );
  }

  const supabaseUrl = getSupabaseServerUrl();
  const supabaseKey = getSupabaseServerPublishableKey();
  const target = new URL(nextPath, origin);
  const res = NextResponse.redirect(target);
  res.headers.set("Cache-Control", "private, no-store");
  clearNextCookie(res);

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
    // Handle duplicate/retried callback gracefully: if a valid session cookie
    // was already established by the first exchange, proceed to nextPath.
    const {
      data: { user: existingUser },
    } = await supabase.auth.getUser();
    if (existingUser) {
      return res;
    }

    const isAlreadyUsed = /already.?used|flow.?state/i.test(error.message || "");
    return clearNextCookie(
      buildErrorRedirect(
        origin,
        nextPath,
        isAlreadyUsed ? "oauth_session_expired" : "code_exchange_failed",
        isAlreadyUsed
          ? "This sign-in link has already been used or expired. Please try signing in again."
          : error.message
      )
    );
  }

  return res;
}
