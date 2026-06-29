-- ============================================================================
-- Ivaretatt — SAMLET SKJEMA (migrasjon 001 + 002 + 003 + 004)
-- ============================================================================
-- Slik bruker du denne:
--   1. Kopier ALT i denne filen og lim inn i Supabase SQL Editor. Kjør.
--   2. Gå til Authentication -> Users og opprett brukeren
--        ivaretatt.test@example.com  (med et privat testpassord).
--   3. Kopier ALT i supabase/seed.sql og lim inn i SQL Editor. Kjør.
--   4. (Valgfritt) Kjør supabase/manual_setup/verify_structure.sql for sjekk.
-- Ikke lim service-role-nøkkel inn i SQL Editor. Ikke bruk ekte ansatte.
-- ============================================================================


-- ########## 001_initial_schema.sql ##########
-- Ivaretatt v0.6: Supabase/PostgreSQL-compatible foundation.
-- Birth years are intentionally not stored. Free-text health data is not allowed.

create extension if not exists pgcrypto;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.organization_locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  address text not null check (char_length(address) <= 500),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index organization_locations_one_primary_idx
  on public.organization_locations (organization_id) where is_primary and deleted_at is null;
create index organization_locations_org_idx on public.organization_locations (organization_id);

-- Supabase Auth owns credentials. This table contains only the app profile.
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null check (char_length(email) <= 320),
  display_name text check (char_length(display_name) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index users_email_lower_idx on public.users (lower(email)) where deleted_at is null;

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null check (role in ('owner', 'leader')),
  notification_email text check (char_length(notification_email) <= 320),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (organization_id, user_id)
);
create index organization_members_user_idx on public.organization_members (user_id) where deleted_at is null;
create index organization_members_org_idx on public.organization_members (organization_id) where deleted_at is null;

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 100),
  last_name text not null check (char_length(last_name) between 1 and 100),
  email text check (char_length(email) <= 320),
  is_active boolean not null default true,
  celebration_enabled boolean not null default true,
  food_celebration_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index employees_org_active_idx on public.employees (organization_id, is_active) where deleted_at is null;

create table public.employee_dates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  date_type text not null check (date_type in ('birthday', 'work_start')),
  month smallint check (month between 1 and 12),
  day smallint check (day between 1 and 31),
  date_value date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (
    (date_type = 'birthday' and month is not null and day is not null and date_value is null)
    or (date_type = 'work_start' and date_value is not null and month is null and day is null)
  ),
  unique (employee_id, date_type)
);
create index employee_dates_org_idx on public.employee_dates (organization_id, date_type) where deleted_at is null;

create table public.food_preferences (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  preference_type text not null check (preference_type in (
    'glutenFree', 'dairyFree', 'lactoseFree', 'nutFree',
    'vegetarian', 'vegan', 'noFoodCelebration'
  )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (employee_id, preference_type)
);
create index food_preferences_org_idx on public.food_preferences (organization_id) where deleted_at is null;

create table public.custom_milestones (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 1000),
  event_date date not null,
  category text not null check (category in (
    'product_launch', 'project_milestone', 'internal_celebration', 'first_day',
    'farewell', 'team_day', 'course_day', 'custom'
  )),
  scope text not null check (scope in ('organization', 'team', 'employee', 'custom')),
  employee_id uuid references public.employees(id) on delete set null,
  team_name text check (char_length(team_name) <= 160),
  celebration_enabled boolean not null default true,
  food_relevant boolean not null default false,
  flower_relevant boolean not null default false,
  greeting_relevant boolean not null default true,
  created_by_user_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check ((scope = 'employee' and employee_id is not null) or scope <> 'employee'),
  check ((scope = 'team' and team_name is not null) or scope <> 'team')
);
create index custom_milestones_org_date_idx on public.custom_milestones (organization_id, event_date) where deleted_at is null;

