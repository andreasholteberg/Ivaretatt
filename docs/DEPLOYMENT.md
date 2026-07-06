# Privat deploy-plan for Ivaretatt v0.9

Dette er en plan for privat testdeploy, ikke offentlig lansering. Målet er at eier kan teste med egen Supabase-instans, innlogging, database og beskyttet varslingsjobb.

## Anbefalt arkitektur for privat test

- Frontend: bygges med Vite og serveres fra samme Node/Express-app som API-et.
- Backend: `server.ts` bundlet til `dist/server.cjs`.
- Database/Auth: privat Supabase-prosjekt.
- E-post: Resend kan aktiveres, ellers kjører appen tydelig simulering.
- Cron: én planlagt HTTP-jobb mot `POST /api/reminders/run` med `CRON_SECRET`.

Samme origin anbefales i privat test: `https://din-private-app.example` for både frontend og API. Da kan `VITE_STORAGE_API_URL` peke til samme origin, og CORS kan holdes lukket.

## Miljøvariabler

Frontend-bygg:

```env
VITE_APP_MODE="production"
VITE_SUPABASE_URL="https://<project-ref>.supabase.co"
VITE_SUPABASE_ANON_KEY="<anon-key>"
VITE_STORAGE_API_URL="https://din-private-app.example"
```

Server:

```env
SUPABASE_URL="https://<project-ref>.supabase.co"
SUPABASE_ANON_KEY="<anon-key>"
SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
APP_BASE_URL="https://din-private-app.example"
CRON_SECRET="<lang-tilfeldig-hemmelighet>"
NODE_ENV="production"
```

Valgfritt for ekte e-post:

```env
EMAIL_PROVIDER="resend"
RESEND_API_KEY="<resend-api-key>"
FROM_EMAIL="Ivaretatt <varsler@ditt-domene.no>"
```

Valgfritt for AI-forslag:

```env
AI_PROVIDER="mock"
AI_MODEL=""
GEMINI_API_KEY="<server-side-key>"
OPENAI_API_KEY="<server-side-key>"
ANTHROPIC_API_KEY="<server-side-key>"
AI_MONTHLY_ORG_LIMIT="100"
AI_DAILY_ORG_LIMIT="20"
```

Ikke sett `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` eller `CRON_SECRET` med `VITE_`-prefiks.

## Supabase-konfigurasjon

1. Opprett privat Supabase-prosjekt.
2. Kjør `supabase/migrations/001_initial_schema.sql`.
3. Kjør `supabase/migrations/002_auth_profile_bootstrap.sql`.
4. Kjør `supabase/migrations/003_birth_year_and_birthday_privacy.sql`.
5. Opprett Auth-brukeren `ivaretatt.test@example.com`.
6. Kjør `supabase/seed.sql`.
7. Kjør `supabase/manual_setup/verify_structure.sql` og bekreft `ok = true`.
8. For RLS-krysstest: opprett også `ivaretatt.user-a@example.com`, `ivaretatt.user-b@example.com` og `ivaretatt.no-org@example.com`, og kjør `supabase/rls_cross_org_test.sql`.

Se `supabase/RUN_IN_SUPABASE_SQL_EDITOR.md` for nøyaktig SQL Editor-rekkefølge.

Under Authentication → URL Configuration:

- Site URL: privat deploy-URL.
- Redirect URLs: `http://localhost:3000/**`, `http://127.0.0.1:3000/**` og privat deploy-URL.
- Deaktiver offentlig registrering hvis bare inviterte testbrukere skal inn.

## Build og start

```bash
npm ci
npm run lint
npm test
npm run build
npm run scan:secrets
npm start
```

Sjekk etter start:

- `GET /api/health` skal returnere `status: "ok"`.
- `supabaseConfigured` skal være `true`.
- `databaseConnected` skal være `true` når Supabase-nøklene er riktige.
- Ingen hemmeligheter skal returneres i health-responsen.

## Cron / scheduled job

Kjør én gang daglig med serverhemmeligheten:

```bash
curl -X POST https://din-private-app.example/api/reminders/run \
  -H "Authorization: Bearer <CRON_SECRET>" \
  -H "Content-Type: application/json"
```

For kontrollert testdato:

```bash
curl -X POST https://din-private-app.example/api/reminders/run \
  -H "Authorization: Bearer <CRON_SECRET>" \
  -H "Content-Type: application/json" \
  -d '{"today":"2026-06-25"}'
```

Feil eller manglende secret skal gi avvist respons. Riktig secret skal kjøre sjekken, skrive `sent_reminders` og count-only audit.

## CORS og HTTPS

- Bruk HTTPS også i privat test.
- Ikke åpne API-et for vilkårlige origins.
- Hvis frontend og backend deles på samme origin, trengs normalt ikke egen CORS-konfig.
- Hvis de skilles, tillat kun den private frontend-URL-en.

## Resend

1. Verifiser avsenderdomene i Resend.
2. Sett `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` og `FROM_EMAIL`.
3. Test først mot intern/eiers e-post.
4. Kontroller at e-post kun inneholder aggregerte kosthensyn og ikke navn koblet til kost.

Uten Resend simuleres sending. Det er forventet og trygt i privat test.

## Test etter deploy

Følg `docs/SUPABASE_LIVE_TEST.md` og `docs/VISUAL_TEST_CHECKLIST.md`. Minimum:

1. Logg inn som seed-bruker.
2. Bekreft at demodata ikke vises i production.
3. Opprett ansatt og merkedag.
4. Refresh og kontroller at data ligger i Supabase.
5. Kjør cron med feil og riktig secret.
6. Kjør samme cron to ganger og bekreft deduplisering.
7. Kjør RLS-krysstester med Organization A/B.
8. Kjør `npm run scan:secrets` etter build.

## Slå av production hvis noe går galt

Privat test kan stoppes ved å:

- fjerne eller rotere `SUPABASE_SERVICE_ROLE_KEY`;
- sette `VITE_APP_MODE=demo` og bygge/deploye på nytt;
- stoppe scheduled job/cron;
- rotere `CRON_SECRET`;
- deaktivere Resend-nøkkel.

## Rollback

1. Behold forrige fungerende deploy-artifact.
2. Rull tilbake applikasjonen først.
3. Ikke rull tilbake database uten eksplisitt backup/restore-plan.
4. Hvis migrering har kjørt feil, stopp appen og bruk Supabase backup/restore eller manuell korrigering etter logget vurdering.

Ikke bruk ekte ansatte før live Supabase, Auth, RLS, backup/restore, retention og overvåkning er testet.
