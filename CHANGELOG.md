# Endringslogg — Ivaretatt forbedringsrunde

Samlet oversikt over kode-endringene gjort i Fase A (rydding), Fase B (grafisk profil) og Fase D (produktflyt). Se `Ivaretatt-analyse-og-forbedringsplan.md` og `Fase-A-implementeringsplan.md` for kontekst.

Alle steg er verifisert underveis med `tsc --noEmit` (0 feil), `npx vite build` (grønt) og `npm test` (16 filer / 111 tester). Appen er fortsatt en pre-produksjonsapp og er **ikke** kalt produksjonsklar.

---

## Fase A — rydding

**Konkrete feilrettinger**
- Kosthensyn vises nå med norske etiketter via `FoodPreferenceLabels` i stedet for rå enum-nøkler (`glutenFree` → «Glutenfritt»). Filer: `Dashboard.tsx`, `FoodOverview.tsx`, `EmployeeList.tsx`, `ActionModal.tsx`.
- Rettet tegnkoding (æøå-mojibake) i `App.tsx` (CSV-fødselsår-feil) og `server.ts` (kake-fallback).
- Rettet skrivefeil «oppfølgninger» → «oppfølginger» (`App.tsx`, `Dashboard.tsx`).
- Fjernet etterliggende NUL-byte i `App.tsx` og `server.ts` som gjorde at `tsc`/`npm run lint` feilet. Lint er nå ren.

**A1 — Simulert dato til teknisk visning:** datovelgeren vises kun når `developerMode` er på; «Ny merkedag» forblir synlig. `Dashboard.tsx`, `App.tsx`.
**A2 — Diskret modus-banner:** vises kun i demo eller teknisk visning; ikke lenger permanent fullbredde-banner i produksjon. `App.tsx`.
**A3 — Lederpilot ut av hovednav:** vises kun i teknisk visning (som Aktivitetslogg); fører tilbake til Oversikt når teknisk visning slås av. `App.tsx`.
**A4 — Diagnostikk til teknisk visning:** statustabellen (Appmodus/Lagring/Auth/Database/Organisasjon/E-post/Varslingsendepunkt) vises kun i teknisk visning; varslingssjekk-knapp + e-postfelt beholdt synlig. `Settings.tsx`.
**A5 — Én diskret personvern-melding:** ny `PrivacyNotice.tsx`-komponent (første byggekloss mot designsystemet). Fjernet «GDPR-trygt»-merket, «God lederpraksis»/HR-vibe-boksen (rødt hjerte) og «Personvernvennlig Informasjonsarkitektur». Ryddet ubrukte ikon-importer.
**A6 — Mykere mikrocopy:** bl.a. «Omsorgsfull ledelse» → «Husk de som betyr noe», «Oppfølginger nå» → «Å følge opp nå», «Fullførte feiringer/Godt ivaretatt kultur!» → «Fullført/Fint jobbet», «Aggregert kosthensyn» → «Kosthensyn på kontoret», «Alvorlig reaksjon mulig» → «Viktig å ta hensyn til», knapper «Ikke marker/Marker som håndtert» → «Hopp over/Ferdig».
**A7 — Tomtilstander og feil:** vennligere tom «Kommende merkedager»; lagringsfeil vises som menneskelig melding for leder (teknisk detalj kun i teknisk visning); konfigurasjonsfeil (env-variabelnavn) kun i teknisk visning.

---

## Fase B — grafisk profil (tokens-først, i `src/index.css`)

