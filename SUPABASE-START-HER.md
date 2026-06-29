# Supabase-oppsett — START HER

Du skal gjøre **4 steg i rekkefølge**, ovenfra og ned.
Steg 1, 3 og 4 er SQL du limer inn. Steg 2 er noen klikk inne i Supabase (ingen SQL).

Hver SQL-boks har en grå ramme. Øverst står det **`START STEG …`** og nederst **`STOPP STEG …`**.
Kopier alt mellom dem (eller bruk kopier-knappen oppe i hjørnet av boksen), og lim inn i Supabase sin **SQL Editor**.

## Oversikt
- **Steg 1:** Lim inn SQL som lager alle tabeller. (Kjøres én gang på et nytt prosjekt.)
- **Steg 2:** Lag testbrukeren inne i Supabase. (Ingen SQL.)
- **Steg 3:** Lim inn SQL som legger inn testdata.
- **Steg 4 (valgfritt):** Lim inn SQL som sjekker at alt ble riktig.

Slik åpner du SQL Editor: i Supabase, klikk **SQL Editor** i venstremenyen → **New query** → lim inn → trykk **Run** (grønn knapp nede til høyre).

---

## Steg 1 — Lag alle tabellene

**Hvor:** SQL Editor → New query.
**Hva:** Kopier HELE den grå boksen under (fra `START STEG 1` til `STOPP STEG 1`), lim inn, trykk **Run**.
**Forvent:** «Success. No rows returned.» Da er alle tabeller, sikkerhetsregler (RLS), triggere og retention-funksjoner opprettet.

> Har du allerede kjørt Steg 1 før? Ikke kjør hele boksen på nytt (den vil klage på at tabeller finnes). Kjør i stedet bare linjene merket `005` og `006` nederst (`alter table public.action_tasks ... checklist ...`) — de er trygge å kjøre på nytt og legger til sjekkliste-kolonnen.
```sql
-- ===================== START STEG 1 — KOPIER FRA OG MED DENNE LINJEN =====================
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

-- 005: sjekkliste per markering (trygg aa kjoere paa nytt).
alter table public.action_tasks
  add column if not exists checklist jsonb not null default '{}'::jsonb;

comment on column public.action_tasks.checklist is
  'Strukturert sjekkliste for markeringen: {greeting,food,dietary,flowers: bool, assignedTo?: text}. Operasjonell metadata, ikke sensitive personopplysninger.';

-- 006: firmastemme (standard tonefall for hilsener, trygg aa kjoere paa nytt).
alter table public.organizations
  add column if not exists default_greeting_tone text;

-- ===================== STOPP STEG 1 — KOPIER TIL OG MED DENNE LINJEN =====================
```

---

## Steg 2 — Lag testbrukeren (INGEN SQL her)

Dette gjør du med musa inne i Supabase:

1. Klikk **Authentication** i venstremenyen.
2. Klikk **Users** → **Add user** → **Create new user**.
3. E-post: `ivaretatt.test@example.com`
4. Sett et passord du husker (bare en testbruker).
5. Huk av for «Auto Confirm User» hvis valget finnes, og klikk **Create user**.

Denne brukeren MÅ finnes før steg 3, fordi testdataene kobles til den.

---

## Steg 3 — Legg inn testdata

