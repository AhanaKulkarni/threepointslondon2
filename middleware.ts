import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const rawHost =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const host = rawHost.toLowerCase().split(",")[0].trim().split(":")[0];

  // Prevent Vercel preview/staging (*.vercel.app) deployments from being indexed as duplicates.
  // Production at www.threepointslondon.com (and local development on localhost/127.0.0.1) remain indexable.
  if (host.endsWith(".vercel.app")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
