# Ivaretatt — Plan for pilot- og produksjonsklargjøring

Utgangspunkt: appen er en **solid privat test-/pilotgrunnmur** (Supabase Auth, server-side storage-API, RLS-struktur, demo/prod-skille, personvernfilter, 121 tester, dokumentasjon). Den er **ikke** produksjonsklar for ekte ansatte ennå. Denne planen lukker gapet i kontrollerte steg.

Basert på din gjennomgang. Funnene er verifisert mot koden der det var mulig. Én korreksjon: `metadata.json` er faktisk korrekt UTF-8 (ikke mojibake) — verifisert med byte-visning — så det punktet utgår.

## To porter (definisjon av «i orden»)

- **Pilot-port** — trygt å teste med en liten, ekte gruppe (få ansatte, én leder): alle røde stoppere lukket, varslinger/AI enten live-verifisert eller bevisst av, og grunnleggende prosess-sikring (Git) på plass.
- **Produksjons-port** — trygt for bred, reell bruk: i tillegg flerbruker-sikring, drift/overvåkning, distribuert rate-limiting, databehandleravtale og godkjente oppbevaringsvinduer.

---

## Steg 1 — Røde stoppere (må lukkes før pilot)

| # | Funn | Fiks | Hvem | Innsats |
|---|---|---|---|---|
| H1 | `scan:secrets` rød: frontend-bundle inneholder strengen `GEMINI_API_KEY` (fra min Settings-tekst) | Skriv om UI-teksten til «server-side AI-nøkkel i `.env`» uten å nevne det eksakte variabelnavnet. Kjør skanneren grønn. | Claude | XS |
| H2 | Sjekkliste lagres ikke: `stripTransientAndUnsafeFields()` dropper `eventChecklists` | Ta med `eventChecklists` i retur-objektet, sanitert (booleans + `assignedTo` klippet til maks lengde). Ny test som beviser at feltet overlever strippingen. | Claude | S |
| H3 | AI-endepunktene (`/api/generate-greeting`, `-cake-order`, `-flower-order`) er ikke autentisert | Krev innlogget Supabase-session i produksjon (gjenbruk `authenticateStorageRequest`); behold rate-limiting. Demo kan fortsatt kjøre uautentisert. Tester for 401 uten session. | Claude | M |
| H4 | Full RLS ikke bevist med ekte Auth-sessioner | Kjør A/B-verifisering: bruker A/org A, bruker B/org B, bruker uten org, og forsøk på kryss-lesing/-skriving. Lever en konkret test-sjekkliste + script. | Claude lager script, du kjører mot din Supabase | M |

Detaljer:

**H1** er en ren tekstendring jeg innførte under metadata-oppryddingen — rask å reversere uten å miste mening. Release-gaten blir grønn igjen.

**H2** er den mest kritiske funksjonsfeilen: sjekklisten virker i visningen og repoet kan lese den, men ved vanlig state-lagring strippes den bort før API-kallet. Fiksen er liten og isolert i `StorageProvider.ts`, og bør ha en egendedikert test slik at den ikke kan regrere stille igjen.

**H3**: når Gemini-nøkkel aktiveres og appen ligger offentlig, kan åpne AI-endepunkter misbrukes og koste penger. I produksjon skal de kreve session; i demo (ingen ekte data) kan de stå åpne for enkел testing.

**H4** krever ekte Auth-sessioner og må kjøres mot din Supabase. Jeg kan skrive et lite, repeterbart verifiseringsscript (to test-brukere i hver sin org) som beviser isolasjonen; du kjører det og vi arkiverer resultatet.

---

## Steg 2 — Pilot-herding (medium — det som faktisk betyr noe for pilot)

