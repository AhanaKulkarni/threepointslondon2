-- Migration: Create durable engagement & editorial placement tables for Three Points London
-- Safe to run multiple times (idempotent).

CREATE TABLE IF NOT EXISTS public.tpl_article_engagement (
  slug TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  liked_visitors JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tpl_editorial_placement (
  id TEXT PRIMARY KEY DEFAULT 'default',
  hero_slug TEXT,
  club_leads JSONB NOT NULL DEFAULT '{"arsenal": null, "chelsea": null, "tottenham": null}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.tpl_editorial_placement (id, hero_slug, club_leads)
VALUES ('default', NULL, '{"arsenal": null, "chelsea": null, "tottenham": null}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Enable Row Level Security; server-side Next.js routes authenticate using SUPABASE_SERVICE_ROLE_KEY.
ALTER TABLE public.tpl_article_engagement ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tpl_editorial_placement ENABLE ROW LEVEL SECURITY;
