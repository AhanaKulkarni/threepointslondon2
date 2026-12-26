-- Migration 002: Supabase Auth profiles, Visual Editorial CMS layouts, comments, community & moderation
-- Safe to run multiple times (idempotent). Preserves Migration 001 tables untouched.

-- 1. Profiles table synced from auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger to auto-create profile and grant admin role strictly to vayam@threepointslondon.com
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role TEXT := 'member';
BEGIN
  IF LOWER(TRIM(NEW.email)) = 'vayam@threepointslondon.com' THEN
    assigned_role := 'admin';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    LOWER(TRIM(NEW.email)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', SPLIT_PART(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    assigned_role
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    role = CASE
      WHEN LOWER(TRIM(EXCLUDED.email)) = 'vayam@threepointslondon.com' THEN 'admin'
      ELSE public.profiles.role
    END,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE OF email, raw_user_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Visual Editorial CMS Layouts (draft + published + previous snapshot for rollback)
CREATE TABLE IF NOT EXISTS public.editorial_layouts (
  id TEXT PRIMARY KEY DEFAULT 'homepage',
  draft_layout JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_layout JSONB NOT NULL DEFAULT '{}'::jsonb,
  previous_layout JSONB,
  updated_by TEXT,
  published_by TEXT,
  draft_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.editorial_layouts (id, draft_layout, published_layout)
VALUES ('homepage', '{}'::jsonb, '{}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 3. Article comments & nested replies
CREATE TABLE IF NOT EXISTS public.article_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_slug TEXT NOT NULL,
  parent_id UUID REFERENCES public.article_comments(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_email TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_avatar TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_article_comments_slug ON public.article_comments(article_slug, created_at DESC);

-- 4. Community threads & replies
CREATE TABLE IF NOT EXISTS public.community_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club TEXT NOT NULL CHECK (club IN ('arsenal', 'chelsea', 'tottenham', 'all')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_email TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_avatar TEXT,
  upvotes INTEGER NOT NULL DEFAULT 0,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_community_threads_club ON public.community_threads(club, created_at DESC);

CREATE TABLE IF NOT EXISTS public.community_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.community_threads(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_email TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_avatar TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.community_upvotes (
  thread_id UUID NOT NULL REFERENCES public.community_threads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (thread_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.moderation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL CHECK (target_type IN ('comment', 'thread', 'reply')),
  target_id UUID NOT NULL,
  reporter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper: check if current authenticated JWT belongs to admin
CREATE OR REPLACE FUNCTION public.is_tpl_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND LOWER(TRIM(email)) = 'vayam@threepointslondon.com'
  );
$$;

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.editorial_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;

-- Policies: profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_tpl_admin());

DROP POLICY IF EXISTS "Users can update own non-role profile" ON public.profiles;
CREATE POLICY "Users can update own non-role profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));

-- Policies: editorial_layouts (public read published only via service or admin; admin write)
DROP POLICY IF EXISTS "Public can read editorial layout" ON public.editorial_layouts;
CREATE POLICY "Public can read editorial layout" ON public.editorial_layouts
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin can manage editorial layout" ON public.editorial_layouts;
CREATE POLICY "Admin can manage editorial layout" ON public.editorial_layouts
  FOR ALL USING (public.is_tpl_admin()) WITH CHECK (public.is_tpl_admin());

-- Policies: article_comments
DROP POLICY IF EXISTS "Public can read visible comments" ON public.article_comments;
CREATE POLICY "Public can read visible comments" ON public.article_comments
  FOR SELECT USING (status = 'visible' OR public.is_tpl_admin());

DROP POLICY IF EXISTS "Authenticated users can insert comments" ON public.article_comments;
CREATE POLICY "Authenticated users can insert comments" ON public.article_comments
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

DROP POLICY IF EXISTS "Users or admin can modify comments" ON public.article_comments;
CREATE POLICY "Users or admin can modify comments" ON public.article_comments
  FOR UPDATE USING (user_id = auth.uid() OR public.is_tpl_admin());

-- Policies: community_threads
DROP POLICY IF EXISTS "Public can read visible threads" ON public.community_threads;
CREATE POLICY "Public can read visible threads" ON public.community_threads
  FOR SELECT USING (status = 'visible' OR public.is_tpl_admin());

DROP POLICY IF EXISTS "Authenticated users can insert threads" ON public.community_threads;
CREATE POLICY "Authenticated users can insert threads" ON public.community_threads
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

DROP POLICY IF EXISTS "Users or admin can update threads" ON public.community_threads;
CREATE POLICY "Users or admin can update threads" ON public.community_threads
  FOR UPDATE USING (user_id = auth.uid() OR public.is_tpl_admin());

-- Policies: community_replies
DROP POLICY IF EXISTS "Public can read visible replies" ON public.community_replies;
CREATE POLICY "Public can read visible replies" ON public.community_replies
  FOR SELECT USING (status = 'visible' OR public.is_tpl_admin());

DROP POLICY IF EXISTS "Authenticated users can insert replies" ON public.community_replies;
CREATE POLICY "Authenticated users can insert replies" ON public.community_replies
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- Policies: community_upvotes
DROP POLICY IF EXISTS "Public can read upvotes" ON public.community_upvotes;
CREATE POLICY "Public can read upvotes" ON public.community_upvotes
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users manage own upvotes" ON public.community_upvotes;
CREATE POLICY "Authenticated users manage own upvotes" ON public.community_upvotes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Policies: moderation_reports
DROP POLICY IF EXISTS "Authenticated users can file reports" ON public.moderation_reports;
CREATE POLICY "Authenticated users can file reports" ON public.moderation_reports
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admin can read and resolve reports" ON public.moderation_reports;
CREATE POLICY "Admin can read and resolve reports" ON public.moderation_reports
  FOR ALL USING (public.is_tpl_admin()) WITH CHECK (public.is_tpl_admin());
