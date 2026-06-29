-- ============================================================================
-- verify_rls.sql — RLS-isolasjonstest med ekte rolle-/JWT-simulering (H4)
-- ============================================================================
-- Kjør HELE denne i Supabase → SQL Editor → New query → Run.
--
-- Hva den gjør: simulerer ekte innloggede brukere ved å sette `role` og
-- `request.jwt.claims` (det auth.uid() leser), og sjekker at radnivå-sikkerheten
-- (RLS) faktisk isolerer organisasjonene. Den lager en MIDLERTIDIG «org B» og
-- ruller alt tilbake til slutt (BEGIN … ROLLBACK), så ingenting lagres.
--
-- Forutsetning: Steg 3 (seed) er kjørt, slik at org A + seed-brukeren finnes.
--
-- Kritiske sikkerhetssjekker (FEILER hardt ved brudd):
--   * bruker A ser IKKE org B
--   * bruker A kan IKKE skrive til org B
--   * bruker uten organisasjon ser INGEN rader
--   * anon (ingen innlogging) ser INGEN rader
-- «Ser egen org» rapporteres som INFO (avhenger av table-grants til
-- `authenticated`; appen leser uansett data via service-role server-side).
--
-- Forventet: en rekke «OK: …»-meldinger og til slutt «RLS-ISOLASJON BESTATT».
-- Ved brudd: spørringen stopper med en «SIKKERHETSBRUDD: …»-feil.
-- ============================================================================

begin;

do $$
declare
  org_a  constant uuid := '10000000-0000-4000-8000-000000000001';
  org_b  constant uuid := 'bbbbbbbb-0000-4000-8000-0000000000bb';
  emp_b  constant uuid := 'bbbbbbbb-0000-4000-8000-0000000000e1';
  nobody constant uuid := 'ffffffff-0000-4000-8000-0000000000ff';
  user_a uuid;
  own_cnt int;
  leak_cnt int;
  wrote boolean := false;
begin
  -- Oppsett kjøres som postgres/service (utenfor RLS).
  select user_id into user_a
  from public.organization_members
  where organization_id = org_a and deleted_at is null
  limit 1;
  if user_a is null then
    raise exception 'Fant ingen seed-bruker i org A. Kjor Steg 3 (seed) forst.';
  end if;

  insert into public.organizations (id, name)
  values (org_b, 'RLS-TEST org B (midlertidig)');
  insert into public.employees (id, organization_id, first_name, last_name, is_active, celebration_enabled, food_celebration_enabled)
  values (emp_b, org_b, 'TestB', 'Bruker', true, true, true);

  -- ---------- Som bruker A (medlem av org A) ----------
  perform set_config('request.jwt.claims', json_build_object('sub', user_a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into own_cnt  from public.employees where organization_id = org_a;
  select count(*) into leak_cnt from public.employees where organization_id = org_b;

  if leak_cnt <> 0 then
    raise exception 'SIKKERHETSBRUDD: bruker A ser % rad(er) fra org B (skal vaere 0).', leak_cnt;
  end if;
  raise notice 'OK: bruker A ser 0 rader fra org B (isolasjon holder).';
  raise notice 'INFO: bruker A ser % rad(er) i egen org A (0 kan bety manglende table-grant til authenticated; ikke et sikkerhetsbrudd).', own_cnt;

  -- Skriveforsøk mot org B skal avvises.
  begin
    insert into public.employees (organization_id, first_name, last_name, is_active, celebration_enabled, food_celebration_enabled)
    values (org_b, 'Skal', 'Feile', true, true, true);
    wrote := true;
  exception when others then
    raise notice 'OK: skriv til org B ble avvist for bruker A (%).', sqlerrm;
  end;
  if wrote then
    raise exception 'SIKKERHETSBRUDD: bruker A fikk skrive til org B.';
  end if;

  reset role;

  -- ---------- Som bruker uten organisasjon ----------
  perform set_config('request.jwt.claims', json_build_object('sub', nobody::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into leak_cnt from public.employees;
  if leak_cnt <> 0 then
    raise exception 'SIKKERHETSBRUDD: bruker uten org ser % rad(er) (skal vaere 0).', leak_cnt;
  end if;
  raise notice 'OK: bruker uten organisasjon ser 0 rader.';
  reset role;

  -- ---------- Som anon (ingen innlogging) ----------
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  select count(*) into leak_cnt from public.employees;
  if leak_cnt <> 0 then
    raise exception 'SIKKERHETSBRUDD: anon ser % rad(er) (skal vaere 0).', leak_cnt;
  end if;
  raise notice 'OK: anon ser 0 rader.';
  reset role;

  raise notice '==================================================';
  raise notice ' RLS-ISOLASJON BESTATT - ingen kryss-tilgang funnet';
  raise notice '==================================================';
end $$;

rollback;
