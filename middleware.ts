import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  ).trim();
  const supabaseKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  const pathname = request.nextUrl.pathname;
  const isAuthRoute = pathname.startsWith("/api/auth/");

  // Refresh Supabase Auth session cookies server-side when configured.
  // Never run session refresh on /api/auth/* routes to avoid interfering with
  // PKCE OAuth initiation or single-use authorization code exchange.
  if (supabaseUrl && supabaseKey && !isAuthRoute) {
    try {
      const supabase = createServerClient(supabaseUrl, supabaseKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
            response = NextResponse.next({
              request: {
                headers: request.headers,
              },
            });
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      });
      await supabase.auth.getUser();
    } catch {
      // Never block public pages if auth refresh encounters a transient issue.
    }
  }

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
