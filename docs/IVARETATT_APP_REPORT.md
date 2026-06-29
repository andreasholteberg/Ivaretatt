# Ivaretatt — komplett app-rapport

Dato: 27. juni 2026  
Status: privat test-/pilotklar applikasjon, ikke offentlig produksjonslansering

## 1. Kortversjonen

Ivaretatt er en lederapp for å huske og følge opp merkedager på arbeidsplassen: bursdager, arbeidsjubileer og egendefinerte markeringer som lanseringer, teamdager og interne milepæler. Appen hjelper lederen med varsler, oversikt, praktisk planlegging, anonymiserte kosthensyn og forslag til hilsener, kakebestilling eller blomsterbestilling.

Kjerneideen er enkel: ansatte skal oppleve seg ivaretatt, uten at virksomheten samler inn eller sprer mer persondata enn nødvendig.

Appen har to tydelige moduser:

- Demo: lokal, fiktiv testmodus med `localStorage` og ingen innlogging.
- Produksjon: Supabase Auth, organisasjonsstyrt datatilgang, serverbasert storage-API, RLS og beskyttet varslingsjobb.

Det nåværende prosjektet ligger teknisk godt an for privat testing. Det har en solid personvernlinje, eksplisitte GDPR-notater, Supabase-migrasjoner, testdekning for sentrale sikkerhetsgrenser og en gradvis mer helhetlig visuell profil. Det bør likevel ikke presenteres som offentlig produksjonsklart før live Supabase, e-postsending, backup/restore, overvåkning, nøkkelrotasjon og juridiske behandlingsavklaringer er verifisert.

## 2. Én-linjers pitch

Ivaretatt er en personvernvennlig merkedagsassistent for ledere som gjør det lettere å huske, planlegge og markere ansatte på en varm og ryddig måte.

## 3. Hvem appen er for

Primærbrukeren er en leder, HR-ansvarlig eller teamansvarlig i en liten eller mellomstor virksomhet. Brukeren har behov for å:

- huske bursdager og arbeidsjubileer;
- få varsler i tide;
- planlegge markeringer uten stress;
- håndtere kosthensyn praktisk, men uten å eksponere sensitive opplysninger;
- vite hvem som ønsker markering og hvem som ikke gjør det;
- kunne dokumentere at data behandles med omtanke.

Sekundære interessenter:

- ansatte, som berøres av registreringen;
- HR/personvernansvarlig, som må forstå dataflyt og behandlingsgrunnlag;
- tekniske samarbeidspartnere eller AI-verktøy, som trenger presis kontekst for videreutvikling;
- pilotkunder, som trenger en trygg forklaring på hva appen gjør og ikke gjør.

## 4. Problem appen løser

Mange ledere ønsker å markere ansatte på en god måte, men glemmer datoer, planlegger for sent eller ender med manuelle lister i Excel, kalender, Slack, e-post eller løse notater. Slike løsninger kan bli rotete og personvernmessig uklare.

Ivaretatt samler dette i én arbeidsflyt:

1. Legg inn ansatte og relevante datoer.
2. Velg om ansatte ønsker markering.
3. Legg inn praktiske kosthensyn fra en streng allowlist.
4. Få varsler 14, 7, 1 og 0 dager før.
5. Bruk appen til å generere eller forberede hilsen, kake eller blomster.
6. Marker hendelsen som håndtert, utsatt eller ignorert.

## 5. Produktomfang

### Inkludert

- Bursdager med dag/måned og valgfritt fødselsår.
- Arbeidsjubileer basert på startdato.
- Egendefinerte merkedager.
- Varslingsmodell med standardintervaller: 14, 7, 1 og 0 dager før.
- Lederens e-post som mottaker for varsler.
- Oversikt over kommende, håndterte og utsatte hendelser.
- Aggregert kostoversikt.
- AI-genererte forslag til hilsener, kakebestilling og blomsterbestilling.
- Lokale fallback-maler når AI-nøkkel mangler.
- Demo-/produksjonsmodus.
- Supabase-basert produksjonsstruktur.
- Audit-logg med minimal teknisk metadata.
- Eksport av organisasjonsdata.
- Personvern- og produksjonsdokumentasjon.

### Ikke inkludert ennå

