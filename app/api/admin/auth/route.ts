import { NextResponse } from "next/server";
import {
  getAdminEmail,
  getGoogleOAuthConfig,
  getSessionUser,
  isAdminUser,
} from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  const authorized = isAdminUser(user);
  return NextResponse.json({
    authenticated: authorized,
    signedInAs: user?.email || null,
    user: authorized ? user : null,
    adminEmail: getAdminEmail(),
    oauthConfigured: Boolean(getGoogleOAuthConfig()),
  });
}

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message: "Password login has been disabled. Sign in with Google as the authorised administrator.",
    },
    { status: 403 }
  );
}
