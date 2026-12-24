import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getGoogleOAuthConfig,
  OAUTH_STATE_COOKIE_NAME,
  sanitizeRedirectPath,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const cfg = getGoogleOAuthConfig();
  const redirectTo = sanitizeRedirectPath(req.nextUrl.searchParams.get("redirectTo"));

  if (!cfg) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Google OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to environment variables.",
      },
      { status: 503 }
    );
  }

  const state = crypto.randomBytes(16).toString("hex");
  const callbackUrl = `${req.nextUrl.origin}/api/auth/google/callback`;

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", cfg.clientId);
  authUrl.searchParams.set("redirect_uri", callbackUrl);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");

  const res = NextResponse.redirect(authUrl.toString());
  res.cookies.set(
    OAUTH_STATE_COOKIE_NAME,
    JSON.stringify({ state, redirectTo }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    }
  );
  return res;
}
