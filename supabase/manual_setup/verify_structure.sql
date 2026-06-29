-- Ivaretatt v0.9 verification SQL.
--
-- Run after:
--   1. supabase/migrations/001_initial_schema.sql
--   2. supabase/migrations/002_auth_profile_bootstrap.sql
--   3. supabase/migrations/003_birth_year_and_birthday_privacy.sql
--   4. Supabase Auth user ivaretatt.test@example.com exists
--   5. supabase/seed.sql
--
-- Expected result:
--   Every row should have ok = true.
--   sent_reminders and audit_logs may be empty; the check verifies that they exist.

with expected_tables(table_name) as (
  values
    ('organizations'),
    ('organization_locations'),
    ('users'),
    ('organization_members'),
    ('employees'),
    ('employee_dates'),
    ('food_preferences'),
    ('custom_milestones'),
    ('reminder_schedules'),
    ('sent_reminders'),
    ('action_tasks'),
    ('audit_logs')
),
table_checks as (
  select
    'table_exists:' || table_name as check_name,
    to_regclass('public.' || table_name) is not null as ok,
    'Expected public.' || table_name as details
  from expected_tables
),
rls_checks as (
  select
    'rls_enabled:' || table_name as check_name,
    coalesce(c.relrowsecurity, false) as ok,
    'RLS should be enabled on public.' || table_name as details
  from expected_tables
  left join pg_class c on c.oid = to_regclass('public.' || table_name)
),
policy_checks as (
  select
    'policy_exists:' || policy_name as check_name,
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and policyname = policy_name
    ) as ok,
    'Expected RLS policy ' || policy_name as details
  from (values
    ('users_own_profile'),
    ('organizations_member_access'),
    ('locations_member_access'),
    ('members_member_access'),
    ('employees_member_access'),
    ('employee_dates_member_access'),
    ('food_preferences_member_access'),
    ('custom_milestones_member_access'),
    ('reminder_schedules_member_access'),
    ('sent_reminders_member_access'),
    ('action_tasks_member_access'),
    ('audit_logs_member_access')
  ) as policies(policy_name)
),
constraint_checks as (
  select
    'constraint_or_index:' || check_name as check_name,
    ok,
    details
  from (values
    (
      'organization_members_unique_org_user',
      exists (
        select 1
        from pg_constraint
        where conrelid = to_regclass('public.organization_members')
          and contype = 'u'
      ),
      'organization_members should have a unique organization/user constraint'
    ),
    (
      'food_preferences_allowlist',
      exists (
        select 1
        from pg_constraint
        where conrelid = to_regclass('public.food_preferences')
          and contype = 'c'
          and pg_get_constraintdef(oid) like '%glutenFree%'
          and pg_get_constraintdef(oid) like '%noFoodCelebration%'
      ),
      'food_preferences.preference_type should be constrained to the allowlist'
    ),
    (
      'reminder_offsets_allowlist',
      exists (
        select 1
        from pg_constraint
        where conrelid = to_regclass('public.reminder_schedules')
          and contype = 'c'
          and pg_get_constraintdef(oid) like '%14%'
          and pg_get_constraintdef(oid) like '%0%'
      ),
      'reminder_schedules.offset_days should be constrained to 14, 7, 1, 0'
    ),
    (
      'sent_reminders_dedupe_unique',
      exists (
        select 1
        from pg_constraint
        where conrelid = to_regclass('public.sent_reminders')
          and contype = 'u'
      ),
      'sent_reminders should have a unique dedupe constraint'
    ),
    (
      'auth_profile_trigger',
      exists (
        select 1
        from pg_trigger
        where tgname = 'on_auth_user_created'
          and tgrelid = to_regclass('auth.users')
      ),
      'auth.users should have trigger on_auth_user_created'
    ),
    (
      'organization_age_display_mode_column',
      exists (
        select 1
        from information_schema.columns
        where table_schema = 'public'
          and table_name = 'organizations'
          and column_name = 'show_age_in_birthday_reminders'
      ),
      'organizations should contain show_age_in_birthday_reminders'
    ),
    (
      'organization_milestone_ages_column',
      exists (
        select 1
        from information_schema.columns
        where table_schema = 'public'
          and table_name = 'organizations'
          and column_name = 'milestone_birthday_ages'
      ),
      'organizations should contain milestone_birthday_ages'
    ),
    (
      'employee_birth_year_column',
      exists (
        select 1
        from information_schema.columns
        where table_schema = 'public'
          and table_name = 'employee_dates'
          and column_name = 'birth_year'
      ),
      'employee_dates should contain optional birth_year'
    ),
    (
      'employee_age_display_column',
      exists (
        select 1
        from information_schema.columns
        where table_schema = 'public'
          and table_name = 'employees'
          and column_name = 'age_display_enabled'
      ),
      'employees should contain age_display_enabled'
    ),
    (
      'birthday_priority_allowlist',
      exists (
        select 1
        from pg_constraint
        where conrelid = to_regclass('public.employees')
          and contype = 'c'
          and pg_get_constraintdef(oid) like '%important%'
          and pg_get_constraintdef(oid) like '%normal%'
      ),
      'employees.birthday_priority should be constrained to normal/important'
    ),
    (
      'action_tasks_checklist_column',
      exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'action_tasks' and column_name = 'checklist'
      ),
      'action_tasks should contain checklist (jsonb) from migration 005'
    ),
    (
      'organization_greeting_tone_column',
      exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'organizations' and column_name = 'default_greeting_tone'
      ),
      'organizations should contain default_greeting_tone from migration 006'
    )
  ) as checks(check_name, ok, details)
),
seed_checks as (
  select * from (values
    (
      'seed:test_auth_user_exists',
      exists (select 1 from auth.users where lower(email) = 'ivaretatt.test@example.com'),
      'Auth user ivaretatt.test@example.com must exist before seed'
    ),
    (
      'seed:test_public_user_exists',
      exists (select 1 from public.users where lower(email) = 'ivaretatt.test@example.com' and deleted_at is null),
      'public.users profile for test user should exist'
    ),
    (
      'seed:test_organization_exists',
      exists (select 1 from public.organizations where id = '10000000-0000-4000-8000-000000000001' and deleted_at is null),
      'Seed organization should exist'
    ),
    (
      'seed:test_membership_exists',
      exists (
        select 1
        from public.organization_members om
        join public.users u on u.id = om.user_id
        where om.organization_id = '10000000-0000-4000-8000-000000000001'
          and lower(u.email) = 'ivaretatt.test@example.com'
          and om.role in ('owner', 'leader')
          and om.deleted_at is null
      ),
      'Test user should be owner/leader in the seed organization'
    ),
    (
      'seed:employee_count_at_least_8',
      (
        select count(*) >= 8
        from public.employees
        where organization_id = '10000000-0000-4000-8000-000000000001'
          and deleted_at is null
      ),
      'Seed should contain at least 8 fictive employees'
    ),
    (
      'seed:birthday_count_3',
      (
        select count(*) = 3
        from public.employee_dates
        where organization_id = '10000000-0000-4000-8000-000000000001'
          and date_type = 'birthday'
          and deleted_at is null
      ),
      'Seed should contain exactly 3 birthday rows with optional birth year'
    ),
    (
      'seed:birth_year_optional_examples',
      (
        select count(*) >= 1
        from public.employee_dates
        where organization_id = '10000000-0000-4000-8000-000000000001'
          and date_type = 'birthday'
          and birth_year is not null
          and deleted_at is null
      ),
      'Seed should contain at least one optional birth_year example'
    ),
    (
      'seed:work_start_count_at_least_1',
      (
        select count(*) >= 1
        from public.employee_dates
        where organization_id = '10000000-0000-4000-8000-000000000001'
          and date_type = 'work_start'
          and deleted_at is null
      ),
      'Seed should contain at least one work anniversary basis'
    ),
    (
      'seed:custom_milestone_count_at_least_2',
      (
        select count(*) >= 2
        from public.custom_milestones
        where organization_id = '10000000-0000-4000-8000-000000000001'
          and deleted_at is null
      ),
      'Seed should contain at least two custom milestones'
    ),
    (
      'seed:reminder_schedules_offsets',
      (
        select count(*) >= 24
          and bool_and(offset_days in (14, 7, 1, 0))
        from public.reminder_schedules
        where organization_id = '10000000-0000-4000-8000-000000000001'
      ),
      'Seed should contain reminder schedules using only 14, 7, 1, 0'
    ),
    (
      'table_exists:sent_reminders_can_be_empty',
      to_regclass('public.sent_reminders') is not null,
      'sent_reminders table should exist; it may be empty before cron test'
    ),
    (
      'table_exists:audit_logs_can_be_empty',
      to_regclass('public.audit_logs') is not null,
      'audit_logs table should exist; it may be empty before actions/cron'
    )
  ) as checks(check_name, ok, details)
)
select check_name, ok, details
from table_checks
union all select check_name, ok, details from rls_checks
union all select check_name, ok, details from policy_checks
union all select check_name, ok, details from constraint_checks
union all select check_name, ok, details from seed_checks
order by ok asc, check_name asc;