- Full offentlig SaaS-produksjon.
- Reell betaling/bestilling hos baker, florist eller gaveleverandør.
- Kalenderintegrasjon.
- HR-systemintegrasjon.
- Teams/Slack-integrasjon.
- Automatisk ansatt-selvbetjening.
- Ferdig juridisk DPIA eller databehandleravtale.
- Verifisert backup/restore-rutine.
- Full observability med alarmer, logging og hendelseshåndtering.

## 6. Hovedfunksjoner

### 6.1 Dashboard

Dashboardet er lederens daglige arbeidsflate. Det viser kommende merkedager, status, handlinger og personvernvennlige nøkkeltall. Lederen kan:

- åpne en markering;
- bestille kake eller blomster via tekstutkast;
- generere en personlig hilsen;
- markere hendelsen som håndtert;
- utsette eller ignorere hendelser;
- se anonymisert kostoversikt;
- starte ny egendefinert merkedag.

Dashboardet viser også statusmerker for rund dag, viktig bursdag og aldersvisning når det er relevant.

### 6.2 Merkedager

Fanen Merkedager samler bursdager, arbeidsjubileer og egendefinerte markeringer. Den fungerer som et mer konsentrert planleggingsrom enn dashboardet.

Egendefinerte merkedager kan brukes til:

- teamdag;
- lansering;
- prosjektmilepæl;
- intern frist;
- personspesifikk eller organisasjonsdekkende markering.

Hver egendefinert merkedag kan ha egne innstillinger for mat/kake, blomster og hilsen.

### 6.3 Ansatte

Ansattlisten håndterer personene i organisasjonen. En ansatt kan ha:

- navn og e-post;
- bursdag med dag/måned;
- valgfritt fødselsår;
- innstilling for om alder kan vises;
- normal eller viktig bursdagsprioritet;
- startdato;
- aktiv/inaktiv status;
- om personen ønsker markering;
- om personen skal tas med i matmarkering;
- kosthensyn fra allowlist.

Appen støtter også CSV-import. Testene dekker at rå CSV ikke beholdes i audit-loggen.

### 6.4 Kosthensyn

Kosthensyn behandles som praktisk arrangementsinformasjon, ikke som fritekst eller medisinsk dokumentasjon. Appen bruker en forhåndsdefinert liste over typer og viser dem som aggregerte tall.

Viktig prinsipp:

- AI og e-post skal få aggregert antall, ikke navn koblet til kosthensyn.
- Lederen får praktisk oversikt uten at sensitive forklaringer registreres.
- Fritekst som diagnoser, helseopplysninger eller private forhold skal ikke legges inn.

### 6.5 AI-genererte tekster

Appen kan generere:

- varm hilsen;
- kake-/matbestilling;
- blomsterforespørsel.

AI-kallene går via serveren. Når `GEMINI_API_KEY` mangler, bruker appen ferdige norske fallback-maler. UI-et forklarer at sensitive opplysninger ikke skal sendes, og at lederens egne notater flettes inn lokalt når relevant.

Personverngrensen er et av appens viktigste grep:

- full ansattliste sendes ikke til AI;
- kosthensyn sendes bare aggregert;
- fødselsår sendes ikke;
- egendefinerte fritekstbeskrivelser sendes ikke;
- private ledernotater sendes ikke;
- audit-logg skal ikke inneholde prompter, navn, rå CSV, fødselsår eller fri tekst.

### 6.6 Ledervarsler på e-post

Varslingssystemet sjekker hendelser mot standardintervaller:

- 14 dager før;
- 7 dager før;
- 1 dag før;
- samme dag.

Varslingsjobben kan kjøres manuelt i demo/test. I produksjon skal den kjøres som beskyttet serverjobb mot `POST /api/reminders/run` med `CRON_SECRET`.

Sendte eller simulerte varsler lagres i `sent_reminders` for deduplisering, slik at samme hendelse og offset ikke varsles flere ganger.

### 6.7 Bursdagsalder og viktige bursdager

Nyere versjoner har støtte for valgfritt fødselsår, men med streng personvernlogikk:

- alder lagres ikke som eget felt;
- fødselsår er valgfritt;
- rått fødselsår skal ikke sendes til AI, e-post eller audit;
- alder beregnes kun i runtime;
- alder vises bare når både virksomheten og ansattinnstillingen tillater det.

