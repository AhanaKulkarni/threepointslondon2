import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "tpl_session";
export const OAUTH_STATE_COOKIE_NAME = "tpl_oauth_state";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  picture?: string;
  role: "admin" | "member";
  exp: number;
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || "vayam@tpl.com").toLowerCase().trim();
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.toLowerCase().trim() === getAdminEmail();
}

export function isAdminUser(user: SessionUser | null | undefined): boolean {
  return Boolean(user && user.role === "admin" && isAdminEmail(user.email));
}

export function getGoogleOAuthConfig(): {
  clientId: string;
  clientSecret: string;
} | null {
  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

let ephemeralDevSecret: string | null = null;
function getAuthSecret(): string | null {
  const configured = (
    process.env.AUTH_SECRET ||
    process.env.SESSION_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    ""
  ).trim();
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production") {
    if (!ephemeralDevSecret) {
      ephemeralDevSecret = crypto.randomBytes(32).toString("hex");
    }
    return ephemeralDevSecret;
  }
  return null;
}

export function signSessionToken(
  payload: Omit<SessionUser, "exp" | "role">
): string | null {
  const secret = getAuthSecret();
  if (!secret) return null;

  const session: SessionUser = {
    ...payload,
    email: payload.email.toLowerCase().trim(),
    role: isAdminEmail(payload.email) ? "admin" : "member",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };

  const encoded = Buffer.from(JSON.stringify(session), "utf-8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token?: string | null): SessionUser | null {
  if (!token) return null;
  const secret = getAuthSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionUser;
    if (!parsed?.email || !parsed?.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      ...parsed,
      role: isAdminEmail(parsed.email) ? "admin" : "member",
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    return verifySessionToken(token);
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