- **Ny palett** ved å redefinere fargeskalaene appen allerede bruker, uten å endre komponentfilene: `slate` → varme nøytraler (Lin/Papir/Tåke/Blekk), `indigo` → Fjord (dempet blågrønn), `amber` → varm sand/rav, `emerald` → Mose, `red` → Tegl, `pink` → Terrakotta, `rose`/`yellow` dempet. Det røde logo-hjertet er nå dempet terrakotta.
- **Typografi:** display-font byttet til **Fraunces** (varm, moden serif); Inter beholdt som brødtekst; justerte tall (tabular-nums). Body-bakgrunn/tekst varmet opp.
- **Mykere skygger:** skygge-tokens redefinert til varme, lav-opasitets verdier (tonet med Blekk, ikke ren svart).
- **Roligere rytme:** fjernet `uppercase` + vid bokstavavstand og dekorative stablede `ring-1`-rammer (44 forekomster) på tvers av komponentene. Fokus-ringer på inputfelt beholdt.

---

## Fase D — produktflyt

- **«Merkedager» som eget sted:** ny `Milestones.tsx`-visning + nav-fane (mellom Oversikt og Ansatte) som samler kommende merkedager, administrasjon av egendefinerte merkedager, og en «Markert»-historikk. Administrasjon flyttet ut av Innstillinger (som nå har «Dataeksport»).
- **Én «egen dato»:** fjernet det dupliserte inngangspunktet i ansattskjemaet (felt + badge for per-ansatt årlig merkedag). Egne datoer opprettes nå kun via «Ny merkedag». Datamodell/generering beholdt for bakoverkomp.
- **Egne innspill flettes inn:** notatfeltet for kake/blomster (tidligere en blindvei) legges nå til nederst i den genererte, redigerbare bestillingsteksten — lokalt, aldri sendt til AI (personvern bevart). Felt omdøpt til «Egne innspill til bakeren/blomsterbutikken» og hjelpetekst oppdatert.
- **Roligere ActionModal:** vanlig skrift i stedet for `font-mono` på resultatfelt og type-pille; fjernet «Kun simulering»-merker; «(Simulert forslag)» → «(eksempler)»; AI-merking forenklet til «laget med AI» / «ferdig mal».
- **Førstegangsopplevelse:** ny rolig «kom i gang»-visning på Oversikt når appen er tom (ingen ansatte og ingen merkedager): to steg (legg til folk → Ansatte, legg til merkedag) + personvern-linje. En populert app er uendret.
- **Kosthensyn:** beholdt som egen fane (ryddet for HR-/GDPR-preg i A5/A6).

Resulterende navigasjon for leder: **Oversikt · Merkedager · Ansatte · Kosthensyn · Innstillinger** (Lederpilot og Aktivitetslogg ligger i teknisk visning).

---

## Fase C — designsystem (pågår)

- Ny `src/components/ui/`-mappe med gjenbrukbare primitiver: **`Button`** (primary/secondary/quiet/danger, str. sm/md, radius 12px per profilen) og **`StatusBadge`** (neutral/info/success/warning/accent).
- Tatt i bruk i Dashboard, Milestones, CustomMilestoneModal, Settings, AuditLogs og EmployeeList (alle 9 rene primary/secondary/danger-knapper). Visuelt likt, men nå styrt ett sted.
- ActionModal sine handlingsknapper er bevisst fargekodet per handling (kake/blomster/hilsen/ferdig) og er derfor latt stå inline.
- Strukturelle primitiver lagt til og tatt i bruk: `Card`, `PageHeader`, `EmptyState`, `FormField`, `ModalShell`. Adoptert i Milestones (header + tom-tilstand), Dashboard (tom-tilstand), EmployeeList (tom-tilstand), CustomMilestoneModal (ModalShell) og Settings (FormField i virksomhetsskjemaet).
- **Fase C fullført:** `FormField` tatt i bruk for alle 14 enkeltfeltene i EmployeeLists legg-til- og rediger-skjemaer (navn, e-post, fødselsdag/-måned/-år, startdato) — visuelt identisk, men nå styrt av designsystemet. ActionModals handlingsfelt er bevisst latt inline (fargekodet per handling, som handlingsknappene). Verifisert: tsc 0, 124 tester, bygg grønt.

## Fase E-prep — kodehygiene

