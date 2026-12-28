-- Migration 003: Additive profile metadata for Google OAuth user registration & CSV export compatibility
-- Safe to run multiple times (idempotent). Preserves all existing data and Migrations 001 & 002.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'google',
  ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_last_sign_in_at ON public.profiles(last_sign_in_at DESC);

-- Update handle_new_user() to record provider, last_sign_in_at, and email_verified on signup/login
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role TEXT := 'member';
  auth_provider TEXT := COALESCE(NEW.raw_app_meta_data->>'provider', 'google');
  is_verified BOOLEAN := (NEW.email_confirmed_at IS NOT NULL)
    OR COALESCE((NEW.raw_user_meta_data->>'email_verified')::BOOLEAN, FALSE);
BEGIN
  IF LOWER(TRIM(NEW.email)) = 'vayam@threepointslondon.com' THEN
    assigned_role := 'admin';
  END IF;

  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    avatar_url,
    role,
    provider,
    last_sign_in_at,
    email_verified,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    LOWER(TRIM(NEW.email)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', SPLIT_PART(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture'),
    assigned_role,
    auth_provider,
    COALESCE(NEW.last_sign_in_at, NOW()),
    is_verified,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    provider = COALESCE(EXCLUDED.provider, public.profiles.provider),
    last_sign_in_at = COALESCE(NEW.last_sign_in_at, NOW()),
    email_verified = EXCLUDED.email_verified OR public.profiles.email_verified,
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
  AFTER INSERT OR UPDATE OF email, raw_user_meta_data, raw_app_meta_data, last_sign_in_at, email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Backfill existing auth.users into public.profiles safely without duplicates
INSERT INTO public.profiles (
  id,
  email,
  full_name,
  avatar_url,
  role,
  provider,
  last_sign_in_at,
  email_verified,
  created_at,
  updated_at
)
SELECT
  u.id,
  LOWER(TRIM(u.email)),
  COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', SPLIT_PART(u.email, '@', 1)),
  COALESCE(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture'),
  CASE WHEN LOWER(TRIM(u.email)) = 'vayam@threepointslondon.com' THEN 'admin' ELSE 'member' END,
  COALESCE(u.raw_app_meta_data->>'provider', 'google'),
  u.last_sign_in_at,
  (u.email_confirmed_at IS NOT NULL) OR COALESCE((u.raw_user_meta_data->>'email_verified')::BOOLEAN, FALSE),
  u.created_at,
  NOW()
FROM auth.users u
WHERE u.email IS NOT NULL
ON CONFLICT (id) DO UPDATE SET
  provider = COALESCE(EXCLUDED.provider, public.profiles.provider),
  last_sign_in_at = COALESCE(EXCLUDED.last_sign_in_at, public.profiles.last_sign_in_at),
  email_verified = EXCLUDED.email_verified OR public.profiles.email_verified,
  updated_at = NOW();
