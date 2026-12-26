import {
  createServerSupabaseClient,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/server";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  picture?: string;
  role: "admin" | "member";
  exp: number;
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || "vayam@threepointslondon.com")
    .toLowerCase()
    .trim();
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.toLowerCase().trim() === getAdminEmail();
}

export function isAdminUser(user: SessionUser | null | undefined): boolean {
  return Boolean(user && user.role === "admin" && isAdminEmail(user.email));
}

export function getGoogleOAuthConfig(): {
  provider: "supabase-google";
} | null {
  if (!isSupabaseAuthConfigured()) return null;
  return { provider: "supabase-google" };
}

/**
 * Single authoritative server-side session lookup via Supabase Auth.
 * Validates the user token with Supabase Auth (`getUser()`), never trusting client-supplied emails or unsigned cookies.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) return null;

    const email = user.email.toLowerCase().trim();
    const metadata = (user.user_metadata || {}) as Record<string, unknown>;
    const name =
      (typeof metadata.full_name === "string" && metadata.full_name.trim()) ||
      (typeof metadata.name === "string" && metadata.name.trim()) ||
      email.split("@")[0];
    const picture =
      (typeof metadata.avatar_url === "string" && metadata.avatar_url) ||
      (typeof metadata.picture === "string" && metadata.picture) ||
      undefined;

    return {
      id: user.id,
      email,
      name,
      picture,
      role: isAdminEmail(email) ? "admin" : "member",
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    };
  } catch {
    return null;
  }
}

export function sanitizeRedirectPath(raw?: string | null): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/";
  return trimmed;
}
