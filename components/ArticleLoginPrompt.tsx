"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageSquare, ShieldCheck } from "lucide-react";

interface ArticleLoginPromptProps {
  variant?: "editorial" | "compact";
  heading?: string;
  description?: string;
}

interface SessionResponse {
  authenticated: boolean;
  oauthConfigured?: boolean;
  user?: {
    name: string;
    email: string;
    picture?: string;
    role: "admin" | "member";
  } | null;
}

export default function ArticleLoginPrompt({
  variant = "editorial",
  heading = "Join the conversation — reading is always free",
  description = "Sign in with Google only to comment and join Arsenal, Chelsea and Tottenham discussions. This is not a paywall — no payment or subscription required.",
}: ArticleLoginPromptProps) {
  const pathname = usePathname() || "/";
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [oauthMessage, setOauthMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setSession(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleGoogleSignIn = () => {
    if (session && session.oauthConfigured === false) {
      setOauthMessage("Google Sign-In is awaiting OAuth credentials in production configuration.");
      return;
    }
    window.location.href = `/api/auth/google?redirectTo=${encodeURIComponent(pathname)}`;
  };

  if (session?.authenticated && session.user) {
    return (
      <div className="my-7 p-4 sm:p-5 bg-surface border border-hairline rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-4 h-4 text-green-600 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-navy">
            Signed in as {session.user.name}
          </span>
        </div>
        <a
          href="#article-comments"
          className="text-xs font-bold text-indigo hover:text-navy underline underline-offset-2"
        >
          Jump to comments →
        </a>
      </div>
    );
  }

  return (
    <aside
      aria-label="Reader sign-in prompt"
      className={`my-7 border border-hairline rounded-xl bg-surface ${
        variant === "compact" ? "p-4" : "p-5 sm:p-6"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted">
            <MessageSquare className="w-3.5 h-3.5 text-navy" />
            <span>READER DISCUSSION</span>
          </div>
          <h3 className="font-display font-extrabold text-base sm:text-lg text-navy leading-snug">
            {heading}
          </h3>
          <p className="text-xs sm:text-sm text-muted leading-relaxed max-w-xl">
            {description}
          </p>
          {oauthMessage && (
            <p className="text-xs text-ember font-medium pt-1">{oauthMessage}</p>
          )}
        </div>
        <div className="shrink-0 flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="inline-flex items-center justify-center gap-2 bg-navy hover:bg-indigo text-white font-display font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
          >
            <span>SIGN IN WITH GOOGLE</span>
          </button>
          <img
            src="/logo.png"
            alt="Three Points London"
            className="h-4 sm:h-4.5 w-auto object-contain mx-auto"
          />
        </div>
      </div>
    </aside>
  );
}
