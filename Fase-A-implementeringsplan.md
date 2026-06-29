# Fase A — implementeringsplan (rydding)

*Konkret, fil-for-fil plan for Fase A i forbedringsplanen. Mål: fjerne teknisk/pilot-/compliance-lekkasje fra lederopplevelsen — uten redesign og uten nye funksjoner. Følger `Ivaretatt-analyse-og-forbedringsplan.md`.*

Regel for hele fasen: behold all personvern-**funksjonalitet**; endre bare presentasjon, plassering og tekst. Hold `npm run lint` (tsc) og `npm test` grønne. Bruk gjerne `npm run scan:secrets` før commit.

---

## Del 1 — Utført i denne runden (verifisert)

Disse trygge rettingene er allerede gjort og verifisert med `tsc --noEmit` (0 feil) og `npm test` (16 filer, 111 tester grønne):

| # | Endring | Filer |
|---|---|---|
| 1 | Kosthensyn vises nå med `FoodPreferenceLabels` (norske etiketter) i stedet for rå enum-nøkler. I `ActionModal` filtreres «Ønsker ikke matmarkering» ut av «trenger»-listen. | `Dashboard.tsx`, `FoodOverview.tsx`, `EmployeeList.tsx` (skjema-knapper × 2 + rad-merker), `ActionModal.tsx` |
| 2 | Rettet tegnkoding (æøå-mojibake). | `App.tsx` (CSV-fødselsår-feil), `server.ts` (kake-fallback) |
| 3 | Rettet skrivefeil «oppfølgninger» → «oppfølginger». | `App.tsx` (header), `Dashboard.tsx` (statistikk-kort) |
| 4 | **Bonus:** fjernet etterliggende NUL-byte på slutten av to filer som gjorde at `tsc`/`npm run lint` feilet før. Nå er lint ren. | `App.tsx`, `server.ts` |
| 5 | **A1:** «Simulert dato»-kontrollen vises nå kun i teknisk visning (`developerMode`); «Ny merkedag»-knappen forblir synlig for leder. | `App.tsx`, `Dashboard.tsx` |
| 6 | **A4:** diagnostikk-statustabellen (Appmodus/Lagring/Auth/Database/Organisasjon/E-post/Varslingsendepunkt) vises nå kun i teknisk visning; varslingssjekk-knapp + e-postfelt forblir synlig. | `Settings.tsx` |
| 7 | **A2:** modus-banneret vises nå kun i demo eller i teknisk visning — leder i produksjon møter ikke lenger et permanent banner (med «v0.9»). `storageError`-banneret er beholdt. | `App.tsx` |
| 8 | **A3:** «Lederpilot» er tatt ut av hovednavigasjonen og vises nå kun i teknisk visning (som «Aktivitetslogg»); ved avslått teknisk visning føres man tilbake til Oversikt. Komponenten er beholdt. | `App.tsx` |
| 9 | **A5:** ny gjenbrukbar `PrivacyNotice`-komponent (designsystem-forløper). Fjernet «GDPR-trygt»-merket, «God lederpraksis»/HR-vibe-boksen (rødt hjerte) og «Personvernvennlig Informasjonsarkitektur». Personvern nevnes nå diskret ett sted per flate. Ryddet ut nå ubrukte ikon-importer. | `PrivacyNotice.tsx` (ny), `Dashboard.tsx`, `FoodOverview.tsx`, `ActionModal.tsx` |
| 10 | **A6:** mykere mikrocopy — «Omsorgsfull ledelse» → «Husk de som betyr noe»; «oppfølginger på vent» → «å følge opp»; «Oppfølginger nå» → «Å følge opp nå»; «Fullførte feiringer»/«Godt ivaretatt kultur!» → «Fullført»/«Fint jobbet»; «Aggregert kosthensyn» → «Kosthensyn på kontoret»; «Alvorlig reaksjon mulig» → «Viktig å ta hensyn til»; knapper «Ikke marker»/«Marker som håndtert» → «Hopp over»/«Ferdig»; pilot-advarsler omformulert (uten «i denne piloten», pulsing fjernet); Settings-tips uten «GDPR-revisjonstester». | `App.tsx`, `Dashboard.tsx`, `FoodOverview.tsx`, `ActionModal.tsx`, `Settings.tsx` |
| 11 | **A7:** vennligere tom «Kommende merkedager»; `storageError`-banneret viser en vennlig melding for leder (teknisk detalj kun i teknisk visning); konfigurasjonsfeil (env-variabelnavn) vises nå kun i teknisk visning. | `App.tsx`, `Dashboard.tsx`, `Settings.tsx` |

