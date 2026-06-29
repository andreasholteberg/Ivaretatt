# Retention policy draft

Dette er et utkast som må godkjennes av behandlingsansvarlig før reell bruk.

## Foreslåtte frister

- Aktive ansatte: beholdes så lenge de er relevante for organisasjonens merkedagsoppfølging.
- Deaktiverte/slettede ansatte: soft delete i en kort overgangsperiode, foreslått 30–90 dager, før hard delete.
- Fødselsår: slettes sammen med bursdagsraden eller når ansatt ber om at alder ikke lenger skal kunne beregnes.
- Sendte varsler: beholdes bare så lenge deduplisering og feilsøking krever det, foreslått 90–180 dager.
- Auditlogg: beholdes for teknisk sporbarhet, foreslått 180–365 dager, uten navn, fødselsår, alder, prompts eller fritekst.
- CSV-importtekst og AI-/bestillingsutkast: skal ikke lagres permanent.

## Operasjonelle krav før ekte data

1. Beslutt endelige frister og lovlig grunnlag.
2. Test innsyn, retting, deaktivering og sletting.
3. Test restore/backup og bekreft at slettede data ikke reintroduseres ukontrollert.
4. Kjør RLS-test med minst to organisasjoner.

## Implementering

Retention er implementert som SQL-funksjoner i `supabase/migrations/004_retention_and_indexes.sql`:
`run_retention(soft_deleted_days, sent_reminders_days, audit_logs_days)` (standard 90/180/365) kaller `purge_soft_deleted`, `prune_sent_reminders` og `prune_audit_logs`. Funksjonene er `security definer` og bare kjørbare av service-role/admin. Planlegg `select public.run_retention();` jevnlig (pg_cron eller ekstern cron) når behandlingsansvarlig har godkjent vinduene.
