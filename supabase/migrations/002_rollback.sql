-- Rollback for Migration 002 (does NOT touch Migration 001 tables)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP TABLE IF EXISTS public.moderation_reports;
DROP TABLE IF EXISTS public.community_upvotes;
DROP TABLE IF EXISTS public.community_replies;
DROP TABLE IF EXISTS public.community_threads;
DROP TABLE IF EXISTS public.article_comments;
DROP TABLE IF EXISTS public.editorial_layouts;
DROP TABLE IF EXISTS public.profiles;
DROP FUNCTION IF EXISTS public.is_tpl_admin();
