# Ivaretatt — drift-runbook (M7)

Praktisk «slik drifter du Ivaretatt»-dokument for pilot og produksjon. Forutsetter Supabase (Postgres + Auth) og at appen kjøres med `VITE_APP_MODE=production`. Hold dette oppdatert når oppsettet endrer seg.

> Status: appen er en pre-produksjons-/pilotgrunnmur. Endelige oppbevaringsvinduer og databehandleravtaler må godkjennes av behandlingsansvarlig før reelle ansattdata behandles bredt.

## 1. Miljøvariabler (må være satt i produksjon)

Ligger i `.env` lokalt (aldri i git — `.env*` er gitignorert). I drift settes de som hemmeligheter i hostingmiljøet.

- `VITE_APP_MODE=production`
- `VITE_ORGANIZATION_ID` — organisasjonens UUID
- `VITE_SUPABASE_URL` + `SUPABASE_URL` — Project URL
- `VITE_SUPABASE_ANON_KEY` + `SUPABASE_ANON_KEY` — anon public key
- `SUPABASE_SERVICE_ROLE_KEY` — **hemmelig**, kun server-side
- `APP_BASE_URL`, `VITE_STORAGE_API_URL` — appens base-URL
- `CRON_SECRET` — beskytter `/api/reminders/run`
- Valgfritt: `GEMINI_API_KEY` (AI), `EMAIL_PROVIDER`/`RESEND_API_KEY`/`FROM_EMAIL` (e-post)

Regel: ingen `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `RESEND_API_KEY` eller `CRON_SECRET` skal eksponeres i en `VITE_`-variabel (de havner i frontend-bundlen). `npm run scan:secrets` håndhever dette.

## 2. Release-/deploy-sjekkliste

Kjør før hver utrulling:

1. `npm run lint` (tsc, 0 feil) og `npm test` (alle grønne).
2. `npm run build` (grønt).
3. `npm run scan:secrets` → `FRONTEND_BUNDLE_SECRET_SCAN=clean`. Feiler den, ikke rull ut.
4. Bekreft at migrasjonene 001–006 er kjørt i mål-databasen (`verify_structure.sql` → alle `ok = true`).
5. Kjør `verify_rls.sql` mot mål-databasen → «RLS-ISOLASJON BESTATT».
6. Bekreft `/api/health` svarer `status: ok` med `supabaseConfigured` og `databaseConnected` = true.

## 3. Backup og gjenoppretting

- **Backup:** Supabase tar automatiske daglige backuper (og PITR på betalte planer). Bekreft at dette er aktivt for prosjektet.
- **Manuell backup før risikofylte endringer:** ta en `pg_dump` (Supabase → Database → Backups, eller `supabase db dump`) før migrasjoner/retention kjøres første gang.
- **Restore-test (gjør én gang før pilot):** gjenopprett siste backup til et test-prosjekt og kjør `verify_structure.sql`. En backup du aldri har gjenopprettet er ikke en bekreftet backup.
- **Eksport for én organisasjon:** leder kan hente JSON fra Innstillinger → Dataeksport (operasjonell kopi, uten midlertidige utkast).

## 4. Oppbevaring (retention)

Funksjonene finnes i `004_retention_and_indexes.sql` og kjøres med service-role:

- `run_retention(soft_deleted_days, sent_reminders_days, audit_logs_days)` — kaller de tre under.
- Foreslåtte standardvinduer: **90** dager (slettede rader), **180** (sendte påminnelser), **365** (tekniske logger). **Må godkjennes av behandlingsansvarlig før de planlegges mot ekte data.**
- **Planlegging:** sett opp en service-role-jobb (f.eks. Supabase pg_cron) som kaller `select public.run_retention(90, 180, 365);` f.eks. nattlig. Funksjonene er `security definer` og kan kun kjøres av service-role.
- Loggfør første kjøring og antall slettede rader (funksjonen returnerer en oppsummering).

## 5. Overvåkning og helse

- **Helsesjekk:** `/api/health` (vises også i appen under Teknisk visning → Innstillinger). Overvåk at den svarer `ok` og at `databaseConnected` er true.
- **Varslingsmotor:** `/api/reminders/run` er beskyttet av `CRON_SECRET`. Planlegg den (cron) og overvåk at den fullfører. Sjekk `sent_reminders` for status `failed`.
- **Rate limiting:** AI- og storage-endepunktene er rate-limited per økt. Merk: limiteringen er foreløpig in-memory per serverinstans (se §8) — overvåk 429-rater hvis dere skalerer til flere instanser.
- **Logger:** server logger tekniske feil uten personopplysninger. Aktivitetsloggen i appen er tellende/teknisk, ikke en overvåking av enkeltpersoner.

## 6. Nøkkelrotasjon

Roter ved mistanke om lekkasje, og ellers periodisk:

- **Supabase anon/service_role:** Supabase → Project Settings → API → roter. Oppdater `.env`/hemmeligheter og restart appen.
- **Gemini / Resend:** roter i respektive konsoll, oppdater `.env`, restart.
- **CRON_SECRET:** sett ny verdi, oppdater både `.env` og cron-jobbens header, restart.
- Etter rotasjon: kjør release-sjekklisten (§2) på nytt, særlig `scan:secrets` og `/api/health`.

## 7. Hendelseshåndtering (kort)

- **Lekket nøkkel:** roter umiddelbart (§6), og vurder å invalidere aktive sesjoner i Supabase Auth.
- **Mistenkt datatilgang på tvers av organisasjoner:** kjør `verify_rls.sql` på nytt; den skal feile hardt ved brudd. Steng ev. ned til årsak er funnet.
- **Database nede:** appen viser leder en rolig feilmelding; data lagres ikke før tilkobling er tilbake. Sjekk Supabase-status og `/api/health`.

## 8. Kjente begrensninger (per nå)

- **Concurrency (M4 ikke implementert):** full-state-lagring kan overskrive/soft-slette data hvis to økter redigerer samtidig med utdatert tilstand. Inntil M4 er på plass: hold bruken til **én aktiv leder-økt per organisasjon** (appen støtter uansett bare ett aktivt medlemskap per bruker).
- **Rate limiting er in-memory (M5 ikke implementert):** greit for én instans / privat pilot; flytt til delt lager (Postgres/Redis) før flere instanser i bred produksjon.
- **E-post/AI:** krever henholdsvis Resend- og Gemini-nøkler; uten dem brukes maler/fallback (M6 — live-verifiseres før pilot med ekte varsling).

## 9. Avtaler og ansvar

- Databehandleravtale (DPA) bør være på plass med underleverandører som behandler data: Supabase (database/auth), Google (Gemini, hvis AI brukes), Resend (e-post, hvis brukt).
- Behandlingsansvarlig fastsetter endelige oppbevaringsvinder (§4) og informerer ansatte (se informasjonsteksten i Innstillinger og Personvern-siden i appen).
