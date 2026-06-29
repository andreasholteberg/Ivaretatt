-- Ivaretatt manual setup entrypoint.
--
-- Purpose:
--   Local overview for schema setup order.
--
-- Recommended for Supabase SQL Editor:
--   1. Open supabase/migrations/001_initial_schema.sql, copy all, run.
--   2. Open supabase/migrations/002_auth_profile_bootstrap.sql, copy all, run.
--   3. Open supabase/migrations/003_birth_year_and_birthday_privacy.sql, copy all, run.
--   4. Open supabase/migrations/004_retention_and_indexes.sql, copy all, run.
--
-- Do not paste this file into Supabase SQL Editor unless your SQL client supports
-- psql meta-commands such as \ir. Supabase SQL Editor normally does not.
--
-- If you use psql locally against the Supabase database, run this from this
-- directory to execute schema + auth bootstrap:

\ir ../migrations/001_initial_schema.sql
\ir ../migrations/002_auth_profile_bootstrap.sql
\ir ../migrations/003_birth_year_and_birthday_privacy.sql
\ir ../migrations/004_retention_and_indexes.sql

-- Seed is intentionally separate because it requires an actual Supabase Auth user:
--   ivaretatt.test@example.com
--
-- RLS cross-organization fixture is also intentionally separate because it
-- requires three actual Supabase Auth users.
