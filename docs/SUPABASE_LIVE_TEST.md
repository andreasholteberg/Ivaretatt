# Supabase live-test for Ivaretatt v0.9

Bruk bare fiktive data i denne testen. Ikke lim inn ekte nøkler i repoet eller dokumentasjonen.

## 1. Opprett privat Supabase-prosjekt

1. Opprett nytt privat prosjekt i Supabase.
2. Noter Project URL.
3. Finn anon/publishable key.
4. Finn service-role key.
5. Hold service-role key kun på server.

## 2. Sett lokale miljøvariabler

Lag lokal `.env` fra `.env.example`:

```env
VITE_APP_MODE="production"
VITE_SUPABASE_URL="https://<project-ref>.supabase.co"
VITE_SUPABASE_ANON_KEY="<anon-key>"
VITE_STORAGE_API_URL="http://localhost:3000"

SUPABASE_URL="https://<project-ref>.supabase.co"
SUPABASE_ANON_KEY="<anon-key>"
SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
APP_BASE_URL="http://localhost:3000"
CRON_SECRET="<lokal-test-secret>"
NODE_ENV="development"
```

Valgfritt:

```env
EMAIL_PROVIDER="resend"
RESEND_API_KEY="<resend-api-key>"
FROM_EMAIL="Ivaretatt <varsler@ditt-domene.no>"
GEMINI_API_KEY="<server-side-key>"
```

## 3. Kjør migreringer og seed

I Supabase SQL Editor:

1. Kjør `supabase/migrations/001_initial_schema.sql`.
2. Kjør `supabase/migrations/002_auth_profile_bootstrap.sql`.
3. Kjør `supabase/migrations/003_birth_year_and_birthday_privacy.sql`.
4. Opprett Auth-bruker `ivaretatt.test@example.com` med privat testpassord.
5. Kjør `supabase/seed.sql`.
6. Kjør `supabase/manual_setup/verify_structure.sql`.

Hvis seed feiler, sjekk først at Auth-brukeren finnes. `seed.sql` forventer at brukeren allerede er opprettet.

For mer detaljert SQL Editor-oppskrift, bruk `supabase/RUN_IN_SUPABASE_SQL_EDITOR.md`.

## 4. Start appen

```bash
npm ci
npm run lint
npm test
npm run build
npm run scan:secrets
npm run dev
```

Åpne `http://localhost:3000`.

## 5. Auth-test

- Production mode skal vise login, ikke demodata.
- Logg inn med `ivaretatt.test@example.com` og passordet du satte i Supabase.
- Test feil passord: norsk feil skal vises.
- Test magic link hvis Supabase email templates/redirects er konfigurert.
- Logg ut og bekreft at appdata skjules.
- Refresh etter login og bekreft at sesjonen beholdes.

Forventede meldinger:

- `Du må være innlogget for å bruke produksjonsmodus.`
- `Brukeren er ikke koblet til en organisasjon.`
- `Supabase er ikke konfigurert.`
- `Sesjonen er utløpt. Logg inn på nytt.`

## 6. Storage API live-test

Med gyldig login:

1. Åpne appen og bekreft at seed-organisasjon lastes.
2. Opprett ny ansatt.
3. Refresh og bekreft at ansatt fortsatt finnes.
4. Rediger ansatt.
5. Deaktiver/slett ansatt og bekreft soft delete i Supabase.
6. Opprett ny egendefinert merkedag.
7. Refresh og bekreft at merkedag fortsatt finnes.
8. Slett/deaktiver merkedag og bekreft i Supabase.

API-negative tester:

```bash
curl -i http://localhost:3000/api/storage/state
```

Forvent 401 i production.

Med ugyldig token:

```bash
curl -i http://localhost:3000/api/storage/state \
  -H "Authorization: Bearer ugyldig-token"
```

Forvent 401 og kontrollert norsk feil.

Med klientvalgt feil org-header:

```bash
curl -i http://localhost:3000/api/storage/state \
  -H "Authorization: Bearer <GYLDIG_ACCESS_TOKEN>" \
  -H "x-organization-id: 00000000-0000-4000-8000-000000000000"
```

Forvent 403 eller at serveren ignorerer klientens org-valg. Data skal aldri returneres for annen organisasjon.

## 7. RLS-krysstest med to organisasjoner

Opprett Auth-brukere:

- `ivaretatt.user-a@example.com`
- `ivaretatt.user-b@example.com`
- `ivaretatt.no-org@example.com`