Organisasjonen kan velge aldersmodus:

- aldri vis alder;
- vis bare ved milepælsbursdager;
- vis alltid når fødselsår finnes og ansatt har åpnet for det.

Standard milepælsaldre er 30, 40, 50 og 60.

## 7. Brukerflyt

En typisk lederreise:

1. Lederen logger inn eller åpner demo.
2. Lederen ser kommende merkedager i dashboardet.
3. Lederen legger til eller importerer ansatte.
4. Lederen setter organisasjonsadresse og e-post for varsler.
5. Lederen velger personverninnstillinger for alder i bursdagsvarsler.
6. Lederen får varsel når en merkedag nærmer seg.
7. Lederen åpner markeringen og velger praktisk handling.
8. Appen lager forslag til hilsen, kakebestilling eller blomsterforespørsel.
9. Lederen fullfører oppgaven.
10. Hendelsen logges som håndtert med minimal teknisk metadata.

## 8. Informasjonsarkitektur

Hovednavigasjonen er:

- Oversikt
- Merkedager
- Ansatte
- Kosthensyn
- Innstillinger

Tekniske/pilotpregede visninger som Lederpilot, Aktivitetslogg og diagnostikk er tonet ned eller plassert mer som tekniske visninger, slik at hovedopplevelsen oppleves roligere.

## 9. Visuelt uttrykk

Appen har beveget seg fra prototypepreg til en varmere og mer tillitvekkende profil.

### 9.1 Typografi

Kilde: `src/index.css`.

- Brødtekst: Inter.
- Display/skrift for mer karakter: Fraunces.
- Monospace/teknisk: JetBrains Mono.

Fraunces gir appen et varmere, mer menneskelig preg enn en ren standard SaaS-font. Inter holder grensesnittet lesbart og moderne.

### 9.2 Farger

Paletten er bygget rundt varme nøytraler, dempet grønn/indigo og jordnære støttefarger.

Eksempel på visuell retning:

- varm bakgrunn: `#FAF7F1`;
- mørk tekst: `#221F1A`;
- dempet fjordgrønn/indigo: ca. `#357E72`;
- amber, emerald, red, pink og rose som funksjonelle statustoner.

Dette gjør at appen ikke føles kald eller “compliance-tung”, men heller rolig, praktisk og omsorgsfull.

### 9.3 Komponentstil

Det finnes begynnende UI-primitiver:

- `Button`
- `StatusBadge`
- `PrivacyNotice`

Designlinjen bruker:

- avrundede kort;
- myke skygger;
- varme flater;
- små statusmerker;
- rolig mikrotekst;
- mindre hard uppercase/teknisk støy.

### 9.4 Kjente visuelle/metadata-punkter

- `index.html` har fortsatt tittelen `My Google AI Studio App`; den bør endres til Ivaretatt før ekstern demo.
- `metadata.json` har tegnkodingsproblemer i norsk tekst; det bør ryddes før deling med ikke-tekniske interessenter.
- Den visuelle profilen er tydelig på vei, men kan fortsatt formaliseres som et lite designsystem med tokens, komponentregler og eksempelsider.

## 10. Teknisk arkitektur

Teknologistakken:

- React 19
- TypeScript
- Vite 6
- Express 4
- Supabase JS
- Tailwind CSS via CSS theme tokens
- Vitest
- Google GenAI SDK
- Resend via HTTP API når konfigurert

Forenklet arkitektur:

```mermaid
flowchart LR
  User["Leder i nettleser"] --> React["React/Vite-app"]
  React --> Auth["Supabase Auth"]
  React --> StorageApi["Express storage-API"]
  StorageApi --> AuthCheck["Bearer-token + medlemskapssjekk"]
  AuthCheck --> Supabase["Supabase DB + RLS"]
  Cron["Beskyttet cron-jobb"] --> ReminderApi["POST /api/reminders/run"]
  ReminderApi --> Supabase
  ReminderApi --> Email["E-posttjeneste / simulering"]
  React --> AiApi["AI-endepunkter på server"]
  AiApi --> Gemini["Gemini eller fallback-maler"]
```

## 11. Frontendstruktur

Viktige mapper og filer:

