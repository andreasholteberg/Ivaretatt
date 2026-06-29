# Kjør Ivaretatt-strukturen i Supabase SQL Editor

Dette dokumentet er den trygge, manuelle oppskriften for prosjektet `Ivaretatt`.

Ikke lim inn hemmelige nøkler i SQL Editor. Ikke bruk ekte ansatte. Ikke kjør reset/sletting uten at du bevisst tester med fiktive data.

## Anbefalt rekkefølge

1. Kjør `supabase/migrations/001_initial_schema.sql`.
2. Kjør `supabase/migrations/002_auth_profile_bootstrap.sql`.
3. Kjør `supabase/migrations/003_birth_year_and_birthday_privacy.sql`.
4. Kjør `supabase/migrations/004_retention_and_indexes.sql`.
5. Opprett Auth-brukeren `ivaretatt.test@example.com` i Supabase Dashboard.
6. Kjør `supabase/seed.sql`.
7. Kjør `supabase/manual_setup/verify_structure.sql`.
8. Hvis du vil teste RLS på tvers av organisasjoner:
   - opprett `ivaretatt.user-a@example.com`;
   - opprett `ivaretatt.user-b@example.com`;
   - opprett `ivaretatt.no-org@example.com`;
   - kjør `supabase/rls_cross_org_test.sql`;
   - følg `supabase/manual_setup/RLS_TEST_INSTRUCTIONS.md`.

## Steg 1: schema

Kopier hele innholdet i:

```text
supabase/migrations/001_initial_schema.sql
```

Lim inn i Supabase SQL Editor og kjør.

Forventet:

- extension `pgcrypto` finnes eller opprettes;
- app-tabeller opprettes i `public`;
- `updated_at` trigger-funksjon og triggere opprettes;
- RLS aktiveres på organisasjonsdata;
- medlemsbaserte RLS-policyer opprettes.

Vanlige feil:

- `relation already exists`: schema er sannsynligvis allerede kjørt. Ikke kjør videre ukritisk; gå til `verify_structure.sql`.
- `permission denied for schema auth`: prosjektet/rollen mangler tilgang til `auth.users`; bruk Supabase SQL Editor som prosjektadministrator.
- `function gen_random_uuid does not exist`: `pgcrypto` ble ikke opprettet; kjør første linje i migreringen alene og prøv igjen.

## Steg 2: auth bootstrap

Kopier hele innholdet i:

```text
supabase/migrations/002_auth_profile_bootstrap.sql
```

Lim inn i SQL Editor og kjør.

Forventet:

- funksjonen `public.handle_new_auth_user()` opprettes;
- triggeren `on_auth_user_created` kobles til `auth.users`;
- nye/oppdaterte Auth-brukere speiles minimalt til `public.users`.

Vanlige feil:

- `permission denied for table users` eller `auth.users`: bruk SQL Editor i Supabase Dashboard.
- eksisterende trigger: scriptet dropper triggeren før den opprettes på nytt; dette er forventet.

## Steg 3: bursdagsalder og personvern

Kopier hele innholdet i:

```text
supabase/migrations/003_birth_year_and_birthday_privacy.sql
```

Lim inn i SQL Editor og kjør.

Forventet:

- organisasjoner får standard `show_age_in_birthday_reminders = 'never'`;
- organisasjoner får justerbare `milestone_birthday_ages`;
- ansatte får `age_display_enabled` og `birthday_priority`;
- bursdagsrader får valgfritt `birth_year`;
- constraintene avviser ukjent visningsmodus, ukjent prioritet og åpenbart ugyldig fødselsår.

## Steg 4: opprett testbruker i Dashboard

I Supabase Dashboard:

1. Gå til Authentication → Users.
2. Opprett `ivaretatt.test@example.com`.
3. Sett et privat testpassord.
4. Bekreft brukeren hvis Supabase krever det for e-post/passord-login.

Ikke bruk en ekte ansattadresse til testen.

## Steg 5: seed

Kopier hele innholdet i:

```text
supabase/seed.sql
```

Lim inn i SQL Editor og kjør.

Seed-scriptet slår opp bruker-ID slik:

```sql
select id from auth.users where lower(email) = 'ivaretatt.test@example.com';
```

Forventet:

- én fiktiv testorganisasjon;
- én lokasjon;
- ett medlemskap med rolle `owner`;
- fiktive ansatte;
- bursdager med frivillig fødselsår for noen testpersoner;
- aldersvisning satt til bare milepæler i seed-organisasjonen;
- ett arbeidsjubileum;
- fiktive kosthensyn fra allowlist;
- egendefinerte merkedager uten sensitive beskrivelser;
- reminder schedules for `[14, 7, 1, 0]`.

Vanlige feil:

- `Create ivaretatt.test@example.com...`: Auth-brukeren mangler. Opprett brukeren og kjør seed igjen.
- `violates check constraint`: stopp og kontroller at seed ikke er endret med ugyldig kategori, status, dato eller kosthensyn.

## Steg 6: verifisering

Kjør:

```text
supabase/manual_setup/verify_structure.sql
```

Forvent at alle rader i resultatet har `ok = true`.

Hvis noe er `false`:

1. Ikke legg inn mer data.
2. Les `check_name` og `details`.
3. Fiks manglende steg i rekkefølgen over.
4. Kjør verifikasjonen på nytt.

## Valgfritt: Supabase CLI

Denne strukturen er enklest og tryggest å kjøre i SQL Editor for første private test.

Hvis du senere vil bruke Supabase CLI:

```bash
supabase login
supabase link --project-ref <PROJECT_REF>
supabase db push
```

Ikke kjør `supabase db push` før du har bekreftet at prosjektref er riktig. Ikke legg service-role key i repoet.

## Retention (migrasjon 004)

Migrasjon 004 oppretter retention-funksjoner (`run_retention`, `purge_soft_deleted`, `prune_sent_reminders`, `prune_audit_logs`) og to hjelpeindekser. Funksjonene gjør ingenting før de kalles. Når du går live og behandlingsansvarlig har godkjent slettefristene, planlegg `select public.run_retention();` som en jevnlig service-role-jobb (f.eks. pg_cron eller ekstern cron). Standardvinduer: 90 dager (soft-deletede rader), 180 dager (sendte varsler), 365 dager (auditlogg) — juster ved behov.

## Hva du ikke skal gjøre nå

- Ikke registrer ekte ansatte.
- Ikke legg inn diagnoser, allergiforklaringer eller helsedata.
- Ikke lim service-role key inn i frontendvariabler.
- Ikke commit `.env`.
- Ikke kall dette offentlig produksjon før live Auth, RLS, backup/restore, retention og overvåkning er testet.
