-- Ivaretatt v0.9: optional private live RLS fixture.
-- Run after migrations 001/002 and after creating these Auth users:
--   ivaretatt.user-a@example.com
--   ivaretatt.user-b@example.com
--   ivaretatt.no-org@example.com
-- The no-org user is intentionally not inserted into organization_members.
-- This file creates a fixture only. Use manual_setup/RLS_TEST_INSTRUCTIONS.md
-- to verify RLS with real Supabase Auth sessions/API tokens.

do $$
declare
  user_a uuid;
  user_b uuid;
  no_org_user uuid;
  org_a constant uuid := '10000000-0000-4000-8000-0000000000a1';
  org_b constant uuid := '10000000-0000-4000-8000-0000000000b1';
begin
  select id into user_a from auth.users where lower(email) = 'ivaretatt.user-a@example.com' limit 1;
  select id into user_b from auth.users where lower(email) = 'ivaretatt.user-b@example.com' limit 1;
  select id into no_org_user from auth.users where lower(email) = 'ivaretatt.no-org@example.com' limit 1;

  if user_a is null or user_b is null or no_org_user is null then
    raise exception 'Create ivaretatt.user-a@example.com, ivaretatt.user-b@example.com and ivaretatt.no-org@example.com in Supabase Auth before running rls_cross_org_test.sql';
  end if;

  insert into public.users (id, email, display_name) values
    (user_a, 'ivaretatt.user-a@example.com', 'User A'),
    (user_b, 'ivaretatt.user-b@example.com', 'User B'),
    (no_org_user, 'ivaretatt.no-org@example.com', 'No Org User')
  on conflict (id) do update set email = excluded.email, display_name = excluded.display_name, deleted_at = null;

  insert into public.organizations (id, name, deleted_at) values
    (org_a, 'Organization A', null),
    (org_b, 'Organization B', null)
  on conflict (id) do update set name = excluded.name, deleted_at = null;

  insert into public.organization_locations (id, organization_id, name, address, is_primary, deleted_at) values
    ('11000000-0000-4000-8000-0000000000a1', org_a, 'A-kontoret', 'A-veien 1, 0001 Oslo', true, null),
    ('11000000-0000-4000-8000-0000000000b1', org_b, 'B-kontoret', 'B-veien 1, 0001 Oslo', true, null)
  on conflict (id) do update set address = excluded.address, is_primary = true, deleted_at = null;

  insert into public.organization_members (id, organization_id, user_id, role, notification_email, deleted_at) values
    ('12000000-0000-4000-8000-0000000000a1', org_a, user_a, 'owner', 'ivaretatt.user-a@example.com', null),
    ('12000000-0000-4000-8000-0000000000b1', org_b, user_b, 'owner', 'ivaretatt.user-b@example.com', null)
  on conflict (organization_id, user_id) do update set role = excluded.role, notification_email = excluded.notification_email, deleted_at = null;

  insert into public.employees (id, organization_id, first_name, last_name, email, is_active, celebration_enabled, food_celebration_enabled, deleted_at) values
    ('20000000-0000-4000-8000-0000000000a1', org_a, 'Demo-OrgA', 'Fiktivson', 'demo-orga@example.invalid', true, true, true, null),
    ('20000000-0000-4000-8000-0000000000b1', org_b, 'Demo-OrgB', 'Fiktivson', 'demo-orgb@example.invalid', true, true, true, null)
  on conflict (id) do update set first_name = excluded.first_name, last_name = excluded.last_name, deleted_at = null;

  insert into public.custom_milestones (
    id, organization_id, title, description, event_date, category, scope,
    celebration_enabled, food_relevant, flower_relevant, greeting_relevant,
    created_by_user_id, deleted_at
  ) values
    ('30000000-0000-4000-8000-0000000000a1', org_a, 'A-milepæl', null, '2026-07-01', 'custom', 'organization', true, false, false, true, user_a, null),
    ('30000000-0000-4000-8000-0000000000b1', org_b, 'B-milepæl', null, '2026-07-01', 'custom', 'organization', true, false, false, true, user_b, null)
  on conflict (id) do update set title = excluded.title, description = null, deleted_at = null;

  insert into public.audit_logs (organization_id, actor_user_id, action_type, object_type, object_id, status, technical_metadata) values
    (org_a, user_a, 'rls_fixture', 'system', 'org-a', 'success', '{"fixture":1}'::jsonb),
    (org_b, user_b, 'rls_fixture', 'system', 'org-b', 'success', '{"fixture":1}'::jsonb);
end $$;