create table public.reminder_schedules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  event_type text not null check (event_type in ('birthday', 'work_anniversary', 'custom_milestone')),
  employee_id uuid references public.employees(id) on delete cascade,
  custom_milestone_id uuid references public.custom_milestones(id) on delete cascade,
  offset_days smallint not null check (offset_days in (14, 7, 1, 0)),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (event_type in ('birthday', 'work_anniversary') and employee_id is not null and custom_milestone_id is null)
    or (event_type = 'custom_milestone' and custom_milestone_id is not null and employee_id is null)
  )
);
create index reminder_schedules_org_idx on public.reminder_schedules (organization_id, enabled);
create unique index reminder_schedules_employee_unique_idx
  on public.reminder_schedules (organization_id, event_type, employee_id, offset_days)
  where employee_id is not null;
create unique index reminder_schedules_custom_unique_idx
  on public.reminder_schedules (organization_id, custom_milestone_id, offset_days)
  where custom_milestone_id is not null;

create table public.sent_reminders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  event_type text not null check (event_type in ('birthday', 'work_anniversary', 'custom_milestone')),
  event_id text not null check (char_length(event_id) <= 200),
  event_date date not null,
  offset_days smallint not null check (offset_days in (14, 7, 1, 0)),
  recipient_email text not null check (char_length(recipient_email) <= 320),
  delivery_status text not null check (delivery_status in ('sent', 'failed', 'simulated')),
  provider_message_id text check (char_length(provider_message_id) <= 200),
  sent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, event_type, event_id, event_date, offset_days, recipient_email)
);
create index sent_reminders_org_sent_idx on public.sent_reminders (organization_id, sent_at desc);

create table public.action_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  event_type text not null check (event_type in ('birthday', 'work_anniversary', 'custom_milestone')),
  event_id text not null check (char_length(event_id) <= 200),
  action_type text check (action_type in ('cake', 'flowers', 'greeting', 'direct')),
  status text not null check (status in ('upcoming', 'needs_action', 'handled', 'skipped', 'snoozed', 'expired')),
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (organization_id, event_id)
);
create index action_tasks_org_status_idx on public.action_tasks (organization_id, status) where deleted_at is null;

-- No arbitrary detail/prompt/title column: metadata must remain technical and allowlisted.
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_user_id uuid references public.users(id) on delete set null,
  action_type text not null check (char_length(action_type) <= 100),
  object_type text not null check (object_type in ('organization', 'employee', 'custom_milestone', 'reminder', 'action_task', 'system')),
  object_id text check (char_length(object_id) <= 200),
  status text not null check (char_length(status) <= 50),
  technical_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index audit_logs_org_created_idx on public.audit_logs (organization_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'organizations', 'organization_locations', 'users', 'organization_members',
    'employees', 'employee_dates', 'food_preferences', 'custom_milestones',
    'reminder_schedules', 'sent_reminders', 'action_tasks', 'audit_logs'
  ] loop
    execute format('create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()', table_name, table_name);
  end loop;
end $$;

-- Supabase RLS foundation. Service-role cron bypasses RLS; users see only memberships.
create or replace function public.is_organization_member(target_organization_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = target_organization_id
      and user_id = auth.uid()
      and deleted_at is null
  );
$$;

alter table public.organizations enable row level security;
alter table public.organization_locations enable row level security;
alter table public.users enable row level security;
alter table public.organization_members enable row level security;
alter table public.employees enable row level security;
alter table public.employee_dates enable row level security;
alter table public.food_preferences enable row level security;
alter table public.custom_milestones enable row level security;
alter table public.reminder_schedules enable row level security;
alter table public.sent_reminders enable row level security;
alter table public.action_tasks enable row level security;
alter table public.audit_logs enable row level security;

create policy users_own_profile on public.users for select using (id = auth.uid());
create policy organizations_member_access on public.organizations for all using (public.is_organization_member(id)) with check (public.is_organization_member(id));
create policy locations_member_access on public.organization_locations for all using (public.is_organization_member(organization_id)) with check (public.is_organization_member(organization_id));
create policy members_member_access on public.organization_members for select using (public.is_organization_member(organization_id));
create policy employees_member_access on public.employees for all using (public.is_organization_member(organization_id)) with check (public.is_organization_member(organization_id));
create policy employee_dates_member_access on public.employee_dates for all using (public.is_organization_member(organization_id)) with check (public.is_organization_member(organization_id));
create policy food_preferences_member_access on public.food_preferences for all using (public.is_organization_member(organization_id)) with check (public.is_organization_member(organization_id));
create policy custom_milestones_member_access on public.custom_milestones for all using (public.is_organization_member(organization_id)) with check (public.is_organization_member(organization_id));
create policy reminder_schedules_member_access on public.reminder_schedules for all using (public.is_organization_member(organization_id)) with check (public.is_organization_member(organization_id));
create policy sent_reminders_member_access on public.sent_reminders for select using (public.is_organization_member(organization_id));
create policy action_tasks_member_access on public.action_tasks for all using (public.is_organization_member(organization_id)) with check (public.is_organization_member(organization_id));
create policy audit_logs_member_access on public.audit_logs for select using (public.is_organization_member(organization_id));


