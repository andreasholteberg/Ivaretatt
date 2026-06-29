# Etter Supabase-oppsett: lokal app-test

Bruk denne etter at `001_initial_schema.sql`, `002_auth_profile_bootstrap.sql`, `003_birth_year_and_birthday_privacy.sql`, Auth-testbruker og `seed.sql` er på plass i Supabase-prosjektet `Ivaretatt`.

## 1. Fyll lokal `.env`

Lag `.env` fra `.env.example`:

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

Ikke commit `.env`. Ikke gi service-role key `VITE_`-prefiks.

## 2. Start appen i production mode

```bash
npm ci
npm run dev
```

Åpne:

```text
http://localhost:3000
```

Forvent login-skjerm. Demodata skal ikke vises.

## 3. Logg inn

Logg inn med:

```text
ivaretatt.test@example.com
```

og testpassordet du satte i Supabase Auth.

Forvent:

- seed-organisasjonen vises;
- fiktive seed-ansatte vises;
- ingen Innova/demo-localStorage-data vises.

## 4. Test at data lagres i Supabase

1. Opprett en ny fiktiv ansatt.
2. Refresh appen.
3. Bekreft at ansatt fortsatt vises.
4. Åpne Supabase Table Editor → `employees`.
5. Bekreft at ansatt ligger med riktig `organization_id`.
6. Slett/deaktiver ansatt i appen.
7. Bekreft soft delete / inaktiv status i Supabase.

## 5. Test egendefinert merkedag

1. Opprett en fiktiv merkedag.
2. Refresh appen.
3. Bekreft at merkedagen fortsatt vises.
4. Åpne Supabase Table Editor → `custom_milestones`.
5. Bekreft at `description` er tom/null.
6. Bekreft at `reminder_schedules` har offsets `[14, 7, 1, 0]`.

## 6. Kjør manuell varslingssjekk

Uten secret:

```bash
curl -i -X POST http://localhost:3000/api/reminders/run
```

Forvent avvist respons.

Med riktig secret:

```bash
curl -i -X POST http://localhost:3000/api/reminders/run \
  -H "Authorization: Bearer <CRON_SECRET>" \
  -H "Content-Type: application/json" \
  -d '{"today":"2026-06-25"}'
```

Forvent:

- respons med `sent`, `simulated`, `alreadySent`, `failed`;
- hvis Resend ikke er konfigurert, skal sending være simulert;
- `sent_reminders` får rader når hendelser matcher dato/offset;
- `audit_logs` får minimal count-only audit.

## 7. Test deduplisering

Kjør samme cron-kommando en gang til med samme `today`.

Forvent:

- ingen duplikatlevering;
- `alreadySent` øker;
- `sent_reminders` får ikke dupliserte rader for samme organisasjon/event/dato/offset/mottaker.

## 8. Test RLS

Følg:

```text
supabase/manual_setup/RLS_TEST_INSTRUCTIONS.md
```

Minimum:

- User A ser bare Organization A.
- User B ser bare Organization B.
- bruker uten medlemskap avvises.
- uautentisert request får ikke production-data.

## 9. Kjør secret scan

Etter build:

```bash
npm run build
npm run scan:secrets
```

Forvent:

```text
FRONTEND_BUNDLE_SECRET_SCAN=clean
```

Hvis scan feiler: stopp deploy/test, finn lekkasjen og roter nøkkelen hvis en ekte nøkkel ble eksponert.
