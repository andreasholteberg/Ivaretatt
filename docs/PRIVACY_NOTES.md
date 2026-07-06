# Personvernnotater

Dette er tekniske produktnotater, ikke juridisk rådgivning.

## Data som behandles

- virksomhet, lokasjon og lederens varslingsadresse
- ansattnavn og valgfri e-post
- fødselsdag som dag/måned
- valgfritt fødselsår, bare for runtime-beregning av alder når innstillingene tillater det
- ansattinnstilling for om beregnet alder kan vises i ledervarsler
- manuell markering av viktig bursdag
- startdato for arbeidsjubileum
- egendefinerte merkedager
- allowlist-baserte kostvalg
- oppgavestatus, sendte varsler og teknisk audit

## Dataminimering

Kosthensyn brukes bare praktisk ved matmarkering. AI- og e-postpayload inneholder aggregerte antall, aldri navn koblet til kostvalg. Diagnoser, helseforklaringer, medisinopplysninger og private forhold skal ikke registreres.

Fritekstbeskrivelse for egendefinerte merkedager sendes ikke til AI eller e-post. Full ansattliste, CSV-rådata, auditlogg og private notater sendes heller ikke. Handlingsutkast holdes i komponentstate og lagres ikke permanent.

Fødselsår er valgfritt og gir ikke automatisk aldersvisning. Standard for organisasjonen er `showAgeInBirthdayReminders = never`, og standard for ansatte er `ageDisplayEnabled = false`. Når alder er tillatt, sendes bare avledet tekst som `40 år` videre til e-post/AI. Rått fødselsår og full fødselsdato skal ikke sendes til e-post, AI eller auditlogg.

M6 AI-provider-laget teller AI-bruk per organisasjon, men lagrer ikke prompt eller respons. Usage-metadata er begrenset til organisasjon, feature, provider, modell, tidspunkt, status og estimerte token-tall. Leverandørforespørsler bygges fra strukturert, aggregert data og krever eksplisitt lederbekreftelse.

## Sletting og deaktivering

Leder kan slette eller deaktivere ansatte, deaktivere feiring, deaktivere matmarkering og slette/deaktivere egendefinerte merkedager. Sletting av en ansatt fjerner lokale oppgavereferanser og frikobler merkedager.

Produksjonsdatabasen bruker soft delete der sporbarhet/restore er relevant. Det autentiserte API-et knytter alle operasjoner til organisasjonen fra Supabase-medlemskapet. Endelig slettepolicy, retention og lovlig grunnlag må avklares før reell bruk. Eksport til JSON er kun et utviklings- og innsynsverktøy; eksportfiler må behandles som persondata.

## Audit

Audit skal inneholde teknisk handling, objekt-ID, status og allowlistet metadata. Den skal ikke inneholde merkedagstitler, navn, rå CSV, prompts, fritekstnotater, fødselsår eller beregnet alder. E-postadresser maskeres i lokal persistens.

## Begrensninger

Nettleserlagring er kun for demo. Produksjonsmodusen har autentisert, organisasjonsavgrenset databasekode, men en reell instans må fortsatt verifiseres med tilgangstester, backup, innsyn/sletting og dokumenterte driftsrutiner før ekte ansatte registreres.

## v0.9 live-test og retention

Retention-planen er dokumentert i `docs/PRODUCTION_READINESS.md`, men konkrete frister er ikke juridisk besluttet. Før ekte ansatte registreres må eier godkjenne slettefrist for soft-deleted ansatte, auditlogg-retention, `sent_reminders`-retention og restore-test.

Live RLS-testen i `docs/SUPABASE_LIVE_TEST.md` skal kjøres med to organisasjoner før pilot. Testen skal vise at Organization A ikke kan lese/skrive Organization B, at bruker uten medlemskap avvises, og at uautentisert bruker ikke får produksjonsdata.