-- ########## 002_auth_profile_bootstrap.sql ##########
-- Ivaretatt v0.7: private test authentication bootstrap.
-- Credentials remain owned by Supabase Auth; public.users is only an app profile.

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, new.id::text || '@invalid.local'),
    nullif(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = coalesce(excluded.display_name, public.users.display_name),
        deleted_at = null;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of email, raw_user_meta_data on auth.users
  for each row execute function public.handle_new_auth_user();

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

comment on function public.handle_new_auth_user() is
  'Copies only email and optional display name from Supabase Auth into the Ivaretatt profile.';


-- ########## 003_birth_year_and_birthday_privacy.sql ##########
-- Ivaretatt v0.9: optional birth year and privacy-controlled age display.
-- Age is never stored. birth_year is optional and used only to calculate age at runtime.

alter table public.organizations
  add column if not exists show_age_in_birthday_reminders text not null default 'never',
  add column if not exists milestone_birthday_ages integer[] not null default array[30, 40, 50, 60]::integer[];

alter table public.employees
  add column if not exists age_display_enabled boolean not null default false,
  add column if not exists birthday_priority text not null default 'normal';

alter table public.employee_dates
  add column if not exists birth_year integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'organizations_age_display_mode_check'
      and conrelid = 'public.organizations'::regclass
  ) then
    alter table public.organizations
      add constraint organizations_age_display_mode_check
      check (show_age_in_birthday_reminders in ('never', 'milestones_only', 'always_when_available'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'organizations_milestone_birthday_ages_check'
      and conrelid = 'public.organizations'::regclass
  ) then
    alter table public.organizations
      add constraint organizations_milestone_birthday_ages_check
      check (
        milestone_birthday_ages is not null
        and cardinality(milestone_birthday_ages) between 0 and 20
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'employees_birthday_priority_check'
      and conrelid = 'public.employees'::regclass
  ) then
    alter table public.employees
      add constraint employees_birthday_priority_check
      check (birthday_priority in ('normal', 'important'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'employee_dates_birth_year_check'
      and conrelid = 'public.employee_dates'::regclass
  ) then
    alter table public.employee_dates
      add constraint employee_dates_birth_year_check
      check (birth_year is null or (date_type = 'birthday' and birth_year between 1900 and 2100));
  end if;
end $$;

comment on column public.employee_dates.birth_year is
  'Optional birth year for runtime age calculation. The calculated age is not stored.';
comment on column public.employees.age_display_enabled is
  'Employee-level permission/preference for showing calculated age in birthday reminders.';
comment on column public.organizations.show_age_in_birthday_reminders is
  'Organization policy for whether calculated age may appear in leader birthday reminders.';


-- ########## 004_retention_and_indexes.sql ##########
-- Ivaretatt: retention/cleanup-funksjoner + hjelpeindekser.
-- Retention-vinduene her følger UTKASTET i docs/RETENTION_POLICY.md.
-- Behandlingsansvarlig må godkjenne endelige vinduer før disse planlegges mot
-- ekte data. Å opprette funksjonene gjør ingenting i seg selv; de må kalles
-- (manuelt, eller via en planlagt service-role-jobb / pg_cron).

-- Hjelpeindekser for oppslag på én ansatt (granulær CRUD + selvbetjent onboarding/Fase F).
create index if not exists employee_dates_employee_idx
  on public.employee_dates (employee_id) where deleted_at is null;
create index if not exists food_preferences_employee_idx
  on public.food_preferences (employee_id) where deleted_at is null;

-- 1) Hard-slett rader som ble soft-deleted for mer enn `retention_days` siden.
create or replace function public.purge_soft_deleted(retention_days integer default 90)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  cutoff timestamptz := now() - make_interval(days => greatest(retention_days, 1));
  removed integer := 0;
  n integer;
begin
  delete from public.food_preferences where deleted_at is not null and deleted_at < cutoff; get diagnostics n = row_count; removed := removed + n;
  delete from public.employee_dates where deleted_at is not null and deleted_at < cutoff; get diagnostics n = row_count; removed := removed + n;
  delete from public.custom_milestones where deleted_at is not null and deleted_at < cutoff; get diagnostics n = row_count; removed := removed + n;
  delete from public.action_tasks where deleted_at is not null and deleted_at < cutoff; get diagnostics n = row_count; removed := removed + n;
  delete from public.employees where deleted_at is not null and deleted_at < cutoff; get diagnostics n = row_count; removed := removed + n;
  delete from public.organization_locations where deleted_at is not null and deleted_at < cutoff; get diagnostics n = row_count; removed := removed + n;
  delete from public.organization_members where deleted_at is not null and deleted_at < cutoff; get diagnostics n = row_count; removed := removed + n;
  delete from public.users where deleted_at is not null and deleted_at < cutoff; get diagnostics n = row_count; removed := removed + n;
  delete from public.organizations where deleted_at is not null and deleted_at < cutoff; get diagnostics n = row_count; removed := removed + n;
  return removed;
end;
$$;

-- 2) Slett tekniske sendings-logger eldre enn `retention_days` (dedup/feilsøking).
create or replace function public.prune_sent_reminders(retention_days integer default 180)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  delete from public.sent_reminders where sent_at < now() - make_interval(days => greatest(retention_days, 1));
  get diagnostics n = row_count;
  return n;
