-- Rollback for Migration 003 (preserves Migration 002 profiles table & all user records)

DROP INDEX IF EXISTS public.idx_profiles_last_sign_in_at;
DROP INDEX IF EXISTS public.idx_profiles_created_at;

ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS email_verified,
  DROP COLUMN IF EXISTS last_sign_in_at,
  DROP COLUMN IF EXISTS provider;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE OF email, raw_user_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