- Pakkenavn `react-example` → `ivaretatt` (package.json + lockfile i synk).
- Fjernet dødt `(emp as any).celebrationEnabled`-sjekk (3 steder i `utils/db.ts`) — feltet finnes ikke på `Employee`; forenklet til reell `wantsMarking`-betingelse (uendret oppførsel, dekket av tester).
- Fjernet ubrukte importer i `ActionModal` (`privacyFilterForAI`, `getAggregatedFoodPreferences`). `privacyFilterForAI` beholdes i `db.ts` siden de innebygde systemtestene bruker den.
- Merknad: `motion` er en ubrukt avhengighet; fjern lokalt med `npm uninstall motion` (så oppdateres lockfilen riktig).
- **Supabase-gjennomgang (Fase E):** verifisert at skjema, RLS-policyer, auth-flyt (`server/auth.ts`) og storage-/reminder-repoene henger sammen og er konsistente. Eneste reelle hull var manglende retention-implementering (kun policy-utkast fantes) — lagt til i `supabase/migrations/004_retention_and_indexes.sql` (retention-funksjoner + hjelpeindekser), og koblet inn i oppsett-docene. Må kjøres/verifiseres mot live Supabase.

## Fase G — handling og gjennomføring (pågår)

Basert på `Vurdering-av-forslag.md`. Bygges trinnvis, verifisert.

- **Kalender (.ics):** ny `utils/calendar.ts` (`eventsToICS` + `downloadEventsICS`, årlig gjentakelse for bursdag/jubileum) og «Last ned kalender»-knapp på Merkedager. Ren klientfunksjon — virker i både demo og produksjon. Dekket av `calendar.test.ts` (3 tester).
- **Sjekkliste per markering:** ny `EventChecklist` (hilsen / kake-mat / kosthensyn / blomster + valgfritt «ansvarlig») vises i ActionModal. Lagres som `eventChecklists` i tilstanden — virker umiddelbart i demo. For produksjon: migrasjon `005_action_checklist.sql` legger til `action_tasks.checklist` (jsonb), og repoet lagrer/leser den via en samlet oppdatering per hendelse. Sjekkliste-rader uten handling fryser ikke beregnet status (egen test). Kun strukturerte avkrysninger + et ansvarlig-navn lagres — ingen sensitive notater (samme feltnavn-sperre serverside).
- **Dagens lederhandling:** én rolig blokk øverst på Oversikt som løfter fram den viktigste markeringen akkurat nå (med «Følg opp»-knapp), eller «Ingenting haster i dag» med neste merkedag på lista. Ren avledet visning fra eksisterende hendelser — ingen datamodell-endring.
- **Personvernside:** ny rolig «Personvern»-fane (`PrivacyPage.tsx`) som forklarer hva appen lagrer, hva den ikke lagrer (diagnoser/helse/notater avvises automatisk), at alder regnes ut ved kjøretid og aldri lagres, hva som sendes til AI (bare antall + fornavn/tone, aldri hele lista), hvordan sjekklister og leverandørnotater håndteres, og de foreslåtte oppbevaringsvinduene (må bekreftes av behandlingsansvarlig). Ny side + nav-fane, ingen migrasjon.
- **Ferdige hilsen-maler:** tre maler (Varm / Kort og enkel / Takk for innsatsen) i hilsen-fanen som fylles inn lokalt med navn og type — helt uten AI-kall. Merkes som «ferdig mal». Reduserer både friksjon og tokenbruk. (Confirmation-/«ferdig»-fanen ble gjenoppbygd etter at et skrive-steg kuttet filen; verifisert med bygg + tester.)
- **Firmastemme:** bedriften kan sette en fast standardtone i Innstillinger som forhåndsvelges når leder lager en hilsen. Delt toneliste (`GREETING_TONES`) brukes både i Innstillinger og hilsen-fanen. Lagres i demo via tilstanden; i produksjon via migrasjon `006` (`organizations.default_greeting_tone`) + repo-mapping.
- **Månedsoppsummering:** ny ren util `summarizeActivity` (ivaretatt / kommer de neste 30 dagene / venter nå) + et rolig «Slik ligger du an»-kort øverst på Merkedager. Avledet fra hendelsene, ingen migrasjon. Dekket av `activitySummary.test.ts` (3 tester).
- **Guidet onboarding:** ny `OnboardingChecklist`-komponent — en progresjons-bevisst «Kom i gang»-sjekkliste (ansatte → merkedag → firmastemme) som viser ett neste-steg om gangen og skjuler seg selv når alt er klart. Vises på Oversikt ved delvis oppsett. Dekket av `OnboardingChecklist.test.tsx` (3 tester).
- **Fase G er komplett.** Gjenstår på sikt (Fase H / Team-nivå): delegering/roller. Bevisst utelatt: poeng/sosial feed.