> Merknad om verktøy: under redigeringen ble tre store filer (`Dashboard.tsx`, `EmployeeList.tsx`, `ActionModal.tsx`) kuttet i enden (manglende lukketagger). Dette ble oppdaget via `tsc`, gjenopprettet fra original struktur, og bekreftet med ren type-sjekk og grønne tester. Lærdom: kjør alltid `tsc`/`npm test` etter redigering av store filer.

> AI-modell: `gemini-3.5-flash` ble **ikke** endret. Den er en reell, gjeldende modell (mai 2026). Verifiser bare at eksakt identifikator og nøkkeltilgang stemmer (se Del 3).

---

## Del 2 — Gjenstående Fase A-arbeid (fil-for-fil)

Rekkefølgen er valgt så hvert steg er lite og testbart.

### A1 — Flytt «Simulert dato» til teknisk visning  ✓ UTFØRT

- **Mål:** fjerne test-kontrollen fra lederens hovedflate.
- **Filer:** `src/App.tsx` (sender i dag ikke `developerMode` til `Dashboard`), `src/components/Dashboard.tsx` (linjene ~115–144, simulert-dato-kortet).
- **Endring:** send `developerMode` som prop til `Dashboard`; vis dato-velgeren kun når `developerMode === true`. «Ny merkedag»-knappen beholdes synlig (den hører til lederflyten) — flytt den ut av simulert-dato-kortet om nødvendig.
- **Risiko:** lav. Ren betinget visning. Pass på at `onAddCustomMilestone` fortsatt er tilgjengelig uten dev-modus.
- **Test:** med `developerMode=false` vises ingen datovelger; med `true` vises den; `tsc` + `npm test` grønt.

### A2 — Gjør modus-banneret diskret  ✓ UTFØRT

- **Mål:** leder i produksjon skal ikke møte et permanent fullbredde-banner.
- **Filer:** `src/App.tsx` (linjene ~529–542).
- **Endring:** vis det fulle banneret kun i demo. I produksjon: enten ingen banner, eller en liten, rolig indikator som bare vises i teknisk visning.
- **Risiko:** lav. Behold `storageError`-banneret (linje ~544) — det er nyttig.
- **Test:** demo viser banner; produksjon (uten dev-modus) viser ikke fullbredde-banner.

### A3 — Ta «Lederpilot» ut av hovednavigasjonen  ✓ UTFØRT

- **Mål:** internt evalueringsverktøy skal ikke være en lederfunksjon.
- **Filer:** `src/App.tsx` (nav-knapp ~606–618 og `activeTab === "pilot"`-blokken ~748–752). `PilotEvaluation.tsx` beholdes.
- **Endring:** vis «Lederpilot»-fanen kun når `developerMode === true` (samme mønster som «Aktivitetslogg»). Behold ruten/komponenten — bare skjul den fra standard nav.
- **Risiko:** lav.
- **Test:** uten dev-modus finnes ikke pilot-fanen; med dev-modus gjør den det.

### A4 — Samle drift/diagnostikk i teknisk visning  ✓ UTFØRT (statustabell)

- **Mål:** statustabeller og systemtester skal ikke ligge på en vanlig lederflate.
- **Filer:** `src/components/Settings.tsx` (Ledervarsler-kortet ~315–352 viser i dag teknisk statustabell uten dev-modus; AI/Server/Systemtest-kortene ~354–460 er allerede bak `developerMode`).
- **Endring:** flytt selve statustabellen (Appmodus, Lagring, Auth, Database, Organisasjon, E-post, Varslingsendepunkt) bak `developerMode`. Behold den enkle «kjør varslingssjekk»-knappen + e-postfeltet synlig for leder; flytt detaljene til teknisk visning.
- **Risiko:** middels (Settings er stor). Endre kun synlighet, ikke logikk.
- **Test:** uten dev-modus ser leder en ren innstillingsside; med dev-modus vises full diagnostikk.