| # | Funn | Fiks | Hvem | Innsats |
|---|---|---|---|---|
| M1 | `ALL_SQL_IN_ORDER.sql` mangler 005/006 | Legg til 005/006 i samle-SQL-en. | Claude | XS |
| M2 | `verify_structure.sql` sjekker ikke de nye kolonnene | Legg til sjekk for `action_tasks.checklist` og `organizations.default_greeting_tone`. | Claude | XS |
| M3 | `scan:secrets` laster ikke `.env` | La skanneren lese `.env` og verifisere at `.env` ikke er sporet i Git. | Claude | S |
| M6 | E-post simulert + Gemini ikke konfigurert → varsling/AI ikke live-verifisert | Konfigurer Resend + Gemini-nøkkel (i `.env`), og kjør en live-test av påminnelse + AI-hilsen. Varsling er kjernen i produktet, så dette må verifiseres før pilot. | Du (nøkler) + Claude (verifisering) | M |
| M8 | Ikke et Git-repo | `git init` + `.gitignore` (sikre at `.env` ignoreres) + første commit. Gir historikk, trygg revisjon og beskyttelse mot utilsiktede filkutt. | Claude/du | XS |

| # | Funn | Fiks | Hvem | Innsats |
|---|---|---|---|---|
| M4 | Full-state-sync kan soft-slette ansatte/merkedager fra en gammel klientstate; ingen concurrency-sjekk | Legg til versjon/`updatedAt`-gate (siste-skriver-vinner med deteksjon) før flerbrukerbruk. For én leder i pilot er risikoen lav — kan tas mellom pilot og produksjon. | Claude | M–L |
| M5 | Rate-limiting er in-memory, ikke distribuert | Greit for privat pilot. Flytt til Postgres/Redis-basert før offentlig produksjon. | Claude (senere) | M |
| M7 | Backup/restore, overvåkning, nøkkelrotasjon, retention-rutine ikke verifisert | Skriv en kort driftsrunbook og kjør gjennom backup/restore + retention-funksjonene én gang. | Du + Claude | M |

---

## Steg 3 — Polering (low)

| # | Funn | Fiks | Hvem | Innsats |
|---|---|---|---|---|
| L1 | Stor JS-chunk (~606 kB før gzip) | Kode-splitting (lazy-load tyngre deler) eller `manualChunks`; evt. heve varselgrensen. | Claude | S–M |
| L2 | `motion` ubrukt i `package.json` | `npm uninstall motion`. | Du/Claude | XS |
| L3 | `npm run clean` bruker `rm -rf` (lite Windows-vennlig) | Bytt til `rimraf` eller et lite Node-script. | Claude | XS |
| L4 | Bare ett aktivt org-medlemskap per bruker | Bevisst begrensning (trygt). Revurderes ved Team-nivå/fler-org. | — (senere) | — |
| L5 | Dato-validering godtar dag 31 for alle måneder på API-nivå | Stram inn `validateEmployeeInput`/`validateCustomMilestoneInput` til reelle kalenderdatoer. | Claude | S |

---

## Hvem gjør hva

**Kan jeg gjøre i denne arbeidsøkten (kode + verifisering med tsc/test/bygg):**
H1, H2, M1, M2, M3, M8, L2, L3, L5 — og lage scriptene for H3, H4 og M7.

**Krever deg (nøkler/Supabase/drift):**
- H4 og full RLS-test — kjøres mot din live Supabase med ekte sessioner.
- M6 — Resend- og Gemini-nøkler i `.env`, deretter live-test sammen.
- M7 — backup/restore + driftsrutiner mot din konto.

## Anbefalt rekkefølge

1. **Steg 1 (H1, H2, H3) nå** — de er kode jeg kan fikse og verifisere umiddelbart. H2 først (ekte datatap-risiko), så H1 (grønn release-gate), så H3 (auth på AI).
2. **M1, M2, M8, L2, L3, L5** — raske, trygge opprydninger i samme sveip.
3. **H4 + M3** — jeg skriver RLS-verifiseringsscript; du kjører mot Supabase.
4. **M6** — du legger inn Resend/Gemini-nøkler; vi live-tester varsling + AI.
5. **M7, M4, M5, L1** — drift- og skaleringsherding før bred produksjon.

## Merknader

- Dette gjør ikke appen «produksjonsklar» i seg selv — det er en sekvens som lukker de konkrete stopperne, med to tydelige porter underveis.
- Endelige oppbevaringsvinduer og databehandleravtale må bekreftes av behandlingsansvarlig før reelle ansattdata behandles bredt.
- `metadata.json` er verifisert som korrekt UTF-8; ingen tegnsett-fiks nødvendig.