- `src/App.tsx`: hovedstate, navigasjon, lasting/lagring, handlinger og modalstyring.
- `src/types.ts`: sentrale domenetyper.
- `src/config/appConfig.ts`: demo-/produksjonskonfigurasjon.
- `src/auth`: Supabase Auth-kontekst og innloggingsskjerm.
- `src/storage`: demo- og databasebaserte storage providers.
- `src/utils/db.ts`: demo-data, eventgenerering, AI-payloadbygging og personvernfiltre.
- `src/utils/birthdayPrivacy.ts`: alder/milepæl-logikk.
- `src/components`: Dashboard, Merkedager, Ansatte, Kosthensyn, Innstillinger, handlingmodal og tekniske visninger.

Frontendens hovedstate omfatter:

- organisasjon;
- ansatte;
- håndterte hendelser;
- audit-logger;
- simuleringsdato;
- egendefinerte merkedager;
- sendte varsler;
- aktiv fane;
- utviklermodus;
- storage-status;
- valgt hendelse for handling.

## 12. Backend/API

Backend ligger hovedsakelig i `server.ts` og `server/`.

### 12.1 Hovedendepunkter

- `GET /api/health`: helsesjekk og status for konfigurasjon.
- `POST /api/reminders/run`: beskyttet varslingsjobb.
- `GET /api/storage/state`: hent organisasjonens appstate.
- `POST /api/storage/state`: lagre appstate.
- `POST /api/storage/employees`: opprett ansatt.
- `PATCH /api/storage/employees/:id`: oppdater ansatt.
- `DELETE /api/storage/employees/:id`: soft-delete ansatt.
- `POST /api/storage/custom-milestones`: opprett egendefinert merkedag.
- `PATCH /api/storage/custom-milestones/:id`: oppdater egendefinert merkedag.
- `DELETE /api/storage/custom-milestones/:id`: soft-delete egendefinert merkedag.
- `POST /api/generate-greeting`: generer hilsen.
- `POST /api/generate-cake-order`: generer kake-/matbestilling.
- `POST /api/generate-flower-order`: generer blomsterforespørsel.

### 12.2 Autentisering og tilgang

Storage-API-et krever Bearer-token fra Supabase Auth. Serveren:

1. validerer tokenet med Supabase;
2. finner aktivt medlemskap i `organization_members`;
3. krever at brukeren har nøyaktig ett aktivt medlemskap;
4. avviser kryssorganisasjonstilgang;
5. bruker serveravledet organisasjons-ID, ikke klientvalgt scope.

Dette reduserer risikoen for at en klient kan sende inn en annen `organizationId` og lese/skrive feil organisasjon.

### 12.3 Validering

`server/validation.ts` håndhever blant annet:

- UUID-validering;
- allowlist for kosthensyn;
- gyldig fødselsår;
- gyldig bursdagsprioritet;
- avvisning av ukjente eller sensitive felter;
- avvisning av fritekstbeskrivelser på custom milestones via API der dette ikke skal lagres/sendes videre.

### 12.4 Rate limiting

`server/rateLimit.ts` har en enkel in-memory rate limiter for privat test. Den hasher token/IP-nøkler for å unngå å lagre token rått i limiteren.

Dette er nyttig for pilot, men bør erstattes eller suppleres med mer robust rate limiting i offentlig produksjon.

## 13. Lagring og datamodell

### 13.1 Demo-lagring

Demo bruker `LocalDemoStorageProvider` og namespacer state i `localStorage`:

`ivaretatt:v1:demo:<organizationId>:state`

Demo har fiktive ansatte og skal ikke kreve Supabase.

### 13.2 Produksjonslagring

Produksjon bruker `DatabaseStorageProvider`, som kaller serverens storage-API med Bearer-token.

Viktig prinsipp:

- frontend sender access token;
- frontend skal ikke sende service-role key;
- serveren finner organisasjon via medlemskap;
- service-role key brukes bare server-side;
- RLS finnes i databasen som ekstra sikkerhetslag.

### 13.3 Supabase-tabeller

Datamodellen omfatter:

- `organizations`
- `organization_locations`
- `users`
- `organization_members`
- `employees`
- `employee_dates`
- `food_preferences`
- `custom_milestones`
- `reminder_schedules`
- `sent_reminders`
- `action_tasks`
- `audit_logs`