end;
$$;

-- 3) Slett tekniske auditlogger eldre enn `retention_days`.
create or replace function public.prune_audit_logs(retention_days integer default 365)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  delete from public.audit_logs where created_at < now() - make_interval(days => greatest(retention_days, 1));
  get diagnostics n = row_count;
  return n;
end;
$$;

-- 4) Samlefunksjon med utkast-vinduene. Returnerer en JSON-oppsummering.
create or replace function public.run_retention(
  soft_deleted_days integer default 90,
  sent_reminders_days integer default 180,
  audit_logs_days integer default 365
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  purged integer;
  reminders integer;
  audits integer;
begin
  purged := public.purge_soft_deleted(soft_deleted_days);
  reminders := public.prune_sent_reminders(sent_reminders_days);
  audits := public.prune_audit_logs(audit_logs_days);
  return jsonb_build_object(
    'soft_deleted_removed', purged,
    'sent_reminders_removed', reminders,
    'audit_logs_removed', audits,
    'ran_at', now()
  );
end;
$$;

-- Disse skal ikke kunne kalles av app-brukere; bare service-role/admin kjører dem.
revoke all on function public.purge_soft_deleted(integer) from public, anon, authenticated;
revoke all on function public.prune_sent_reminders(integer) from public, anon, authenticated;
revoke all on function public.prune_audit_logs(integer) from public, anon, authenticated;
revoke all on function public.run_retention(integer, integer, integer) from public, anon, authenticated;
grant execute on function public.run_retention(integer, integer, integer) to service_role;

comment on function public.run_retention(integer, integer, integer) is
  'Ivaretatt retention: hard-sletter lenge soft-deletede rader og beskjaerer gamle tekniske logger. Vinduene maa godkjennes av behandlingsansvarlig foer planlegging mot ekte data.';

-- =====================================================================
-- 005_action_checklist.sql
-- =====================================================================
alter table public.action_tasks
  add column if not exists checklist jsonb not null default '{}'::jsonb;

comment on column public.action_tasks.checklist is
  'Strukturert sjekkliste for markeringen: {greeting,food,dietary,flowers: bool, assignedTo?: text}. Operasjonell metadata, ikke sensitive personopplysninger.';

-- =====================================================================
-- 006_org_greeting_tone.sql
-- =====================================================================
alter table public.organizations
  add column if not exists default_greeting_tone text;

comment on column public.organizations.default_greeting_tone is
  'Standard tonefall som forhaandsvelges i hilsen-generatoren (firmastemme). Kort tekstvalg, ikke sensitivt.';
