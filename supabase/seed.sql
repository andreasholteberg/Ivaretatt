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