## Pilot-klargjøring — Steg 1 (røde stoppere)

Basert på `Plan-for-pilot-og-produksjon.md`. Verifisert med `tsc` (0 feil) og 122 tester.

- **H2 — sjekkliste-lagring fikset:** `stripTransientAndUnsafeFields` tok ikke med `eventChecklists`, så avkrysninger ble strippet bort før produksjonslagring. Nå tas feltet med, sanitert (kun avkrysninger som er på, `assignedTo` klippet til 160 tegn). Ny test beviser at det overlever strippingen.
- **H1 — scan:secrets:** fjernet det eksakte variabelnavnet `GEMINI_API_KEY` fra en UI-tekst i Innstillinger (ble bakt inn i frontend-bundlen). Fersk frontend-bygg er nå rent (0 treff); release-gaten blir grønn etter et nytt `npm run build` lokalt.
- **H3 — auth på AI-endepunkter:** `/api/generate-greeting|cake-order|flower-order` krever nå innlogget Supabase-session i produksjon (ny `requireAiAuth`), mens demo står åpent. Rate-limiting beholdt i begge moduser.
- **Byggehygiene:** `tsconfig.json` ekskluderer nå `dist`/`node_modules`, så `tsc`/lint ikke feiler på bundlede byggeartefakter (`dist/server.cjs`).
- **H4 — RLS-verifiseringsscript:** `supabase/manual_setup/verify_rls.sql` simulerer ekte brukere (sett `role` + `request.jwt.claims`) og hardfeiler ved kryss-tilgang: bruker A ser ikke org B, kan ikke skrive til org B, bruker uten org og anon ser 0 rader. Lager en midlertidig org B og ruller alt tilbake. Du kjører den mot din Supabase.
- **M1/M2 — oppsett-SQL ajour:** 005/006 lagt inn i `ALL_SQL_IN_ORDER.sql`, og `verify_structure.sql` (+ den innbygde kopien) sjekker nå `action_tasks.checklist` og `organizations.default_greeting_tone`.
- **L5 — reell dato-validering:** API godtar ikke lenger umulige datoer (f.eks. 31. februar) for fødselsdag eller egendefinerte merkedager. Nye tester.
- **L3 — Windows-vennlig opprydding:** `npm run clean` bruker nå `scripts/clean.mjs` (Node `rmSync`) i stedet for `rm -rf`.
- **M8 — Git initialisert:** repoet er opprettet lokalt på Windows (commit `42660e0`, rent arbeidsområde; `.env`/`node_modules`/`dist` bekreftet ignorert). Driftsmerknad: Git må kjøres **nativt på Windows**, ikke via Cowork-mounten — mounten korrumperer Gits interne filer (NUL-byte) og låser dem. Samme mount-begrensning forklarer hvorfor `dist` ikke kan slettes fra sandkassen, og enkelte filkutt tidligere i økten.
- Verifisert: `tsc` 0 feil, 124 tester. Gjenstår mot pilot: **H4-kjøring** (du), og **M6** (Resend/Gemini-nøkler → live-test).
- **H4 verifisert:** du kjørte `verify_rls.sql` i Supabase — RLS-isolasjon bestått. Pilot-portens sikkerhetskrav er innfridd.
- **M3 — secret-scan laster `.env`:** `scan-secrets` leter nå etter de faktiske nøkkelverdiene (fra både `process.env` og `.env`) i frontend-bundlen, ikke bare variabelnavn.
- **L1 — chunk-splitting:** `vite.config.ts` splitter React, ikoner, Supabase og øvrige avhengigheter i egne chunks. Hoved-app-chunken falt fra ~606 kB til ~175 kB (gzip ~43 kB), og «larger than 500 kB»-advarselen er borte.
- **M7 — drift-runbook:** `Drift-runbook.md` lagt til (miljøvariabler, release-sjekkliste, backup/restore, retention, overvåkning/helse, nøkkelrotasjon, hendelseshåndtering, kjente begrensninger, avtaler/ansvar).
- Gjenstår mot produksjon: M4 (concurrency — eget steg, rører App.tsx), M5 (distribuert rate-limiting), L2 (`npm uninstall motion`). Mot pilot: M6 (Resend/Gemini → live-test, venter på dine nøkler).

