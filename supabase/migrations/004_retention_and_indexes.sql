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
