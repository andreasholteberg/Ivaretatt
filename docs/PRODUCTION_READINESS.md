# Produksjonsstatus v0.9

Status: privat deployklar testversjon kan klargjøres, men appen er ikke offentlig produksjonsklar.

## Klart for privat live-test

- Demo og production er eksplisitt adskilt.
- Production krever Supabase Auth.
- Storage-API krever Bearer-token og verifiserer token server-side.
- Organisasjon hentes fra `organization_members`, ikke fra klientens fritekst.
- Supabase service role brukes kun server-side.
- CRUD for ansatte og merkedager valideres med allowlists.
- State API avviser sensitive felt som diagnoser, helsefelt, notater og beskrivelser.
- Databasebasert reminder-repository finnes.
- `POST /api/reminders/run` krever `CRON_SECRET` i production.
- Deduplisering mot `sent_reminders` finnes.
- Auditlogg er teknisk/count-only.
- Enkel in-memory rate limiting er lagt på AI, reminders og storage-write-endepunkter.
- AI-provider-lag finnes for `mock`, Gemini, OpenAI og Anthropic, med server-side nøkler og fallback til standardmal.
- AI-bruk telles per organisasjon med enkel daglig/månedlig grense.
- Leverandørforespørsel krever eksplisitt lederbekreftelse og er ikke automatisk bestilling/betaling.
- Frontendbundle kan skannes med `npm run scan:secrets`.
- Live Supabase-test er dokumentert i `docs/SUPABASE_LIVE_TEST.md`.
- SQL Editor-oppsett og verifikasjon er dokumentert i `supabase/RUN_IN_SUPABASE_SQL_EDITOR.md` og `supabase/manual_setup/verify_structure.sql`.
- Visuell manuell test er dokumentert i `docs/VISUAL_TEST_CHECKLIST.md`.

## Må verifiseres før pilot med ekte data

1. Faktisk Supabase-instans må opprettes, migreres og seedes.
2. Auth må testes live med passord og eventuelt magic link.
3. RLS må testes live med minst to organisasjoner og tre brukere.
4. `/api/storage/state` må testes live med gyldig, ugyldig og manglende token.
5. Reminder-repository må testes live mot Supabase.
6. Resend-domene, avsender og levering må testes hvis ekte e-post skal brukes.
7. Cron/scheduled job må observeres i valgt hostingmiljø.
8. Rate limiting må erstattes eller suppleres med robust plattform-/cache-/databasebasert løsning før bredere bruk.
9. Sikkerhetshoder, strukturert logging, alarmer og feilsporing må etableres.
10. Databehandleravtaler og juridisk vurdering må fullføres.

## Backup, restore og retention

Dette må være avklart før ekte ansatte registreres:

- Supabase backup-status for valgt plan må dokumenteres.
- Restore-test må gjennomføres før pilot.
- Slettefrist for soft-deleted ansatte må defineres, for eksempel 30 eller 90 dager.
- Auditlogg-retention må defineres, for eksempel 12 måneder for tekniske logger.
- `sent_reminders`-retention må defineres, for eksempel 24 måneder eller kortere etter behov.
- Eksport av organisasjonsdata skal brukes til innsyn/egenkontroll, ikke som eneste backup.
- Testdata slettes ved å kjøre målrettede SQL-slettinger for testorganisasjoner eller ved å destruere privat testprosjekt.
- Nøkkelrotasjon for Supabase, Resend, AI-provider-nøkler og `CRON_SECRET` må ha enkel rutine.

## Før ekte ansatte

Ikke registrer ekte ansatte før følgende er grønt:

- live Auth-test;
- live RLS-negativtest;
- live backup/restore-test;
- logging/monitoring/alerting;
- retention- og sletterutine;
- databehandleravtaler;
- intern informasjonstekst til ansatte;
- sikker deploy med HTTPS og begrenset tilgang.

## Fortsatt mock eller simulert

- Demo-repository og demoansatte.
- Resend-sending når Resend ikke er konfigurert.
- AI-fallback når valgt provider ikke er konfigurert eller AI-grense er nådd.
- Leverandørforslag for baker/blomster er simulert.
- Ingen ekte bestilling, betaling, HR-integrasjon, kalender, Slack eller Teams.

Konklusjon: v0.9 kan brukes til privat, realistisk egen testing når live Supabase er koblet. Den skal ikke kalles produksjonsklar for ekte ansatte før punktene over er verifisert, inkludert behandlingsgrunnlag og informasjonstekst for valgfritt fødselsår/alder.