### A5 — Én diskret personvern-melding  ✓ UTFØRT

- **Mål:** erstatte spredte GDPR-/«HR Vibe»-bokser med én rolig komponent.
- **Filer:** `Dashboard.tsx` («Personvern»-boks ~454–460 og «HR Vibe Box» ~463–472), `FoodOverview.tsx` («GDPR-trygt» ~71–73 og «Personvernvennlig Informasjonsarkitektur» ~157–166), `ActionModal.tsx` (personvern-linjer ~325–328, 359–361).
- **Endring:** lag en liten gjenbrukbar `PrivacyNotice` (forløper til designsystemet) og bruk den ett sted per flate der det faktisk trengs. Fjern «GDPR-trygt»-merket og «HR Vibe»-boksen.
- **Risiko:** lav–middels. Ikke fjern personvern-*atferd*, bare den ropende presentasjonen.
- **Test:** ingen «GDPR-trygt»/«Personvernvennlig Informasjonsarkitektur» på lederflater; personvern nevnes diskret der relevant.

### A6 — Mykere mikrocopy  ✓ UTFØRT

- **Mål:** mindre teknisk, varmere og roligere språk.
- **Filer:** `Dashboard.tsx`, `App.tsx`, `ActionModal.tsx`, `FoodOverview.tsx`, `Settings.tsx` — se mikrocopy-tabellen i analysedokumentet (del 5).
- **Endring:** bytt bl.a. «Fullførte feiringer»/«Godt ivaretatt kultur!», «Aggregert kosthensyn», severity-språk for kosthensyn, og «Ingen ekte bestilling sendes i denne piloten» (sistnevnte kun i teknisk visning).
- **Risiko:** lav (ren tekst).
- **Test:** visuell gjennomgang; ingen «pilot»-formuleringer på lederflater.

### A7 — Bedre tomtilstander og leder-vennlige feilmeldinger  ✓ UTFØRT

- **Mål:** ro og veiledning i tomme lister; menneskelige feilmeldinger.
- **Filer:** `Dashboard.tsx` (tom «Kommende merkedager» ~323–324), `EmployeeList.tsx` (tom liste ~768–772), `App.tsx`/`Settings.tsx` (feiltekster som lekker `storageError`/miljøvariabelnavn til leder).
- **Endring:** vennligere tom-tekster; oversett tekniske feil til menneskelig språk på lederflater, hold tekniske detaljer i teknisk visning.
- **Risiko:** lav.
- **Test:** tomme tilstander leser rolig; ingen rå API-/miljøfeil på lederflater.

---

## Del 3 — Verifiseringssteg (ikke kode, men gjør i Fase A)

- **AI-oppsett:** bekreft at `gemini-3.5-flash` (3 steder i `server.ts`) er korrekt gjeldende API-identifikator og at nøkkelen/tieren har tilgang. Test ett ekte AI-kall (med nøkkel satt) og bekreft at kilde ikke er «fallback». Ikke nedgrader til Gemini 2.0 (avviklet 1. juni 2026).

---

## Del 4 — Ferdig-kriterier for Fase A

- Leder i (simulert) produksjon uten teknisk visning ser: ingen simulert dato, ingen fullbredde modus-banner, ingen Lederpilot-fane, ingen statustabeller/systemtester, ingen v0.9-/GDPR-merker.
- Kosthensyn vises overalt med norske etiketter. *(gjort)*
- Ingen tegnkodingsfeil eller «oppfølgninger». *(gjort)*
- `npm run lint`, `npm test` og `npm run scan:secrets` er grønne.
- Ingen nye funksjoner, ingen fargeredesign (det kommer i Fase B), appen er ikke kalt produksjonsklar.

---

## Del 5 — Hva som IKKE gjøres i Fase A

- Ingen ny grafisk profil/farger/typografi (Fase B).
- Ingen komponentuttrekk/tokens (Fase C) — bortsett fra en liten `PrivacyNotice` som naturlig forløper.
- Ingen endring i datamodell, lagring eller Supabase.
- Ingen ekte ansatte.
