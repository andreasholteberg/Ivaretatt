# Fase F — Selvbetjent onboarding (implementeringsplan)

*Detaljert plan for å la ansatte fylle ut sin egen profil, slik at lederen slipper datainntasting. Begrunnelse og mekanismer: se `Friksjonsfri-onboarding-forslag.md`. Dette er en del av ferdigstillingsplanen (ny fase etter A–E).*

---

## Plassering i ferdigstillingsplanen

Fase A (rydding) ✓ · Fase B (grafisk profil) ✓ · Fase C (designsystem) pågår · Fase D (produktflyt) ✓ · Fase E (produksjonsklarhet) · **Fase F (denne)**.

Fase F **bygger på Fase E**: den trenger live Supabase, e-post (Resend) og et sikret, offentlig token-endepunkt. Den kan **designes og prototypes nå i demo-modus**, men bør **live-settes sammen med eller rett etter Fase E**, fordi den deler samme produksjonsherding (sikrede endepunkter, RLS, robust rate limiting, retention).

---

## Datamodell (tillegg — ingen nye sensitive typer)

- **`invites`**: `id`, `organization_id`, `kind` ("org" | "personal"), `employee_id` (nullable, kun ved personlig), `token_hash`, `status` ("active" | "used" | "expired" | "revoked"), `expires_at`, `created_by`, `created_at`.
- **`employee_submissions`** (godkjenningskø): `id`, `organization_id`, `invite_id`, allowlistet `payload` (fornavn, bursdag dag/måned, valgfritt fødselsår, `ageDisplayEnabled`, `foodPreferences`, `wantsMarking`, valgfri startdato), `status` ("pending" | "approved" | "rejected"), `created_at`.
- **`employees`** får et `profile_status` ("invited" | "submitted" | "active").

Gjenbruk av eksisterende felter; ingen fritekst, ingen diagnoser, ingen nye sensitive datatyper. Bare en ny *inngang* til de samme feltene.

---

## Sikkerhet og personvern (kritisk — offentlig endepunkt)

- **Token:** tilfeldig og ikke-gjettbart; lagres **hashet** server-side; tidsbegrenset (`expires_at`). Organisasjon utledes fra tokenet, aldri fra klienten.
- **Rate limiting** på innsending (i produksjon: erstatt in-memory med plattform-/DB-basert, samme som Fase E).
- **Allowlist-validering gjenbrukes** (`validateEmployeeInput`/`rejectSensitiveFieldsDeep`) — ukjente/sensitive felt, fritekst og diagnoser avvises.
- **Godkjenningskø for åpen org-lenke (B):** innsending går til `pending`, ikke rett inn i aktiv liste — hindrer at hvem som helst skriver direkte inn. Leder godkjenner med ett klikk.
- **Personlig lenke (A):** token er bundet til en bestemt ansatt → kan gå direkte til `submitted` (leder ser og kan redigere).
- **RLS:** anon/offentlig rolle kan **kun** sette inn `pending` for organisasjonen bak et gyldig token — ikke lese andre data, ikke endre aktive ansatte.
- **Ingen enumerering:** ikke avslør om en e-post finnes; token er eneste nøkkel.
- **GDPR:** den ansatte gir opplysningene og samtykker selv (markering, aldersvisning) i skjemaet; gjenbruk informasjonsteksten i `docs/EMPLOYEE_INFORMATION_TEXT.md`; definer retention for ubrukte invitasjoner og avviste innsendinger.
- Vurder enkel misbruksbeskyttelse på åpen org-lenke (utløp, maks antall innsendinger, evt. CAPTCHA ved behov).

---

## Milepæl F1 — MVP: felles lenke + QR + skjema + godkjenning

- **Mål:** null forarbeid for leder ved utrulling rett etter kjøp.
- **Frontend:** offentlig rute (uten innlogging), f.eks. `/bli-med/:token` → mobilvennlig `SelfServiceForm` (felt per forslaget, ~30 sek). Leder-UI: «Inviter ansatte» som genererer org-lenke + **QR** (vises/skrives ut/deles), og en **«Til godkjenning»-liste** med ett-klikks godkjenn/avvis.
- **Backend:** leder-autentisert «opprett org-invitasjon» (returnerer lenke/QR); offentlig `POST /api/join/:token` (validert + rate-limited → `pending`); leder-autentisert «godkjenn innsending» (`pending` → `employees`).
- **Datamodell:** `invites` (kind=org) + `employee_submissions`.
- **Testkriterier:** token gyldig/utløpt/ugyldig; allowlist avviser sensitive felt; `pending`→godkjenn oppretter ansatt korrekt; RLS-negativtest for offentlig innsending; rate limiting; skjema fyllbart på ~30 sek mobilt; samtykker lagret korrekt.
- **Ikke i scope:** personlige e-poster, automatisk purring.

---

## Milepæl F2 — Personlige magic-links + statusoversikt + purring

- **Mål:** hovedflyt; leder limer inn (eller importerer) e-poster, appen sender personlige lenker og følger opp.
- **Frontend:** lim inn / importer e-poster; statusoversikt («invitert / fylt ut / mangler»); innstilling for purrefrekvens.
- **Backend:** opprett personlige invitasjoner (kind=personal, bundet til en ansatt-stub med navn/e-post); send e-post via Resend; `POST /api/join/:token` skriver direkte til `submitted`; planlagt purrejobb (gjenbruk cron-mønsteret fra reminder-motoren) sender vennlig påminnelse til ufullstendige profiler.
- **Datamodell:** `invites` (kind=personal, `employee_id`), `employees.profile_status`.
- **Testkriterier:** personlig token binder til riktig ansatt; e-post sendes/simuleres tydelig; purring dedupliseres; status oppdateres korrekt.
- **Ikke i scope:** HR-integrasjon.

---

## Milepæl F3 — Onboarding-/ansettelsesintegrasjon

- **Mål:** «usynlig» innsamling som del av eksisterende ansettelsesrutine.
- **Endringer:** legg invitasjonslenken i velkomst-e-post / onboarding-sjekkliste / signeringsverktøy; eventuelt lett HR-sync **kun for navn og startdato** (ikke sensitive felt); dokumenter rutinen.
- **Testkriterier:** nyansatt-flyt ende-til-ende; HR-sync (hvis brukt) skriver bare navn/startdato.
- **Ikke i scope:** synk av bursdag, kosthensyn eller samtykke fra HR — disse skal være selvrapportert.

---

## Innvirkning på eksisterende app

- **Onboarding-tomtilstanden** (Oversikt, allerede bygget) får «Inviter de ansatte til å fylle ut selv» som **primær** handling, «legg til manuelt» som sekundær.
- **EmployeeList:** «Importer CSV» suppleres med «Inviter via lenke».
- **Reminder-cron-mønsteret** gjenbrukes til purring i F2.
- Ingen svekkelse av eksisterende personvern-garantier — tvert imot styrkes de (selvrapportering + samtykke).

---

## Risiko

- **Offentlig endepunkt = angreps-/spam-flate.** Demp med token-hashing, utløp, rate limiting, `pending`-kø og RLS.
- **Avhengig av Fase E-infrastruktur** (live DB, e-post, sikkerhet).
- **Scope creep i skjemaet** → hold det på ~30 sekunder, opt-in.

---

## Anbefalt rekkefølge

Design og prototyping kan starte nå i demo-modus. **Live-sett F1 sammen med eller rett etter Fase E**, deretter F2, deretter F3. Hver milepæl verifiseres med `tsc`, `npm run build`, `npm test` og (for F1+) RLS-negativtest mot live Supabase.
