# Ivaretatt v0.9

Ivaretatt er en privat lederapp for bursdager, arbeidsjubileer, egendefinerte merkedager og praktisk oppfølging.

v0.9 legger til valgfritt fødselsår, beregnet alder i bursdagsvarsler styrt av personverninnstillinger, konfigurerbare milepælsbursdager og manuell “viktig bursdag”-markering. Alder lagres ikke; den beregnes ved behov, og rått fødselsår sendes ikke til e-post, AI eller auditlogg.

Dette er fortsatt ikke en offentlig produksjonslansering. Ingen live Supabase-instans eller Resend-konto er verifisert i repoet uten eierens nøkler.

## Lokal kjøring

Krav: Node.js 20 eller nyere.

```bash
npm ci
npm run dev
```

Nyttige kontroller:

```bash
npm run lint
npm test
npm run build
npm run scan:secrets
```

## Moduser

- `VITE_APP_MODE=demo`: fiktive ansatte, namespacet `localStorage`, ingen innlogging eller Supabase nødvendig.
- `VITE_APP_MODE=production`: ingen demodata; Supabase-innlogging kreves før appen lastes.

I production sender klienten Supabase access token som Bearer-token til `/api/storage/*`. Serveren verifiserer tokenet, finner brukerens ene aktive organisasjonsmedlemskap og bruker service role kun server-side etter autorisering.

## Supabase live-test

Følg [docs/SUPABASE_LIVE_TEST.md](docs/SUPABASE_LIVE_TEST.md).

Kortversjon:

1. Opprett privat Supabase-prosjekt.
2. Kjør `supabase/migrations/001_initial_schema.sql`.
3. Kjør `supabase/migrations/002_auth_profile_bootstrap.sql`.
4. Kjør `supabase/migrations/003_birth_year_and_birthday_privacy.sql`.
5. Kjør `supabase/migrations/004_retention_and_indexes.sql`.
6. Opprett `ivaretatt.test@example.com` i Supabase Auth.
7. Kjør `supabase/seed.sql`.
8. Sett lokale miljøvariabler.
9. Start appen i production mode og logg inn.
10. Kjør RLS-krysstest med `supabase/rls_cross_org_test.sql`.

SQL Editor-stegene er samlet i `supabase/RUN_IN_SUPABASE_SQL_EDITOR.md`, og strukturverifikasjon ligger i `supabase/manual_setup/verify_structure.sql`.

## E-post og påminnelser

Resend brukes bare når `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` og `FROM_EMAIL` finnes. Ellers simuleres sendingen tydelig.

Produksjonsjobben `POST /api/reminders/run` krever `CRON_SECRET`. Jobben leser organisasjoner, hendelser, mottakere, varslingsplaner og tidligere sendinger fra Supabase. Sendte/simulerte varsler dedupliseres i `sent_reminders`.

## AI og leverandørforespørsler

AI er en støttefunksjon, ikke en agent. `AI_PROVIDER=mock|gemini|openai|anthropic` velger provider server-side. Uten gyldig nøkkel brukes standardmaler/fallback. AI-bruk telles per organisasjon med `AI_DAILY_ORG_LIMIT` og `AI_MONTHLY_ORG_LIMIT`.

Kake/blomster-flyten lager og kan sende en **forespørsel** etter eksplisitt lederbekreftelse. Appen bestiller ikke automatisk, betaler ikke og antar ikke at leverandør har bekreftet ordre.

Se [docs/AI_PROVIDER.md](docs/AI_PROVIDER.md) og [docs/COST_CONTROL.md](docs/COST_CONTROL.md).

## Sikkerhetsgrenser

- Service-role key, Resend key, AI-provider-nøkler og `CRON_SECRET` skal kun finnes server-side.
- Frontendbundle skannes med `npm run scan:secrets`.
- Production-ruter krever Bearer-token der brukerdata returneres eller skrives.
- Organisasjons-ID hentes fra `organization_members`, ikke fra klienten.
- Ukjente/sensitive felt, fritekstnotater, diagnoser og custom milestone-beskrivelser avvises eller lagres ikke.
- AI- og e-postpayload inneholder ikke full ansattliste eller kosthensyn koblet til navn.
- Fødselsår er valgfritt. Beregnet alder kan bare vises når både organisasjon og ansattinnstilling tillater det.
- Enkel in-memory rate limiting beskytter AI, reminders og storage-write i privat test.

## Viktige dokumenter

- [docs/SUPABASE_LIVE_TEST.md](docs/SUPABASE_LIVE_TEST.md)
- [docs/VISUAL_TEST_CHECKLIST.md](docs/VISUAL_TEST_CHECKLIST.md)
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md)
- [docs/PRIVACY_NOTES.md](docs/PRIVACY_NOTES.md)
- [docs/DATA_INVENTORY.md](docs/DATA_INVENTORY.md)
- [docs/RETENTION_POLICY.md](docs/RETENTION_POLICY.md)
- [docs/AI_PROVIDER.md](docs/AI_PROVIDER.md)
- [docs/COST_CONTROL.md](docs/COST_CONTROL.md)
- [docs/EMPLOYEE_INFORMATION_TEXT.md](docs/EMPLOYEE_INFORMATION_TEXT.md)
- [docs/GDPR_BIRTHDAY_AGE_ASSESSMENT.md](docs/GDPR_BIRTHDAY_AGE_ASSESSMENT.md)
- [docs/MANUAL_TEST_PLAN.md](docs/MANUAL_TEST_PLAN.md)
- [docs/SUPABASE_AFTER_SETUP_TEST.md](docs/SUPABASE_AFTER_SETUP_TEST.md)
- [supabase/RUN_IN_SUPABASE_SQL_EDITOR.md](supabase/RUN_IN_SUPABASE_SQL_EDITOR.md)

Ikke registrer ekte ansatte før live Supabase, Auth, RLS, backup/restore, retention, logging/monitoring og juridiske rutiner er verifisert.