**Hvor:** SQL Editor → New query.
**Hva:** Kopier HELE den grå boksen under (fra `START STEG 3` til `STOPP STEG 3`), lim inn, trykk **Run**.
**Forvent:** «Success». Da ligger en fiktiv testorganisasjon med demo-ansatte inne.
**Får du feilen «Create ivaretatt.test@example.com…»?** Da hoppet du over steg 2 — lag brukeren først, og kjør steg 3 på nytt.
```sql
-- ===================== START STEG 3 — KOPIER FRA OG MED DENNE LINJEN =====================
-- PRIVATE TEST DATA ONLY. All people and addresses below are fictitious.
-- First create ivaretatt.test@example.com in Supabase Auth, then run this seed.

do $$
declare
  test_user_id uuid;
  org_id constant uuid := '10000000-0000-4000-8000-000000000001';
begin
  select id into test_user_id from auth.users where lower(email) = 'ivaretatt.test@example.com' limit 1;
  if test_user_id is null then
    raise exception 'Create ivaretatt.test@example.com in Supabase Auth before running seed.sql';
  end if;

  insert into public.users (id, email, display_name)
  values (test_user_id, 'ivaretatt.test@example.com', 'Ivaretatt Testleder')
  on conflict (id) do update set email = excluded.email, display_name = excluded.display_name, deleted_at = null;

  insert into public.organizations (id, name, show_age_in_birthday_reminders, milestone_birthday_ages, deleted_at)
  values (org_id, 'Fjordglimt Testverksted AS', 'milestones_only', array[30, 40, 50, 60]::integer[], null)
  on conflict (id) do update set
    name = excluded.name,
    show_age_in_birthday_reminders = excluded.show_age_in_birthday_reminders,
    milestone_birthday_ages = excluded.milestone_birthday_ages,
    deleted_at = null;

  insert into public.organization_locations (id, organization_id, name, address, is_primary, deleted_at)
  values ('11000000-0000-4000-8000-000000000001', org_id, 'Testkontoret', 'Prøveveien 7, 0188 Oslo', true, null)
  on conflict (id) do update set name = excluded.name, address = excluded.address, is_primary = true, deleted_at = null;

  insert into public.organization_members (id, organization_id, user_id, role, notification_email, deleted_at)
  values ('12000000-0000-4000-8000-000000000001', org_id, test_user_id, 'owner', 'ivaretatt.test@example.com', null)
  on conflict (organization_id, user_id) do update
    set role = excluded.role, notification_email = excluded.notification_email, deleted_at = null;

  insert into public.employees (id, organization_id, first_name, last_name, email, is_active, celebration_enabled, food_celebration_enabled, age_display_enabled, birthday_priority, deleted_at)
  values
    ('20000000-0000-4000-8000-000000000001', org_id, 'Demo-Ada', 'Fiktivson', 'demo-ada@example.invalid', true, true, true, true, 'important', null),
    ('20000000-0000-4000-8000-000000000002', org_id, 'Demo-Elias', 'Fiktivson', 'demo-elias@example.invalid', true, true, true, true, 'normal', null),
    ('20000000-0000-4000-8000-000000000003', org_id, 'Demo-Mina', 'Fiktivson', 'demo-mina@example.invalid', true, true, true, false, 'normal', null),
    ('20000000-0000-4000-8000-000000000004', org_id, 'Demo-Noah', 'Fiktivson', 'demo-noah@example.invalid', true, true, true, false, 'normal', null),
    ('20000000-0000-4000-8000-000000000005', org_id, 'Demo-Selma', 'Fiktivson', 'demo-selma@example.invalid', true, true, true, false, 'normal', null),
    ('20000000-0000-4000-8000-000000000006', org_id, 'Demo-Iver', 'Fiktivson', 'demo-iver@example.invalid', true, false, true, false, 'normal', null),
    ('20000000-0000-4000-8000-000000000007', org_id, 'Demo-Lea', 'Fiktivson', 'demo-lea@example.invalid', true, true, false, false, 'normal', null),
    ('20000000-0000-4000-8000-000000000008', org_id, 'Demo-Aksel', 'Fiktivson', 'demo-aksel@example.invalid', false, true, true, false, 'normal', null)
  on conflict (id) do update set
    first_name = excluded.first_name, last_name = excluded.last_name, email = excluded.email,
    is_active = excluded.is_active, celebration_enabled = excluded.celebration_enabled,
    food_celebration_enabled = excluded.food_celebration_enabled,
    age_display_enabled = excluded.age_display_enabled,
    birthday_priority = excluded.birthday_priority,
    deleted_at = null;

  delete from public.employee_dates where organization_id = org_id;
  insert into public.employee_dates (organization_id, employee_id, date_type, month, day, birth_year, date_value)
  values
    (org_id, '20000000-0000-4000-8000-000000000001', 'birthday', 6, 25, 1996, null),
    (org_id, '20000000-0000-4000-8000-000000000002', 'birthday', 7, 1, 1986, null),
    (org_id, '20000000-0000-4000-8000-000000000003', 'birthday', 7, 8, null, null),
    (org_id, '20000000-0000-4000-8000-000000000004', 'work_start', null, null, null, '2021-07-01');

  delete from public.food_preferences where organization_id = org_id;
  insert into public.food_preferences (organization_id, employee_id, preference_type)
  values
    (org_id, '20000000-0000-4000-8000-000000000001', 'glutenFree'),
    (org_id, '20000000-0000-4000-8000-000000000002', 'vegetarian'),
    (org_id, '20000000-0000-4000-8000-000000000003', 'nutFree'),
    (org_id, '20000000-0000-4000-8000-000000000007', 'noFoodCelebration');

  insert into public.custom_milestones (
    id, organization_id, title, description, event_date, category, scope,
    celebration_enabled, food_relevant, flower_relevant, greeting_relevant,
    created_by_user_id, deleted_at
  ) values
    ('30000000-0000-4000-8000-000000000001', org_id, 'Testlansering', null, '2026-06-25', 'product_launch', 'organization', true, true, false, true, test_user_id, null),
    ('30000000-0000-4000-8000-000000000002', org_id, 'Fiktiv teamdag', null, '2026-07-08', 'team_day', 'organization', true, true, false, true, test_user_id, null)
  on conflict (id) do update set
    title = excluded.title, description = null, event_date = excluded.event_date,
    category = excluded.category, scope = excluded.scope, celebration_enabled = true,
    food_relevant = excluded.food_relevant, flower_relevant = excluded.flower_relevant,
    greeting_relevant = excluded.greeting_relevant, deleted_at = null;

  delete from public.reminder_schedules where organization_id = org_id;
  insert into public.reminder_schedules (organization_id, event_type, employee_id, custom_milestone_id, offset_days, enabled)
  select org_id, source.event_type, source.employee_id, source.custom_milestone_id, offsets.offset_days, true
  from (values
    ('birthday'::text, '20000000-0000-4000-8000-000000000001'::uuid, null::uuid),
    ('birthday', '20000000-0000-4000-8000-000000000002'::uuid, null::uuid),
    ('birthday', '20000000-0000-4000-8000-000000000003'::uuid, null::uuid),
    ('work_anniversary', '20000000-0000-4000-8000-000000000004'::uuid, null::uuid),
    ('custom_milestone', null::uuid, '30000000-0000-4000-8000-000000000001'::uuid),
    ('custom_milestone', null::uuid, '30000000-0000-4000-8000-000000000002'::uuid)
  ) as source(event_type, employee_id, custom_milestone_id)
  cross join (values (14), (7), (1), (0)) as offsets(offset_days);
end $$;

-- ===================== STOPP STEG 3 — KOPIER TIL OG MED DENNE LINJEN =====================
```

---

## Steg 4 (valgfritt) — Sjekk at alt ble riktig

**Hvor:** SQL Editor → New query.
**Hva:** Kopier HELE den grå boksen under, lim inn, trykk **Run**.
**Forvent:** En tabell med en kolonne som heter **ok**. Alle rader skal vise **true**. (Er noen `false`, les teksten i `details` og gjør steget over på nytt.)
```sql
-- ===================== START STEG 4 — KOPIER FRA OG MED DENNE LINJEN =====================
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
order by ok asc, check_name a