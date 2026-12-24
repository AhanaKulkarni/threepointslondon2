import { NextRequest, NextResponse } from "next/server";
import {
  getGoogleOAuthConfig,
  OAUTH_STATE_COOKIE_NAME,
  sanitizeRedirectPath,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const cfg = getGoogleOAuthConfig();
  if (!cfg) {
    return NextResponse.json(
      { success: false, error: "Google OAuth not configured" },
      { status: 503 }
    );
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const rawStateCookie = req.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;

  let expectedState = "";
  let redirectTo = "/";
  if (rawStateCookie) {
    try {
      const parsed = JSON.parse(rawStateCookie) as { state?: string; redirectTo?: string };
      expectedState = parsed.state || "";
      redirectTo = sanitizeRedirectPath(parsed.redirectTo);
    } catch {
      // ignore invalid state cookie
    }
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${req.nextUrl.origin}${redirectTo}?authError=invalid_state`);
  }

  try {
    const callbackUrl = `${req.nextUrl.origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: callbackUrl,
        grant_type: "authorization_code",
      }).toString(),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${req.nextUrl.origin}${redirectTo}?authError=token_exchange`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${req.nextUrl.origin}${redirectTo}?authError=missing_token`);
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) {
      return NextResponse.redirect(`${req.nextUrl.origin}${redirectTo}?authError=userinfo_failed`);
    }

    const profile = (await userRes.json()) as {
      id?: string;
      email?: string;
      verified_email?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.email || profile.verified_email === false) {
      return NextResponse.redirect(`${req.nextUrl.origin}${redirectTo}?authError=unverified_email`);
    }

    const signed = signSessionToken({
      id: profile.id || profile.email,
      email: profile.email,
      name: profile.name || profile.email.split("@")[0],
      picture: profile.picture,
    });

    if (!signed) {
      return NextResponse.redirect(`${req.nextUrl.origin}${redirectTo}?authError=session_secret_missing`);
    }

    const res = NextResponse.redirect(`${req.nextUrl.origin}${redirectTo}`);
    res.cookies.delete(OAUTH_STATE_COOKIE_NAME);
    res.cookies.set(SESSION_COOKIE_NAME, signed, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.redirect(`${req.nextUrl.origin}${redirectTo}?authError=oauth_exception`);
  }
}