### 13.4 Viktige datafelt

Organisasjon:

- navn;
- adresse;
- leder-/varslingsadresse via medlemskap;
- aldersvisningsmodus;
- konfigurerte milepælsaldre.

Ansatt:

- navn;
- e-post;
- aktiv status;
- ønsker markering;
- matmarkering aktivert;
- aldersvisning aktivert;
- bursdagsprioritet.

Datoer:

- bursdag dag/måned;
- valgfritt fødselsår;
- startdato;
- egendefinerte merkedager.

Tekniske data:

- sendte varsler;
- varslingsplaner;
- action tasks;
- minimal audit-logg.

## 14. Supabase og RLS

Supabase-migrasjonene etablerer skjema, tilgangsregler, fødselsår-/alderstillegg og retention-funksjoner.

Viktige trekk:

- Row Level Security aktiveres på organisasjonsskopedata.
- Medlemskap brukes som tilgangsgrunnlag.
- `sent_reminders` og `audit_logs` er lesbare for medlemmer, men ikke frie skriveflater for klienten.
- Service-role brukes til serveroperasjoner.
- Soft delete brukes via `deleted_at`.
- Indekser støtter organisasjonsfilter, aktive ansatte, datoer, sendte varsler og audit.

### 14.1 Retention

`004_retention_and_indexes.sql` legger inn funksjoner for:

- hard-sletting av lenge soft-deleted rader;
- pruning av gamle `sent_reminders`;
- pruning av gamle `audit_logs`;
- samlet `run_retention`.

Standardvinduene i SQL-en er:

- soft-deleted rader: 90 dager;
- sendte varsler: 180 dager;
- audit-logger: 365 dager.

Dokumentasjonen sier at disse vinduene må godkjennes av behandlingsansvarlig før bruk med ekte data.

## 15. Varslingsmotor

Varslingsmotoren er delt i:

- felles orkestrering i `server/reminderService.ts`;
- databaseadapter i `server/supabaseReminderRepository.ts`;
- request-/demo-adapter for test og lokal simulering.

Motoren:

- henter relevante hendelser;
- filtrerer håndterte, ignorerte eller utløpte hendelser;
- sjekker offset mot 14/7/1/0;
- dedupliserer mot `sent_reminders`;
- bygger leder-e-post;
- sender eller simulerer;
- lagrer sendt/simulert status;
- skriver audit med kun tellinger.

Den sender ikke full ansattliste og skal ikke lekke fødselsår.

## 16. E-post

`server/emailService.ts` bygger norske ledervarsler og sender via Resend når dette er konfigurert:

- `EMAIL_PROVIDER=resend`
- `RESEND_API_KEY`
- `FROM_EMAIL`

Hvis e-post ikke er konfigurert, simuleres sending tydelig. Dette er nyttig i privat test fordi man kan verifisere logikk uten å sende faktiske e-poster.

## 17. AI-bruk

AI-funksjonene er ment som skrivehjelp, ikke beslutningsmotor.

AI brukes til:

- hilsener;
- kake-/matbestillinger;
- blomsterbestillinger.

Serveren bruker Gemini når `GEMINI_API_KEY` finnes. Hvis ikke, brukes lokale fallback-tekster.

Viktig sikkerhetsdesign:

- AI får bare allowlistede payloads.
- Personlige fritekstnotater flettes inn lokalt etter AI-generering når relevant.
- Kosthensyn er aggregert.
- Fødselsår og rå alder sendes ikke.
- Custom milestone-beskrivelser holdes utenfor AI-payload.

## 18. GDPR og personvern

Prosjektet har flere dokumenter som viser personvernretningen:

- `docs/PRIVACY_NOTES.md`
- `docs/DATA_INVENTORY.md`
- `docs/GDPR_BIRTHDAY_AGE_ASSESSMENT.md`
- `docs/RETENTION_POLICY.md`
- `docs/EMPLOYEE_INFORMATION_TEXT.md`

### 18.1 Dataminimering

Appen forsøker å begrense data til det som trengs for formålet:

- fødselsår er valgfritt;
- alder beregnes, men lagres ikke;
- kosthensyn er allowlistet og aggregert;
- fritekst om helse eller private forhold skal ikke registreres;
- AI får ikke full ansattliste;
- audit-logg skal være teknisk og minimal.

