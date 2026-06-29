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
