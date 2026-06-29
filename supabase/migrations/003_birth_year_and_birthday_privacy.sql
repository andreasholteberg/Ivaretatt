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