### 18.2 Informasjon til ansatte

Prosjektet inneholder tekstforslag til ansatte om at verktøyet lagrer navn, fødselsdag, startdato og eventuelle praktiske kosthensyn. Teksten presiserer at fødselsår er valgfritt og at ansatte kan be om deaktivering, korrigering eller sletting.

### 18.3 Juridisk status

Dokumentasjonen er et godt utgangspunkt, men er ikke juridisk rådgivning. Før ekte produksjonsbruk bør virksomheten avklare:

- behandlingsgrunnlag;
- informasjonsplikt;
- databehandleravtaler;
- retention-vinduer;
- tilgangsstyring;
- rutine for innsyn, retting og sletting;
- om kosthensyn håndteres som praktisk matpreferanse og ikke helseopplysning;
- DPIA-behov.

## 19. Sikkerhet

Sentrale sikkerhetsgrep:

- produksjonsmodus krever Supabase-innlogging;
- demo og produksjon er separert;
- service-role key skal bare være server-side;
- storage-API krever Bearer-token;
- server avleder organisasjon fra medlemskap;
- RLS i Supabase;
- validering av input;
- sensitive felter avvises;
- hemmeligheter skal ikke ha `VITE_`-prefiks;
- bundle secret scan finnes som script;
- cron-endepunkt krever `CRON_SECRET`;
- audit og sendt-logg er minimale.

Gjenstående produksjonssikkerhet:

- robust rate limiting;
- sikkerhetsheaders;
- overvåkning og alarmer;
- nøkkelrotasjon;
- backup/restore;
- innsyn-/sletteflyt;
- hendelseshåndtering;
- full live RLS-test med to organisasjoner.

## 20. Konfigurasjon og miljøvariabler

Klient/public:

- `VITE_APP_MODE`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_STORAGE_API_URL`
- eventuelt `VITE_ORGANIZATION_ID` for demo/test

Server/private:

- `PORT`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CRON_SECRET`
- `EMAIL_PROVIDER`
- `RESEND_API_KEY`
- `FROM_EMAIL`
- `GEMINI_API_KEY`
- eventuelt `HMR_PORT`