Kjør:

```sql
-- Supabase SQL Editor
-- etter at brukerne finnes
\i supabase/rls_cross_org_test.sql
```

Hvis du bruker SQL Editor uten `\i`, lim inn innholdet fra `supabase/rls_cross_org_test.sql`.

Detaljert RLS-oppskrift ligger i `supabase/manual_setup/RLS_TEST_INSTRUCTIONS.md`.

Test i SQL Editor ved å simulere JWT claims er vanskelig i Supabase UI. Den sikreste praktiske testen er via app/API med ekte access tokens:

1. Logg inn som User A og hent access token fra browser devtools eller Supabase client session.
2. Kall `GET /api/storage/state` med User A-token.
3. Bekreft at Organization A-data returneres.
4. Kall samme endpoint med `x-organization-id` satt til Organization B.
5. Forvent 403.
6. Forsøk å opprette ansatt i Organization B ved å sende `organizationId` i body. Server skal ignorere/avvise klientens org.
7. Forsøk å oppdatere Organization B-merkedag med User A-token. Forvent 404/feil/ingen endring.
8. Logg inn som User B og bekreft at Organization A-data ikke returneres.
9. Logg inn som no-org-bruker. Forvent `Brukeren er ikke koblet til en organisasjon.`
10. Uten token: production data skal ikke returneres.

Direkte Supabase-klienttest:

- Bruk anon key + User A session.
- `select * from employees` skal kun gi Organization A-rader.
- `insert into employees (... organization_id = org_b ...)` skal avvises av RLS.
- `select * from audit_logs` skal kun gi Organization A-audit.

## 8. Reminder live-test

Uten secret:

```bash
curl -i -X POST http://localhost:3000/api/reminders/run
```

Forvent avvist respons.

Med feil secret:

```bash
curl -i -X POST http://localhost:3000/api/reminders/run \
  -H "Authorization: Bearer feil"
```

Forvent 401.

Med riktig secret:

```bash
curl -i -X POST http://localhost:3000/api/reminders/run \
  -H "Authorization: Bearer <CRON_SECRET>" \
  -H "Content-Type: application/json" \
  -d '{"today":"2026-06-25"}'
```

Kontroller:

- hendelser hentes fra Supabase;
- mottaker hentes fra `organization_members.notification_email` eller `users.email`;
- e-post sendes eller simuleres;
- `sent_reminders` får rader;
- `audit_logs` får count-only audit;
- kjøring nummer to gir `alreadySent`;
- håndterte/skipped/deaktiverte hendelser sender ikke varsel;
- custom milestone uten ansatt fungerer;
- kosthensyn i e-post er aggregert og ikke knyttet til navn;
- custom milestone-beskrivelse sendes ikke.

## 9. E-post og Resend

Uten Resend skal sending simuleres. Det er forventet.

Med Resend:

1. Verifiser domene og `FROM_EMAIL`.
2. Send kun til intern/eiers testadresse.
3. Kontroller tekst/html:
   - ingen full ansattliste;
   - ingen kosthensyn koblet til navn;
   - ingen custom milestone-beskrivelse;
   - riktig `APP_BASE_URL`.

## 10. Production mode uten demodata

Sjekk at:

- `VITE_APP_MODE=production` ikke viser demoansatte;
- manglende Supabase gir `Supabase er ikke konfigurert.`;
- manglende login viser login;
- demo reset er deaktivert;
- teknisk status ikke forstyrrer vanlig testbruker.

## 11. Secret-scan

Etter build:

```bash
npm run scan:secrets
```

Forvent:

```text
FRONTEND_BUNDLE_SECRET_SCAN=clean
```

Sjekk også manuelt at frontendbundle ikke inneholder:

- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `GEMINI_API_KEY`
- `CRON_SECRET`

## 12. Hva skal dokumenteres etter live-test

Fyll ut:

- Supabase project-ref brukt: ikke nøkkel, bare ref/navn.
- Migrering 001: pass/feil.
- Migrering 002: pass/feil.
- Seed: pass/feil.
- Auth passord: pass/feil.
- Magic link: pass/feil eller ikke konfigurert.
- RLS A/B: pass/feil.
- Storage API: pass/feil.
- Reminder cron: pass/feil.
- Resend: simulert eller sendt.
- Secret scan: pass/feil.

Først når dette er dokumentert kan versjonen regnes som privat live-verifisert.