## Codex-forbedringer — AI-providerlag, kostnadskontroll og leverandørforespørsel

Gjort med Codex; funnet og ført inn her via git-diff. Verifisert: `tsc` 0 feil, **137 tester grønne** (opp fra 124; nye test-filer for AI-laget og leverandørforespørsel). Lå i arbeidsområdet (uncommitet) da dette ble skrevet.

- **AI-providerlag (`server/ai/`):** ny abstraksjon som støtter flere leverandører — Gemini, OpenAI, Anthropic — pluss en `mock`/fallback. Velges med `AI_PROVIDER` (standard `mock`). AI-logikken er flyttet ut av `server.ts` (krympet ~199 linjer) til `server/ai/aiClient.ts` (`createAiService`), med typer i `server/ai/types.ts` og leverandører i `server/ai/providers/`. Uten server-side nøkkel brukes fortsatt trygge norske standardmaler.
- **AI-kostnadskontroll (`server/ai/aiUsage.ts`):** per-organisasjon bruksgrenser `AI_DAILY_ORG_LIMIT` (20) og `AI_MONTHLY_ORG_LIMIT` (100) med token-estimering. In-memory per instans foreløpig (må til delt lager før bred produksjon). Dokumentert i `docs/COST_CONTROL.md`. Dette er nettopp bruks-telleren/kostnadskontrollen vi diskuterte.
- **Leverandørforespørsel på e-post (`server/vendorInquiry.ts` + endepunkt `/api/vendor-inquiries/send`):** kake-/blomsterforespørsel kan nå sendes via Resend (status `sent` når konfigurert, ellers `simulated`). ActionModal har fått mottaker-e-post-felt + send-flyt med statusvisning. Del av M6 (live e-post).
- **Sikkerhet bevart:** H3-auten på AI-endepunktene overlevde refaktoreringen (`authenticateStorageRequest` i produksjon). `scan-secrets` utvidet med de nye nøkkelnavnene (OpenAI/Anthropic).
- **Dokumentasjon/konfig:** nye `docs/AI_PROVIDER.md` og `docs/COST_CONTROL.md`; `.env.example` oppdatert med `AI_PROVIDER`, `AI_MODEL`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `AI_MONTHLY_ORG_LIMIT`, `AI_DAILY_ORG_LIMIT` (AI Studio-referanser fjernet); README, `docs/DEPLOYMENT.md`, `docs/PRODUCTION_READINESS.md`, `docs/PRIVACY_NOTES.md` oppdatert.
- **Effekt på planen:** dette flytter **M6** langt fram (leverandør-e-post + AI-provider-oppsett) og lukker **AI-kostnadskontrollen** fra kostnadssamtalen. Live-test gjenstår med ekte Resend/AI-nøkler.

## Verifisering og merknader

- For å kjøre testene i Linux-miljøet ble plattform-binæret `@rollup/rollup-l