Regel: `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `GEMINI_API_KEY` og `CRON_SECRET` skal aldri eksponeres med `VITE_`-prefiks.

## 21. Testing og kvalitet

Prosjektet har Vitest-tester for flere viktige områder:

- personvernfilter for AI-payloads;
- leap year og 29. februar;
- aldersvisning og milepælsbursdager;
- reminder-offsets og deduplisering;
- demo-/produksjonsmodus;
- storage providers;
- databaseadapter og organisasjonsscope;
- Supabase RLS-struktur;
- inputvalidering;
- rate limiting;
- e-postbygging;
- auth;
- dashboardvisning av egendefinerte merkedager.

`CHANGELOG.md` dokumenterer en tidligere verifisering med `tsc`, build og 111 tester. Denne rapporten kartlegger kode og dokumentasjon; den erstatter ikke en ny live test eller release-verifisering.

## 22. Deploy og drift

`docs/DEPLOYMENT.md` beskriver privat deployoppsett. Anbefalt privat testoppsett:

- samme origin for frontend og API;
- Supabase Auth og DB;
- server-side service-role;
- beskyttet cron-jobb;
- Resend først etter domeneverifisering;
- Gemini kun server-side;
- manuell live-verifikasjon før ekte data.

Minimum før pilot med ekte data:

1. Kjør Supabase-migrasjoner i riktig rekkefølge.
2. Kjør strukturverifikasjon.
3. Opprett testbruker og organisasjon.
4. Test innlogging.
5. Test storage-API med Bearer-token.
6. Test RLS med to organisasjoner.
7. Test varslingsjobb med `CRON_SECRET`.
8. Test at hemmeligheter ikke ligger i frontend-bundle.
9. Test e-postsending med Resend i kontrollert miljø.
10. Avklar backup, retention og juridisk dokumentasjon.

## 23. Dokumentasjon i repoet

Eksisterende dokumenter:

- `README.md`: prosjektstatus, moduser og sikkerhetsgrenser.
- `CHANGELOG.md`: forbedringsrunder, design- og produktflytendringer.
- `docs/DATA_INVENTORY.md`: dataoversikt.
- `docs/DEPLOYMENT.md`: deployoppsett.
- `docs/EMPLOYEE_INFORMATION_TEXT.md`: tekst til ansatte.
- `docs/GDPR_BIRTHDAY_AGE_ASSESSMENT.md`: vurdering av fødselsår/alder.
- `docs/MANUAL_TEST_PLAN.md`: manuell testplan.
- `docs/PRIVACY_NOTES.md`: tekniske personvernsnotater.
- `docs/PRODUCTION_READINESS.md`: hva som er klart og ikke klart.
- `docs/RETENTION_POLICY.md`: sletting/retention.
- `docs/SUPABASE_AFTER_SETUP_TEST.md`: test etter Supabase-oppsett.
- `docs/SUPABASE_LIVE_TEST.md`: live testoppskrift.
- `docs/VISUAL_TEST_CHECKLIST.md`: visuell test.

## 24. Roadmap og anbefalte neste steg

### 24.1 Før ekstern presentasjon

- Endre HTML-tittel fra `My Google AI Studio App` til `Ivaretatt`.
- Fiks tegnkoding i `metadata.json`.
- Lag én kort “demo script”-side for presentasjoner.
- Ta 3–5 skjermbilder av hovedflytene.
- Skriv en enkel personvernforklaring i mindre juridisk språk.

### 24.2 Før privat pilot

- Fullfør live Supabase-verifisering.
- Kjør RLS-test med to organisasjoner.
- Verifiser Resend-domene.
- Test cron mot ekte testdata.
- Dokumenter backup/restore.
- Avklar retention-vinduer.
- Lag rutine for innsyn/retting/sletting.
- Sett opp enkel overvåkning.

### 24.3 Før offentlig produksjon

- Robust rate limiting.
- Observability, alarmer og feilsporing.
- Nøkkelrotasjon.
- Rollemodell for flere ledere/HR.
- Databehandleravtaler.
- Tilgjengelighetstest.
- Mer komplett design system.
- Automatisert ende-til-ende-test.
- Eventuell integrasjon med kalender/HR/Slack/Teams.

## 25. Risikoer

| Risiko | Hvorfor det betyr noe | Tiltak |
|---|---|---|
| Kosthensyn kan tolkes som helseopplysninger | Kan utløse strengere personvernkrav | Hold allowlist, unngå diagnose/forklaring, vis aggregerte tall |
| Fødselsår/alder er sensitivt i praksis | Alder kan være persondata med sosial betydning | Valgfritt fødselsår, dobbel opt-in, alder ikke lagret |
| Feil organisasjonstilgang | Alvorlig datalekkasje | Bearer-token, serveravledet org, RLS, live kryssorg-test |
| AI kan få for mye data | Persondata kan forlate systemet | Allowlist payloads, ingen fritekst, ingen fødselsår, ingen full liste |
| E-post kan sende feil/mye info | E-post er lett å videresende | Minimal ledermail, teknisk dedupe, test Resend før bruk |
| Demo-data kan forveksles med prod | Kan gi falsk trygghet | Tydelig mode banner og ingen demoansatte i prod |
| Manglende drift/backup | Datatap eller dårlig hendelseshåndtering | Backup/restore-rutine før ekte pilot |

## 26. Demo-script for mennesker

En god presentasjon kan følge denne rekkefølgen:

1. Åpne dashboardet og forklar: “Dette er lederens morgenoversikt.”
2. Vis en kommende bursdag eller merkedag.
3. Pek på statusmerker som rund dag/viktig bursdag.
4. Åpne handlingmodalen.
5. Vis kakebestilling og anonymisert kostoversikt.
6. Vis at egne notater ikke sendes til AI.
7. Generer en hilsen eller bestillingstekst.
8. Marker hendelsen som håndtert.
9. Gå til Ansatte og vis at fødselsår er valgfritt.
10. Gå til Innstillinger og forklar aldersvisning.
11. Vis personvern-/GDPR-tekst.
12. Avslutt med Supabase/produksjonsstatus: “Pilotklar, men ikke offentlig produksjon før live-sjekkene er gjennomført.”

## 27. AI-brief: copy/paste til Claude, ChatGPT eller annen AI

Bruk denne blokken når du vil gi en AI presis kontekst om prosjektet:

```text
Prosjekt: Ivaretatt
Type: React/TypeScript/Express/Supabase-app for ledere som vil huske og følge opp ansattes merkedager.
Primærbruker: leder/HR/teamansvarlig.
Formål: bursdager, arbeidsjubileer og egendefinerte merkedager med varsler, praktisk planlegging, anonymiserte kosthensyn og AI-støttede tekstutkast.

