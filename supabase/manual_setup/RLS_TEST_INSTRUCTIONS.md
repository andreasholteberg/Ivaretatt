# RLS-test for Ivaretatt med to organisasjoner

`supabase/rls_cross_org_test.sql` lager et praktisk testoppsett, men selve RLS-negativtesten må gjøres med ekte Supabase Auth-sessioner. Supabase SQL Editor kjører som privilegert rolle og representerer ikke en vanlig innlogget bruker/JWT.

## Før du kjører fixture

Kjør først:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_auth_profile_bootstrap.sql`
3. `supabase/migrations/003_birth_year_and_birthday_privacy.sql`

Opprett deretter disse Auth-brukerne i Supabase Dashboard:

- `ivaretatt.user-a@example.com`
- `ivaretatt.user-b@example.com`
- `ivaretatt.no-org@example.com`

Sett private testpassord. Ikke bruk ekte ansattadresser.

## Kjør fixture

Kopier innholdet i:

```text
supabase/rls_cross_org_test.sql
```

Lim inn i Supabase SQL Editor og kjør.

Forventet:

- Organization A opprettes.
- Organization B opprettes.
- User A kobles til Organization A.
- User B kobles til Organization B.
- No-org-brukeren opprettes som appprofil, men får ikke `organization_members`.
- Hver organisasjon får én fiktiv ansatt, én fiktiv merkedag og én audit-rad.

## Test via app/API

Start appen i production mode med `.env` satt mot Supabase-prosjektet.

### User A

1. Logg inn som `ivaretatt.user-a@example.com`.
2. Bekreft at appen laster Organization A.
3. Kall `GET /api/storage/state` med User A-token.
4. Forvent Organization A-data.
5. Kall samme endpoint med header:

```http
x-organization-id: 10000000-0000-4000-8000-0000000000b1
```

Forvent 403.

6. Forsøk å sende `organizationId` for Organization B i body ved ansattopprettelse. Serveren skal ignorere klientens org og bruke User A-medlemskapet.
7. Forsøk å oppdatere/slette en Organization B-merkedag via API. Forvent avvist eller ingen endring.

### User B

1. Logg ut.
2. Logg inn som `ivaretatt.user-b@example.com`.
3. Bekreft at appen laster Organization B.
4. Bekreft at Organization A-ansatt/audit ikke vises.
5. Forsøk Organization A-header. Forvent 403.

### Bruker uten organisasjon

1. Logg inn som `ivaretatt.no-org@example.com`.
2. Forvent feilen `Brukeren er ikke koblet til en organisasjon.`
3. Ingen production-data skal returneres.

### Uautentisert

Kall uten token:

```bash
curl -i http://localhost:3000/api/storage/state
```

Forvent 401.

## Direkte Supabase-klienttest

Hvis du vil teste RLS direkte mot Supabase:

1. Logg inn med Supabase JS som User A med anon key.
2. Kjør `.from("employees").select("*")`.
3. Forvent bare Organization A-rader.
4. Forsøk insert i `employees` med `organization_id` til Organization B.
5. Forvent RLS-avvisning.
6. Gjenta motsatt som User B.
7. Kjør `.from("audit_logs").select("*")`; forvent kun egen organisasjon.

## Viktig tolkning

- Hvis service-role key brukes direkte, bypasses RLS. Det er forventet og skal bare skje server-side.
- SQL Editor er ikke nok til å bevise sluttbruker-RLS, fordi den ikke kjører som en vanlig Auth JWT.
- En grønn RLS-test betyr: vanlig innlogget bruker ser bare sin organisasjon, og API-et lar ikke klienten velge vilkårlig organisasjon.