Stack:
- React 19, TypeScript, Vite 6
- Express server
- Supabase Auth + DB + RLS
- Tailwind CSS via src/index.css theme tokens
- Vitest
- Google GenAI/Gemini via server
- Resend for e-post når konfigurert

Viktige filer:
- src/App.tsx: hovedstate, navigasjon og handlinger
- src/types.ts: domenemodell
- src/utils/db.ts: eventgenerering, demo-data, AI-payloads og personvernfiltre
- src/utils/birthdayPrivacy.ts: valgfritt fødselsår, alder og milepælsbursdager
- src/components/Dashboard.tsx: hovedoversikt
- src/components/Milestones.tsx: merkedager
- src/components/EmployeeList.tsx: ansatte
- src/components/ActionModal.tsx: hilsen/kake/blomster-flyt
- src/components/Settings.tsx: organisasjon, personvern og varsler
- src/storage/*: demo/localStorage og production storage API
- src/auth/*: Supabase Auth
- server.ts: API-ruter
- server/auth.ts: Bearer-token og medlemskapssjekk
- server/reminderService.ts: varslingsorkestrering
- server/supabaseStorageRepository.ts: Supabase storage
- server/supabaseReminderRepository.ts: Supabase reminders
- server/validation.ts: inputvalidering og sensitive felt
- supabase/migrations/*: schema, RLS, fødselsår/alder, retention

Produktregler:
- Standard varselintervaller: 14, 7, 1 og 0 dager før.
- Demo-modus bruker fiktive data og localStorage.
- Produksjon krever Supabase Auth og serverbasert storage API.
- Organization scope skal avledes på server fra aktivt medlemskap.
- Service-role key skal aldri eksponeres i frontend.

Personvernregler:
- Ikke send full ansattliste til AI eller e-post.
- Ikke send fødselsår til AI/e-post/audit.
- Alder lagres ikke, den beregnes runtime.
- Alder vises bare når både org-innstilling og ansattinnstilling tillater det.
- Kosthensyn skal være allowlistet og aggregert, aldri navn koblet til behov.
- Ikke lagre diagnoser, helseforklaringer eller private forhold.
- Audit-logg skal være minimal teknisk metadata.
- Custom milestone-fritekst skal ikke sendes til AI.

Visuell retning:
- Varm, rolig, menneskelig lederapp.
- Bakgrunn #FAF7F1, tekst #221F1A, dempet fjordgrønn/indigo rundt #357E72.
- Inter som brødtekst, Fraunces som display, JetBrains Mono for teknisk.
- Myke kort, avrundede flater, mindre teknisk støy, tydelige men rolige statusbadges.

Status:
- Privat test-/pilotklar grunnmur.
- Ikke offentlig produksjonsklar før live Supabase/RLS/e-post/backup/overvåkning/juridiske avklaringer er fullført.

Kjente forbedringspunkter:
- index.html-tittel er fortsatt generisk.
- metadata.json har tegnkodingsproblemer.
- Designsystemet bør formaliseres videre.
- Drift, backup, rate limiting og observability må styrkes før offentlig produksjon.
```

## 28. Kort konklusjon

Ivaretatt er ikke bare en kalender for bursdager. Den er et forsøk på å gjøre en liten, men følelsesmessig viktig lederoppgave mer forutsigbar, mindre stressende og mer personvernvennlig.

Det sterkeste ved appen er kombinasjonen av:

- praktisk merkedagsflyt;
- tydelige personverngrenser;
- varm og rolig visuell retning;
- Supabase-basert produksjonsgrunnmur;
- testdekning rundt de farlige grensene.

Den viktigste anbefalingen videre er å holde fast i dette prinsippet: Ivaretatt skal gjøre det lett å vise omtanke uten å samle inn eller spre unødvendig informasjon om mennesker.
