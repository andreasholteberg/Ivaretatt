# Ivaretatt — analyse og forbedringsplan

*Senior produktdesign, UX, frontend-arkitektur, visuell profil og personvern-rådgivning. Basert på faktisk gjennomgang av kildekoden i prosjektet (v0.9), ikke markedsføring. Ingen kode er endret som del av dette dokumentet.*

Gjennomgått: hele `src/`, `server.ts`, `server/`, `supabase/`, `docs/` og konfigurasjon. Ca. 9 700 linjer TypeScript/TSX fordelt på 16 testfiler og 11 dokumenter.

---

## 1. Kort sammendrag

Ivaretatt er allerede et **gjennomtenkt og personvern-modent** lite system. Datamodellen, demo/produksjon-skillet, autentiseringen og dokumentasjonen holder uvanlig høyt nivå for en pre-produksjonsapp. Det tekniske fundamentet er ikke problemet.

Problemet er at **produktet ikke ser ut som det det vil være.** Intensjonen er «en rolig lederassistent som hjelper deg å huske det menneskelige». Det appen *signaliserer* i dag er nærmere et HR-/compliance-verktøy: rødt fylt hjerte, «Omsorgsfull ledelse», GDPR-merker på lederflater, allergi-alvorlighetsgrader med røde varseltrekanter, en simulert-dato-velger midt på dashbordet, en «Lederpilot»-fane med prisspørsmål, og versjonsmerker spredt utover. Det er for mange valg, for mye teknisk språk, og for mange farger.

I tillegg finnes noen **konkrete, lavthengende feil** som trekker ned inntrykket umiddelbart: kosthensyn vises med rå engelske nøkler (`glutenFree` i stedet for «Glutenfritt») over hele appen, AI-oppsettet (`gemini-3.5-flash`) bør verifiseres — modellen er reell og gjeldende (lansert mai 2026), men hvis eksakt API-identifikator eller nøkkeltilgang ikke stemmer, faller AI stille tilbake til maler — og det finnes tegnkodingsfeil (`FÃ¸dselsÃ¥r`) i to filer.

Anbefalt rekkefølge: **rydd først (Fase A), gi ny grafisk profil (Fase B), trekk ut et designsystem (Fase C)** — *før* live Supabase-test og produksjonsherding. Den visuelle og konseptuelle ryddingen er billig, lav risiko og det som faktisk avgjør om appen oppleves riktig.

**Topp 5 forbedringsmuligheter**

1. Stram informasjonsarkitekturen til fire steder: Oversikt, Merkedager, Ansatte, Innstillinger. Skjul alt teknisk.
2. Ny, roligere grafisk profil — varme nøytraler + én dempet blågrønn primærfarge, mindre fargestøy, mykere typografi.
3. Fjern pilot-/test-/compliance-lekkasje fra lederopplevelsen (simulert dato, banner, GDPR-merker, v0.9-merker, Lederpilot-fanen).
4. Rett de konkrete feilene (kosthensyn-etiketter, AI-modellnavn, tegnkoding, mikrocopy).
5. Etabler designtokens og noen få gjenbrukbare komponenter, slik at redesign blir konsistent og rimelig å vedlikeholde.

---

## 2. Hva appen er i dag

**Teknisk stack.** React 19 + TypeScript + Vite, Tailwind v4 (`@theme` i `src/index.css`), Express-server (`server.ts`) som også kjører Vite i middleware-modus, Supabase (Postgres + Auth + RLS), Google Gemini for tekstgenerering, `lucide-react` for ikoner, `motion` er installert men nesten ikke brukt.

**Funksjonelt** gjør appen følgende, og det meste virker:

- Genererer merkedager fra ansattdata: bursdager, arbeidsjubileer og egendefinerte årlige datoer (`generateEvents` i `src/utils/db.ts`).
- Dashboard som deler hendelser i «Krever oppfølging», «Kommende merkedager» og fullførte.
- Oppfølgingsveiviser (`ActionModal`) med kake/blomster/hilsen + AI-generert tekst og simulerte lokale leverandørforslag.
- Ansattregister med skjema, redigering, søk og CSV-import (`EmployeeList`).
- Aggregert, anonymisert kosthensyn-oversikt (`FoodOverview`, `getAggregatedFoodPreferences`).
- Egendefinerte merkedager via egen modal (`CustomMilestoneModal`) med kategori, omfang og varslingspunkter.
- Server-side varslingsmotor med deduplisering (`server/reminderService.ts`, `sent_reminders`), e-post via Resend eller tydelig simulering.
- Valgfritt fødselsår med alder beregnet ved kjøretid og styrt av personverninnstillinger (`src/utils/birthdayPrivacy.ts`).
- Demo-modus (lokale fiktive ansatte) vs produksjonsmodus (Supabase Auth kreves, token verifiseres server-side).

**Modenhetsnivå (ærlig vurdering):**

| Område | Status |
|---|---|
| Datamodell og personvern-design | Produksjonsnær, gjennomarbeidet |
| Demo/produksjon-skille | Produksjonsnær |
| Auth + server-side autorisering | Produksjonsnær, men ikke live-testet |
| Varslingsmotor + dedup | Produksjonsnær (krever live-test) |
| Dokumentasjon (privacy, retention, readiness) | Sterk |
| Visuelt uttrykk og merkevare | Umoden / må gjøres på nytt |
| Informasjonsarkitektur og navigasjon | For bred, blander leder og teknisk |
| Mikrocopy og polish | Ujevn, flere konkrete feil |
| AI-integrasjon | Sannsynligvis brutt modellnavn → alltid fallback |
| Frontend-arkitektur (komponentstørrelse, state) | Fungerer, men trenger opprydding |

Appen er en **produksjonsnær pre-produksjonsapp** — akkurat slik du beskriver den. Den skal ikke kalles produksjonsklar.

---

## 3. Hva appen bør bli

Én rolig, menneskelig lederassistent som lever opp til kjerneintensjonen:

> Ivaretatt hjelper ledere å huske mennesker, merkedager og små viktige handlinger — uten at alt må holdes i hodet.

Konkret betyr det at appen bør:

- **Kunne forstås på 30 sekunder:** «her er det som kommer, og her er hva jeg kan gjøre med det.»
- **Føles som et verktøy, ikke et register.** Mennesker og datoer i sentrum, ikke felter, statuser og system-diagnostikk.
- **Være rolig, ikke travel.** Færre farger, færre merker, mer luft, mykere språk.
- **Bære én sterk idé — «merkedager»** — som den røde tråden gjennom hele opplevelsen.
- **Gjøre personvern til en stille kvalitet, ikke en plakat.** Det er allerede godt bygget inn; det trenger ikke ropes ut på hver flate.

Like viktig — hva den **ikke** skal bli: et tungt HR-system, et personalregister, et overvåkingsverktøy, en kald SaaS-konsoll eller en helse-/omsorgsapp. Flere av dagens signaler peker dessverre mot nettopp disse.

---

## 4. Produktanalyse

### Hva appen gjør godt

- **Personvern er reell ingeniørkunst, ikke pynt.** `buildAllowedAIPayload` og `privacyFilterForAI` sørger for at bare fornavn og *aggregerte* tall sendes til AI/e-post. Alder beregnes ved kjøretid og lagres aldri. Kosthensyn er en allowlist (ingen fritekst/diagnoser). Auditlogg er teknisk og «count-only». Dette er gjennomført konsekvent.
- **Demo/produksjon er ekte adskilt** med ulike storage-providere og auth-gating, ikke bare en flagg-variabel.
- **Varslingsmodellen er fornuftig:** faste punkter 14/7/1/0 dager, dedup mot `sent_reminders`, server-beskyttet cron i produksjon.
- **Tonen i mye av teksten er allerede varm og norsk** (hilsen-maler, «Alt er ivaretatt!»). Grunnstemningen er riktig der den får slippe til.

### Hva appen forsøker å være — og hva den bør unngå

Den *forsøker* å være en varm, praktisk lederassistent. Den *risikerer* å bli oppfattet som HR/compliance fordi signalene peker dit:

- Logo er et **rødt, fylt hjerte** + undertittel **«Omsorgsfull ledelse»** → sentimentalt/omsorg, nær helse.
- **«Kosthensyn»** har egen fane med **Coffee-ikon**, og `FoodOverview` viser allergi-**alvorlighetsgrader** («critical»/«high», røde `AlertTriangle`, «Alvorlig reaksjon mulig») → medisinsk/HR, stikk i strid med «ikke sensitivt/helse».
- **GDPR-merker på lederflater** («GDPR-trygt», «Personvernvennlig Informasjonsarkitektur») → compliance-verktøy.
- **«Lederpilot»** som primær fane, med 8 evalueringsspørsmål og «Ville du betalt 99–199 kr/mnd» → internt forskningsartefakt midt i produktet.

### Føles det som lederverktøy, HR, kalender eller omsorgsassistent?

I dag en blanding som lener mot **HR/omsorg med kalender-elementer**. Målet — en *rolig lederassistent* — er innen rekkevidde, men krever at omsorg-/compliance-/pilot-signalene dempes kraftig.

### Brukerreise og førsteinntrykk

- **Forstås den på 30 sekunder?** Nesten. Dashbordet leder med «Dagens status», statistikk-kort og en **«Simulert dato»-velger** (kommentert «Invaluable for UX testing!» i koden). Test-kontrollen står midt i lederens viktigste flate og skaper forvirring om hva som er ekte.
- **Gir dashbordet riktig førsteinntrykk?** Delvis. «Krever oppfølging» er riktig fokus, men konkurrerer med simulert-dato, et fullbredde demo/produksjon-**banner**, statistikk-kort, en demo-«test på 3 minutter»-boks og en «God lederpraksis»-boks (kommentert «HR Vibe Box»). For mange ting roper samtidig.
- **For mange valg?** Ja. 6 toppnivå-faner (Oversikt, Ansatte, Kosthensyn, Lederpilot, Aktivitetslogg, Innstillinger), og Innstillinger blander lederinnstillinger med utviklerdiagnostikk.

### Er «merkedager» et sterkt nok hovedbegrep?

Ja — det er det sterkeste samlebegrepet appen har, og bør være den røde tråden. Men i dag finnes ikke «Merkedager» som et *sted*: hendelser bor på Dashboard, egendefinerte merkedager opprettes i en modal og administreres i **Innstillinger**, og per-ansatt-merkedager ligger i **Ansatte**. Begrepet er sterkt, men arkitekturen splitter det.

### Henger egen merkedag, bursdag og arbeidsjubileum sammen?

Konseptuelt ja (alle blir `CelebrationEvent`). Men det finnes **to parallelle systemer for «egne datoer»**: per-ansatt `customEventName`/`customEventDate` (i `EmployeeList`) *og* frittstående `CustomMilestone` (egen modal). De overlapper og forvirrer. Bør samles til ett mentalt konsept.

### Kosthensyn — nyttig uten å bli sensitivt?

Datamodellen er forbilledlig (allowlist, aggregert, ingen navn-kobling). Men **presentasjonen gjør den sensitiv igjen**: alvorlighetsgrader, røde trekanter og «Alvorlig reaksjon mulig» trekker mot allergi-/helsespråk. Nedtones til praktisk bestillingshjelp («3 trenger glutenfritt»), uten alvorlighets-dramatikk.

### Er AI-funksjonene diskrete og nyttige?

Konseptuelt ja — AI hjelper med kjedelig tekst (bestilling/hilsen) og kan ikke lekke persondata. Men de er ikke diskré i UI: «Generer med AI», «Sjekker personvernsregler…», kildemerking og pulserende advarsler tar mye plass. Og AI-oppsettet bør verifiseres: hvis eksakt modellnavn eller nøkkeltilgang ikke stemmer, faller alle AI-kall **stille tilbake til maler** (se del 9), og funksjonen ser ut til å virke uten å gjøre det.

### Er teknisk/produksjonsstatus godt skilt fra lederopplevelsen?

Bare delvis. «Teknisk visning» (developerMode) skjuler riktignok Aktivitetslogg og diagnostikk — bra. Men mye teknisk lekker uansett: alltid-synlig modus-banner, v0.9-merker, simulert dato på dashbordet, «Kun simulering»/«Ingen ekte bestilling sendes i denne piloten», og en hel Lederpilot-fane.

### Mangler noe kritisk før egen testing?

Ikke funksjonelt — appen kan testes nå. Men før *meningsfull* egentesting bør: AI-modellnavnet verifiseres (ellers tester du bare fallback), kosthensyn-etikettene rettes (ellers ser alt halvferdig ut), og pilot-/test-elementene flyttes ut av veien så du tester *produktet*, ikke stillaset.

### Konklusjon del 4

**Styrker:** personvern-arkitektur, demo/prod-skille, auth, varslingsmodell, dokumentasjon, grunnleggende varm tone.
**Svakheter:** merkevare/visuell identitet peker feil vei; for bred IA; teknisk/pilot-lekkasje; konkrete polish-feil; fragmentert «merkedag»-konsept; dobbelt system for egne datoer.
**Risiko:** at appen oppfattes som HR/compliance/helse i stedet for rolig lederhjelp; at AI oppleves som ødelagt; at kompleksiteten vokser før fundamentet ryddes.
**Største muligheter:** rydding + ny rolig profil + stram IA + retting av småfeil gir et uforholdsmessig stort løft til lav risiko.

---

## 5. UX-analyse

### Gjennomgang flate for flate

**Onboarding.** Finnes egentlig ikke som eget konsept. I demo vises en «Test Ivaretatt på 3 minutter»-boks på dashbordet og en hel «Lederpilot»-fane. Det er *test-onboarding*, ikke *bruker-onboarding*. En ny leder i produksjon møter en tom app uten veiledning. Anbefaling: en kort, varm førstegangsflyt («Legg til din første person» / «Hva vil du bli minnet på?»).

**Dashboard.** Riktig instinkt (oppfølging øverst), men overlesset: simulert-dato-velger, statistikk-kort (3), demo-rute-boks, kosthensyn-bento, «God lederpraksis»-boks. Anbefaling: én tydelig «Snart»-liste + rolig «det er roen som er normaltilstanden». Flytt simulert dato til teknisk visning.

**Ansattliste / ansattkort.** Solid og funksjonell. Men kortene er tette på små merker (🎂, 💼, ★, «Alder OK», «Viktig bursdag», kosthensyn), og kosthensyn vises som rå nøkler. Emoji blandet med line-ikoner gir ujevnt uttrykk. Skille mellom «aktiv», «ønsker ikke markering» og «matmarkering av» er nyttig, men visuelt støyende.

**Egendefinert merkedag.** `CustomMilestoneModal` er faktisk en av de roligste flatene — klar tittel, god hjelpetekst, fornuftige felt. Men den konkurrerer med per-ansatt egendefinert dato i ansattskjemaet (dobbeltkonsept).

**Kake/blomster/hilsen-flyt (`ActionModal`).** God idé og logisk steg-for-steg. Men: lange tekstområder vises i `font-mono` (teknisk preg), pulserende `AlertTriangle` med «Ingen ekte bestilling sendes i denne piloten», kildemerking, budsjett-slider og leverandørlister gjør modalen tung. Den gjør tre ting (velg handling, generer tekst, marker håndtert) som kunne følt seg lettere.

**Kosthensyn.** Egen fane med matråd og GDPR-bokser. Innholdet er nyttig, men plasseringen (eget toppnivå) og det medisinske preget er feil. Hører hjemme som støtte i bestillingsflyten + en liten oppsummering, ikke som en destinasjon.

**Varsler / innstillinger.** «Ledervarsler»-kortet i Innstillinger viser en teknisk statustabell (Appmodus, Lagring, Auth, Database, Organisasjon, E-post, Varslingsendepunkt) selv *uten* teknisk visning. Det er driftsdiagnostikk på en lederflate.

**Teknisk visning / demo-/produksjonsmodus.** Toggelen finnes (bra), men modus-banneret er alltid synlig og fullbredde, og mye teknisk vises uansett. Skillet er halvgjennomført.

**Mobil vs desktop.** Responsivt oppsett er på plass (sidebar blir horisontal rad, grid kollapser). Men den høye tettheten av `text-[10px]`/`text-xs` og mange små merker blir ekstra trangt på mobil.

**Tomtilstander.** Ujevne. «Alt er ivaretatt!» er fin. Men «Kommende merkedager» tom = bare en liten kursiv linje, og tom ansattliste = to nøkterne linjer. Tomtilstander er en gyllen mulighet for ro og veiledning — i dag underutnyttet.

**Feilmeldinger.** Stort sett saklige og norske. Noen er tekniske mot leder («Storage-API svarte 500», «VITE_SUPABASE_URL mangler»). Bør oversettes til menneskelig språk på lederflater og holdes tekniske kun i teknisk visning.

**Mikrocopy.** Varm, men ujevn, med konkrete feil (se tabell under).

### Vurdering mot de ti spørsmålene

1. **Lett å forstå:** oppfølgingslisten, «Følg opp», ansattskjema.
2. **Uklart:** simulert dato (hva er ekte?), to slags egne datoer, hvorfor «Lederpilot» finnes, hva «GDPR-trygt» betyr for meg.
3. **Hvor blir leder usikker:** «sendes dette på ekte?», «ser den ansatte alderen sin?», «hva er forskjellen på Ikke marker / Utsett / Marker som håndtert?».
4. **Føles teknisk:** simulert dato, statustabell, mono-tekstfelt, v0.9-merker, modus-banner, «Kritisk Audit».
5. **For mye HR:** GDPR-merker, «Omsorgsfull ledelse», alvorlighetsgrader for kosthensyn, statustabeller.
6. **Forenkle språk:** «Oppfølgninger», «varslingsendepunkt», «aggregert kosthensyn», «Personvernvennlig Informasjonsarkitektur».
7. **Reduser handlinger:** dashbordet (færre bokser), ActionModal (færre advarsler), ansattkort (færre merker).
8. **Bør være varmere:** tomtilstander, onboarding, fullført-skjerm (allerede god), bekreftelser.
9. **Bør være mer nøktern:** fjern pulserende advarsler, GDPR-plakater, fargefyrverkeri.
10. **Bør gi mer trygghet:** ett rolig, fast sted som sier «du er à jour» og «ingenting faller mellom stolene».

### Konkrete mikrocopy-forslag

| Sted | I dag | Forslag |
|---|---|---|
| Header-statistikk | «X oppfølgninger på vent» | «X å følge opp» *(retter også skrivefeil)* |
| Dashboard-kort | «Oppfølgninger nå» | «Å følge opp nå» |
| Dashboard-kort | «Fullførte feiringer» / «Godt ivaretatt kultur!» | «Markert» / «Fint jobbet» |
| Undertittel/logo | «Omsorgsfull ledelse» | «Husk de som betyr noe» eller utelat |
| Kosthensyn | «GDPR-trygt», «Aggregert kosthensyn» | «Vises kun som antall» / «Kosthensyn på kontoret» |
| Kosthensyn-råd | severity «critical» + «Alvorlig reaksjon mulig» | nøytralt: «Viktig å ta hensyn til» (uten alvorlighets-dramatikk) |
| ActionModal | «Ingen ekte bestilling sendes i denne piloten.» | (kun i teknisk visning) ellers utelat |
| Handlingsknapper | «Ikke marker» / «Utsett» / «Marker som håndtert» / «Følg opp» | «Hopp over» / «Utsett» / «Ferdig» / «Følg opp» |
| Tom liste | «Ingen andre merkedager funnet i denne perioden.» | «Ingenting mer på en stund. Vi sier fra i god tid.» |
| Feil (leder) | «Storage-API svarte 500.» | «Noe gikk galt med lagringen. Prøv igjen om litt.» |
| Settings-tips | «Slå på Teknisk visning … kjøre GDPR-revisjonstester.» | «Slå på Teknisk visning for systemstatus og diagnostikk.» |

---

## 6. Grafisk profil

Mål-uttrykk: profesjonelt, vennlig, rolig, varmt, menneskelig, tillitvekkende, enkelt, ryddig, modent. Ikke barnslig, ikke corporate-kaldt, ikke AI-futuristisk, ikke helse-, ikke HR-tungt, ikke for pastell/søtt.

### 6.1 Designprinsipper

1. **Ro før effekt.** Ingen pulsering, minimalt med skygger og ringer, mye luft. Bevegelse kun for å bekrefte handling.
2. **Menneskelig før teknisk.** Navn og datoer i fokus; ID-er, statuser og diagnostikk gjemmes bort.
3. **Tydelig før smart.** Vanlig norsk fremfor systembegreper. AI er en stille hjelper, ikke en hovedperson.
4. **Få valg før mange muligheter.** Én primærhandling per flate; resten er sekundært og dempet.
5. **Omsorg uten sentimentalitet.** Varme gjennom farge, form og språk — ikke gjennom hjerter og utropstegn.
6. **Struktur uten byråkrati.** Personvern og orden *merkes* gjennom roen, propaganderes ikke med merker.

### 6.2 Fargepalett

Vekk fra dagens kalde indigo + amber + emerald + pink + rose + rød. Mot **varme nøytraler + én dempet blågrønn primær + sparsom varm aksent.** Navngitt på norsk for tokens.

**Nøytraler / flater**

| Navn | Hex | Rolle |
|---|---|---|
| Lin | `#FAF7F1` | App-bakgrunn (varm, lys) |
| Papir | `#FFFFFF` | Kort/flater |
| Dis | `#F3EEE5` | Felt-/seksjonsbakgrunn |
| Tåke | `#E7E1D5` | Kantlinjer, skiller |
| Stein | `#6F6A60` | Sekundærtekst |
| Blekk | `#211F1A` | Primærtekst (varm nær-svart) |

**Merkevare / handling**

| Navn | Hex | Rolle |
|---|---|---|
| Fjord | `#2E6E66` | Primærfarge (dempet blågrønn) — knapper, aktiv nav, lenker |
| Fjord mørk | `#234F49` | Hover/trykk på primær |
| Salvie | `#E2ECE8` | Myk primær-bakgrunn (aktiv tilstand, info) |
| Sand | `#B98D52` | Sekundær/varm — arbeidsjubileum, varme markeringer |
| Terrakotta | `#C56B4E` | Aksent, brukes sparsomt — feiring/fremheving |

**Status (dempede, ikke neon)**

| Navn | Hex | Rolle |
|---|---|---|
| Mose | `#4F7A52` | Suksess |
| Rav | `#B7791F` | Varsel/oppmerksomhet |
| Tegl | `#A8432E` | Feil (dempet teglrød, ikke skarp rød) |

Retningslinjer: maks **én** aksentfarge synlig per flate; status­farger kun til status (ikke dekor); bursdag/jubileum/egen merkedag skilles med rolige toner (f.eks. Fjord/Sand/Terrakotta-tint), ikke seks ulike sterke farger. Rød (`red-500`) fjernes som merkevarefarge — den leser som alarm/helse.

### 6.3 Typografi

Dagens: Space Grotesk (display), Inter (brødtekst), JetBrains Mono (tall/dato). Inter er utmerket og beholdes. Space Grotesk er litt geometrisk/teknisk for «rolig og moden», og **mono på datoer gir kode-følelse** — stikk i strid med «menneskelig før teknisk».

**Anbefalt retning**

- **Overskrifter:** en myk, moden humanist-/optisk serif — **Fraunces** (Google Fonts) i moderat vekt — gir varme og modenhet uten å bli corporate eller barnslig. Alternativ helt-uten-serif: behold Space Grotesk, men kun i lettere vekt og mindre «black».
- **Brødtekst:** **Inter** (behold).
- **Tall/dato/status:** **Inter med `font-variant-numeric: tabular-nums`** i stedet for JetBrains Mono. Pene, justerte tall uten kode-preg.
- **Knappetekst:** Inter medium/semibold, normal teksting (ikke uppercase med stor letter-spacing, som i dag brukes overalt).

Reduser bruken av `text-[10px]` og `uppercase tracking-wider`-etiketter — de er en hovedkilde til det «tekniske dashboard»-uttrykket. Sett en enkel skala (f.eks. 12/14/16/20/28).

### 6.4 Form og komponentstil

- **Border-radius:** rolig og konsistent. Kort/modaler 16px (`rounded-2xl` er ok), knapper/felt 10–12px, merker 8px. Unngå at alt er maksimalt avrundet.
- **Kort:** Papir på Lin, 1px Tåke-kant, **én** myk skygge (lav opasitet, stor blur) — ikke stablede `ring` + `shadow` + border som i dag.
- **Skygger:** ett–to nivåer totalt. Ro, ikke dybdekonkurranse.
- **Spacing:** 8-punkts rytme, mer luft mellom seksjoner enn i dag.
- **Knapper:** Primær = Fjord/hvit tekst; Sekundær = Papir m/Tåke-kant og Blekk-tekst; Stille = ren tekst i Stein. Maks én primær per flate.
- **Inputfelt:** Dis-bakgrunn eller hvit m/Tåke-kant, Fjord fokus-ring (tynn), tydelige labels.
- **Merker/statusbrikker:** lave, dempede (tint-bakgrunn + mørkere tekst i samme tone), ingen uppercase-mikrotekst. Færre per kort.
- **Modaler:** roligere header (ingen mono-type-merke), tydelig én primærhandling, mer pust.
- **Dashboardkort:** felles `StatusCard`-rytme; tall stort i tabular-nums, label rolig under.
- **Dato-/varselkort:** dato i en myk «kalendercelle», resten luftig; nestepåminnelse som diskret linje.
- **Teknisk visning:** bevisst nøktern (mono er *lov* her), tydelig adskilt fra resten.

### 6.5 Ikonstil

Behold **lucide-react** — den er nettopp enkel, linjebasert og avrundet. Men: bruk **ett** visuelt språk. Fjern fylte ikoner (det fylte røde hjertet), slutt å blande emoji (🎂💼★) med line-ikoner i ansattkort, og hold konsekvent strektykkelse og størrelse. Ett ikon per konsept (f.eks. ett merkedags-ikon, ikke Calendar + CalendarPlus + Cake + Star om hverandre).

### 6.6 Illustrasjons-/bildebruk

Ja, men **sparsomt**. Enkle, varme, flate strek-spot-illustrasjoner i én aksentfarge, kun i **tomtilstander og onboarding**. Menneskelige, men ikke barnslige (rolige scener/objekter — en kalender med en liten markering, en kopp, en bukett — ikke tegneserieansikter). 3–5 illustrasjoner totalt, samme strektykkelse som ikonene. Ingen stockfoto, ingen 3D, ingen «AI-glow».

### 6.7 Logo-/navnetolkning

Navnet **Ivaretatt** er sterkt: det betyr «tatt vare på / holdt orden på», både om *mennesker* og om *oppgaver*. Det rommer hele produktet uten å være sentimentalt. Behold det. Unngå å koble det til hjerte-symbolikk (for sentimentalt/helse).

Fem retninger (beskrivelser + ferdige bilde-prompts til senere — ikke generert nå):

1. **Ren wordmark.** «Ivaretatt» i Fraunces, moderat vekt, Blekk på Lin. Eventuelt en diskret myk prikk over i-en som eneste «mark». Rolig, modent, trygt.
   *Prompt:* «Minimal wordmark logotype, the word ‘Ivaretatt’ in a warm humanist serif, deep warm near-black on cream, generous letter spacing, a single small soft dot accent over the i, calm and mature, vector, flat.»
2. **Sirkel / rytme / omsorg.** En myk, nesten lukket ring (årshjulet / det som går igjen) med en liten prikk der sirkelen «møtes» — markeringen som er ivaretatt.
   *Prompt:* «Simple line-based logo mark, an almost-closed soft circular ring with a small filled dot at the opening, muted teal-green, rounded line caps, minimal, calm, vector.»
3. **Markering i kalender.** En avrundet firkant (kalendercelle) med én myk prikk eller hak inni — «den dagen er tatt vare på».
   *Prompt:* «Minimal icon, a rounded square calendar cell with one soft centered dot, single muted teal color, thin rounded strokes, friendly not childish, vector flat.»
4. **Holdt / favnet.** To myke parenteser eller en grunn skålform som «holder» en liten prikk — hender som favner, abstrahert.
   *Prompt:* «Abstract logo mark, two soft curved brackets gently cupping a small dot in the middle, warm and reassuring, muted teal-green, rounded, minimal, vector.»
5. **Liten påminnelse / brettet hjørne.** Et rolig «brettet hjørne»/bokmerke som antyder «merket for senere», uten å være et utropstegn.
   *Prompt:* «Minimal mark suggesting a gently folded corner or bookmark tab, single muted accent color, soft rounded geometry, calm, professional, vector flat.»

Anbefaling: start med **retning 1 (wordmark)** + eventuelt **retning 3 eller 2** som lite app-/favicon-merke. Det er det mest modne og minst risikable.

---

## 7. Designsystemplan

I dag er all styling inline Tailwind-klasser, gjentatt på tvers av filer (samme kort-, knapp- og merke-oppskrifter dukker opp dusinvis av ganger). Det finnes ingen tokens utover tre fonter i `@theme`, og ingen delte UI-komponenter. Det gjør redesign dyrt og inkonsistent.

**Steg 0 — tokens.** Definer farge-, radius-, spacing-, skygge- og typografi-tokens i `@theme` (Tailwind v4 støtter dette rett i `src/index.css`) med navnene fra del 6.2. All komponent-styling refererer tokens, ikke rå hex/px.

**Steg 1 — komponentbibliotek.** Trekk ut følgende. For hver: formål · hvor · utseende · varianter · hva den erstatter.

- **`AppShell`** — rammen (header, nav, innholdsområde, footer). · Rundt alt. · Rolig topplinje, sidenav, mye luft. · Varianter: med/uten sidenav (mobil). · *Erstatter* det store JSX-et i `App.tsx` (header/nav/footer ~linje 493–789).
- **`PageHeader`** — tittel + kort ingress + maks én primærhandling. · Topp av hver side. · Fraunces-tittel, Stein-ingress. · Varianter: med/uten handling. · *Erstatter* ad hoc-overskrifter i Dashboard/EmployeeList/Settings/FoodOverview.
- **`StatusCard`** — ett nøkkeltall + label. · Dashboard-statistikk. · Tall i tabular-nums, rolig ikon. · Varianter: nøytral/varsel/suksess. · *Erstatter* de tre håndlagde statistikk-kortene i `Dashboard.tsx`.
- **`ReminderCard`** — én merkedag som krever/forventer handling. · Oversikt + Merkedager. · Kalendercelle + navn + nestepåminnelse + handlinger. · Varianter: haster / kommende / håndtert. · *Erstatter* det store hendelses-JSX-et i `Dashboard.tsx` (~linje 232–311 og 327–356).
- **`MilestoneCard`** — egendefinert merkedag (visning/administrasjon). · Merkedager-siden. · Tittel, dato, omfang, av/på, slett. · Varianter: aktiv/deaktivert. · *Erstatter* milestone-radene i `Settings.tsx` (~linje 290–307).
- **`EmployeeCard`** / **`EmployeeRow`** — én person. · Ansatte. · Initialer, navn, et fåtall rolige merker. · Varianter: aktiv/inaktiv/uten markering. · *Erstatter* rad-JSX i `EmployeeList.tsx` (~linje 775–869).
- **`PrimaryActionButton` / `SecondaryActionButton` / `QuietButton`** — tre knappenivåer. · Overalt. · Fjord / Papir+kant / ren tekst. · Varianter: størrelse, disabled, m/ikon. · *Erstatter* alle inline `bg-indigo-600 …`-knapper (titalls steder).
- **`StatusBadge`** — liten dempet statusbrikke. · Kort/lister. · Tint-bakgrunn + mørk tekst, ingen uppercase. · Varianter: nøytral/info/varsel/suksess. · *Erstatter* spredte `span`-merker (Rund dag, Viktig bursdag, Inaktiv, osv.).
- **`FoodSummaryBadge`** — kosthensyn som **lesbar etikett + antall**. · Oversikt, Ansatte, ActionModal. · «Glutenfritt · 3». · Varianter: med/uten antall. · *Erstatter* de rå enum-visningene (kritisk bugfiks, se del 9) og bruker `FoodPreferenceLabels`.
- **`EmptyState`** — rolig tom tilstand m/valgfri illustrasjon + handling. · Alle lister. · Spot-illustrasjon, kort tekst, én CTA. · Varianter: nøytral/første gang. · *Erstatter* de tynne tom-tekstene flere steder.
- **`PrivacyNotice`** — diskret, gjenbrukbar personvern-linje. · Der det faktisk trengs. · Liten, rolig, ett ikon. · Varianter: linje/boks. · *Erstatter* de mange ulike GDPR-boksene/merkene (samles og dempes).
- **`TechnicalStatusPanel`** — all drift/diagnostikk samlet. · Kun i teknisk visning. · Bevisst nøktern (mono ok). · *Erstatter* statustabellen + AI/Server/Systemtest-kortene i `Settings.tsx`.
- **`SettingsSection`** — konsistent innstillings-blokk. · Innstillinger. · Tittel + beskrivelse + innhold. · *Erstatter* de ujevne kort-overskriftene i Settings.
- **`FormField`** — label + input/select + hjelpetekst + feil. · Alle skjema. · Felles felt-styling. · Varianter: text/date/select/checkbox. · *Erstatter* den repeterte felt-markupen i EmployeeList/Settings/modaler.
- **`ModalShell`** — felles modalramme (overlay, header, lukk, scroll, fokusfelle). · ActionModal, CustomMilestoneModal, rediger-ansatt. · *Erstatter* tre nesten like, separate modal-implementasjoner.

**Steg 2 — migrer flate for flate** til komponentene, og slett den inline-dupliserte markupen etter hvert.

---

## 8. Informasjonsarkitektur

Dagens toppnivå: Oversikt · Ansatte · Kosthensyn · Lederpilot · (Aktivitetslogg når dev) · Innstillinger — pluss en alltid-synlig modus-banner og «Teknisk visning»-toggle.

**Anbefalt toppnivå — fire steder:**

1. **Oversikt** — «hva skjer snart og hva bør jeg gjøre». Roligere enn i dag; én oppfølgingsliste + en diskret «du er à jour»-følelse.
2. **Merkedager** — *nytt samlende sted.* Alle kommende/tidligere merkedager (bursdager, jubileer, egendefinerte), pluss «Ny merkedag» og administrasjon av egendefinerte (flyttes hit fra Innstillinger). Dette gir hovedbegrepet et hjem.
3. **Ansatte** — personer, datoer og kosthensyn per person.
4. **Innstillinger** — virksomhet, varslingsadresse, alders-/personvernvalg, dataeksport — og **Teknisk visning** som en underseksjon som rommer diagnostikk, systemtester, aktivitetslogg og simulert dato.

**Kosthensyn:** ikke egen toppside. Registreres på personen (Ansatte), brukes praktisk i kake-/bestillingsflyten, og kan vises som en liten oppsummering der det trengs (f.eks. på Oversikt eller i ActionModal). Matrådene fra dagens `FoodOverview` kan bli kontekstuell hjelp i bestillingssteget i stedet for en destinasjon.

**Lederpilot:** ut av produkt-navigasjonen. Behold som en separat, flagg-/miljøstyrt evalueringsmodus (egen rute eller skjult bak teknisk visning) — det er et forskningsverktøy, ikke en lederfunksjon.

**Modus-banner:** erstatt fullbredde-banneret med en diskret indikator kun synlig i teknisk visning (eller bare i demo). Leder i produksjon skal ikke møte et permanent banner.

Enklest mulig mental modell for leder: **«Hva skjer (Oversikt) → om hvem (Ansatte) → hva vil jeg huske (Merkedager) → hvordan vil jeg ha det (Innstillinger)».**

---

## 9. Kode- og arkitekturanalyse

Kodebasen er ryddigere enn snittet for en app på dette stadiet: tydelig mappestruktur, ekte testfiler (16 stk.), validering server-side, og ingen `TODO/FIXME`-gjeld. Men det er konkrete feil og noen strukturvalg som bør avklares før mer bygges på toppen.

### Konkrete feil (bør rettes tidlig)

1. **Kosthensyn vises som rå enum-nøkler.** `FoodPreferenceLabels` finnes i `types.ts`, men brukes *kun* i `db.ts` (parsing). I UI vises de rå verdiene (`glutenFree`, `dairyFree`, …) i `Dashboard` (bento), `FoodOverview`, `EmployeeList` (både merker og valgknapper) og `ActionModal` («1 trenger glutenfree»). Dette får hele app­en til å se halvferdig ut. Lavthengende, høy effekt: rut alt gjennom `FoodPreferenceLabels` (helst via `FoodSummaryBadge`).
2. **AI-modellnavn bør verifiseres (ikke en bekreftet feil).** `server.ts` kaller `model: "gemini-3.5-flash"` tre steder. Gemini 3.5 Flash er en reell, gjeldende modell (lansert 19. mai 2026), så navnet er sannsynligvis gyldig — min opprinnelige antakelse om at det var «hallusinert» var feil, og er korrigert her. Men fordi alle AI-kall er pakket i try/catch med fallback, vil enhver feil (feil eksakt identifikator-streng, manglende nøkkel, eller en nøkkel-tier uten tilgang) føre til at appen **stille faller tilbake til maler selv når en nøkkel er satt**. Bekreft den eksakte API-identifikatoren mot gjeldende Gemini-dokumentasjon og at nøkkelen har tilgang. Merk: Gemini 2.0-modellene ble avviklet 1. juni 2026, så ikke «nedgrader» til disse.
3. **Tegnkodingsfeil (mojibake).** Dobbeltkodet UTF-8 finnes i `src/App.tsx` (CSV-feil: «FÃ¸dselsÃ¥r mÃ¥ vÃ¦re …») og `server.ts` («sÃ¦rskilte kostbehov»). Rett til æøå og sørg for UTF-8 ved lagring.
4. **Skrivefeil i synlig copy:** «oppfølgninger» (skal være «oppfølginger») i header og dashboard.

### Arkitektur og strukturelle valg

5. **To parallelle persistensmodeller.** Klienten lagrer *hele tilstanden* som én blob via `POST /api/storage/state` (det er det `App.tsx` faktisk bruker). Samtidig finnes granulære CRUD-endepunkter (`/api/storage/employees`, `/custom-milestones`, …) med egen validering og tilsvarende metoder på `DatabaseStorageProvider` — som **ikke kalles fra UI**. Det er to design som løser samme problem; det granulære er i praksis dødkode fra klientens side. Velg én modell før ekte data lagres (blob er enklest nå; granulær gir bedre validering/RLS-granularitet og samtidighetskontroll på sikt). Uansett: ikke vedlikehold begge.
6. **Store komponenter / sentralisert state.** `EmployeeList` 876, `App` 791, `ActionModal` 711, `Settings` 496, `Dashboard` 477 linjer. `App.tsx` eier all state og alle handlere og prop-driller nedover. Dette fungerer nå, men skalerer dårlig. Del opp (se designsystem) og vurder å samle domenelogikk i hooks (`useEmployees`, `useEvents`, `useReminders`).
7. **Duplisert personvernfilter.** `privacyFilterForAI` finnes både i `src/utils/db.ts` (klient) og `server.ts`. Klient-kopien gir falsk trygghet og kan drifte fra serveren. Gjør server til eneste sannhetskilde; klienten skal uansett bare sende allowlistede felter.
8. **Type-smell:** `db.ts` leser `(emp as any).celebrationEnabled` på `Employee`, men feltet finnes ikke på `Employee` (kun `wantsMarking`/`foodCelebrationEnabled`; `celebrationEnabled` finnes på `CustomMilestone`). Sjekken er derfor et no-op. Fjern eller flytt til et reelt felt. Generelt: unngå `as any`; bind visningsetiketter til typene.
9. **Tailwind uten tokens/komponenter.** Massiv duplisering av utility-strenger; ingen delt kilde for farger/radius/spacing. Løs via tokens + komponentbibliotek (del 7).
10. **Feilhåndtering mot leder.** Noen serverfeil/konfig-feil vises rått på lederflater. Skill «leder-vennlig melding» fra «teknisk detalj» (sistnevnte kun i teknisk visning).
11. **Diverse hygiene:** `package.json`-navnet er fortsatt `"react-example"`; `motion` er en avhengighet som nesten ikke brukes (fjern eller ta i bruk bevisst); enkelte feilmeldinger lekker miljøvariabelnavn.

### Bør grafisk redesign gjøres før eller etter Supabase live-test?

**Før** (med ett unntak). Den visuelle/konseptuelle ryddingen (Fase A–C) er lav risiko, rører nesten ikke datamodellen, og er det som avgjør om appen oppleves riktig når du selv tester. Supabase live-test og produksjonsherding (Fase E) er en separat, mer alvorlig arbeidsstrøm som bør gjøres når du faktisk nærmer deg ekte data — og uansett **etter** at persistensmodellen (punkt 5) er bestemt. Unntaket: rett de konkrete feilene i 1–4 *uansett* og *nå*, fordi de er billige og forstyrrer all testing.

### Teknisk oppryddingsplan (rekkefølge)

1. Rett 1–4 (etiketter, modellnavn, tegnkoding, skrivefeil).
2. Bestem persistensmodell (punkt 5); fjern den ubrukte siden.
3. Innfør designtokens i `@theme`.
4. Trekk ut `FormField`, `ModalShell`, knapper, `StatusBadge`, `FoodSummaryBadge` først (mest gjenbruk).
5. Del opp `App.tsx` (AppShell + domene-hooks) og de største komponentene.
6. Samle personvernfilter server-side; fjern klient-duplikat.
7. Rydd hygiene (pakkenavn, ubrukte avhengigheter, feilmeldinger).
8. Hold testene grønne underveis (`npm test`, `npm run lint`, `npm run scan:secrets`).

---

## 10. Prioritert forbedringsplan

Fem faser. A–C er lav risiko og bør gjøres først; D bygger videre på et ryddig fundament; E er den alvorlige produksjonsstrømmen.

### Fase A — Rydding før visuell redesign

- **Mål:** fjerne teknisk/pilot-/compliance-lekkasje, så lederopplevelsen står frem ren.
- **Endringer:** rett de konkrete feilene (kosthensyn-etiketter, AI-modellnavn, tegnkoding, «oppfølgninger»); flytt simulert dato til teknisk visning; gjør modus-banner diskret/kun demo; ta Lederpilot ut av nav; flytt diagnostikk/statustabell/systemtester til teknisk visning; mykere mikrocopy (del 5); bedre tomtilstander og leder-vennlige feilmeldinger.
- **Risiko:** lav. Mest flytting/sletting/tekst.
- **Testkriterier:** kosthensyn vises som norske etiketter overalt; ingen v0.9-/pilot-/GDPR-merker på lederflater; leder i (simulert) produksjon ser ingen test-kontroller; `npm test`/`lint` grønt.
- **Ikke gjør:** ikke fjern personvern-*funksjonaliteten*, bare den ropende presentasjonen; ikke start fargeredesign ennå.

### Fase B — Ny grafisk profil

- **Mål:** rolig, varmt, modent uttrykk per del 6.
- **Endringer:** ny palett (varme nøytraler + Fjord + sparsom aksent), typografi (Fraunces + Inter + tabular-nums, vekk fra mono på datoer), mykere kort/knapper/merker/modaler, fjern fylt rødt hjerte og emoji-blanding, dempet dashboardrytme.
- **Risiko:** lav–middels (visuelt omfattende, men ikke logikk). Lettest *etter* at tokens finnes (gjør gjerne C-steg 0 først).
- **Testkriterier:** maks én aksentfarge per flate; konsistent radius/spacing/skygge; kontrast AA på tekst; visuell sjekk mot `docs/VISUAL_TEST_CHECKLIST.md` på mobil + desktop.
- **Ikke gjør:** ikke innfør nye farger ad hoc; ikke legg til animasjon/effekt utover bekreftelser.

### Fase C — Designsystem

- **Mål:** gjenbrukbart, konsistent UI; billigere videre endringer.
- **Endringer:** tokens i `@theme`; trekk ut komponentene i del 7; migrer flate for flate; slett duplisert inline-markup.
- **Risiko:** middels (rører mange filer). Gjør inkrementelt, behold tester grønne.
- **Testkriterier:** ingen rå hex/px i komponenter; knapper/felt/merker/modaler kommer fra felles komponenter; redusert total linjemengde i de store filene.
- **Ikke gjør:** ikke big-bang-omskriv alt på én gang; ikke endre datakontrakter samtidig.

### Fase D — Produktflyt

- **Mål:** gjøre kjerneflytene roligere og mer sammenhengende.
- **Endringer:** samle «Merkedager» som eget sted; samle de to egne-dato-konseptene til ett; forenkle ActionModal (kake/blomster/hilsen) med mindre støy; tydeligere «viktig bursdag»/aldervisning; roligere varselspråk; ekte (ikke test-) onboarding.
- **Risiko:** middels (rører interaksjon og noe state).
- **Testkriterier:** leder kan opprette og finne en merkedag på ett sted; én klar måte å lage egne datoer; oppfølging på ≤ 3 rolige steg; brukbarhetstest «forstås på 30 sekunder».
- **Ikke gjør:** ikke legg til *nye* funksjoner (kalender-/Slack-/HR-integrasjon osv.) — forenkle det som finnes.

### Fase E — Produksjonsklarhet

- **Mål:** trygt grunnlag for ekte data (følger `docs/PRODUCTION_READINESS.md`).
- **Endringer:** opprett/migrer/seed live Supabase; live Auth-test; live RLS-negativtest (≥ 2 organisasjoner, 3 brukere); test `/api/storage/state` med gyldig/ugyldig/manglende token; live reminder-test; Resend-domene/levering hvis ekte e-post; observer cron-jobb; robust rate limiting (erstatt in-memory); sikkerhetshoder, strukturert logging, alarmer; backup/restore-test; retention-/sletterutiner; databehandleravtaler.
- **Risiko:** høy (ekte persondata). Krever at persistensmodellen (del 9, pkt 5) er bestemt først.
- **Testkriterier:** alle punkter i PRODUCTION_READINESS «Før ekte ansatte» er grønne og dokumentert.
- **Ikke gjør:** ikke registrer ekte ansatte før alt over er verifisert; ikke kall appen produksjonsklar før da.

### Fase F — Selvbetjent onboarding (ny funksjon)

- **Mål:** fjerne lederens datainntasting — ansatte fyller ut sin egen miniprofil via lenke/QR. Begrunnelse i `Friksjonsfri-onboarding-forslag.md`; detaljert plan i `Selvbetjent-onboarding-plan.md`.
- **Avhengighet:** bygger på Fase E (live Supabase, e-post/Resend, sikret offentlig token-endepunkt). Kan designes/prototypes nå, men live-settes med/etter E.
- **Milepæler:** F1 — felles invitasjonslenke + QR + selvbetjent skjema + lederbekreftelse; F2 — personlige magic-link-invitasjoner + statusoversikt + automatisk purring; F3 — onboarding-/ansettelsesintegrasjon (+ evt. HR-sync kun for navn/startdato).
- **Risiko:** middels–høy (offentlig endepunkt + persondata). Krever hashede, utløpende tokens, rate limiting, allowlist-validering og «til godkjenning»-kø.
- **Testkriterier:** token-validering (gyldig/utløpt/feil org); allowlist avviser sensitive felt; RLS-negativtest for offentlig innsending; godkjenningsflyt; skjema ~30 sek mobilt; samtykker lagret korrekt.
- **Ikke gjør:** ikke krev innlogging for ansatte; ikke publiser offentlig endepunkt uten rate limiting + godkjenningskø + RLS; hold skjemaet kort og opt-in.

---

## 11. Konkrete anbefalte første endringer

Små, trygge, høy effekt — alt innenfor Fase A og ufarlig for datamodellen:

1. **Rut kosthensyn gjennom `FoodPreferenceLabels`** i Dashboard, FoodOverview, EmployeeList og ActionModal (vis «Glutenfritt», ikke `glutenFree`).
2. **Verifiser AI-oppsettet:** bekreft at modell-identifikatoren `gemini-3.5-flash` i `server.ts` stemmer med gjeldende Gemini-API og at nøkkelen/tieren har tilgang, så AI faktisk kjører i stedet for å falle tilbake til maler. (Modellen er reell — dette er verifisering, ikke en bekreftet feil.)
3. **Rett tegnkoding** i `src/App.tsx` og `server.ts` (æøå), og skrivefeilen «oppfølgninger».
4. **Flytt «Simulert dato»** fra dashbordet til teknisk visning.
5. **Gjør modus-banneret diskret** (kun demo / kun teknisk visning).
6. **Ta «Lederpilot» ut av hovednavigasjonen** (behold bak flagg/teknisk visning).
7. **Demp GDPR-/«HR Vibe»-elementene** til én diskret `PrivacyNotice` der det faktisk trengs.
8. **Mykere mikrocopy** per tabellen i del 5.

Disse alene vil få appen til å føles markant roligere og mer ekte — før noen farger er endret.

---

## 12. Hva som ikke bør gjøres nå

- Ikke endre kode i denne omgangen (dette er analyse/plan).
- Ikke legg til nye funksjoner (kalender, Slack/Teams, HR-integrasjon, ekte bestilling/betaling).
- Ikke gjør en direkte redesign før tokens og noen kjernekomponenter finnes (ellers blir det inkonsistent).
- Ikke koble live Supabase med ekte ansatte før Fase E er verifisert.
- Ikke kall appen produksjonsklar.
- Ikke bruk ekte ansatte i test — bruk demodata/fiktive.
- Ikke dra produktet mot tung HR/personalregister.
- Ikke fjern eller svekk personvern-funksjonaliteten (kun dens ropende *presentasjon*).
- Ikke gjør appen mer kompleks enn nødvendig — hver ny ting skal forsvare seg mot «ro og enkelhet».

---

## 13. Risiko før ekte produksjon

- **Persistensmodell uavklart** (blob vs granulær CRUD) — må besluttes før ekte data lagres; ellers risiko for inkonsistent validering/RLS.
- **AI-oppsett ikke verifisert** — `gemini-3.5-flash` er reelt og gjeldende, men eksakt identifikator og nøkkeltilgang bør bekreftes; ellers faller AI stille tilbake til maler og «ser ut til å virke» uten å gjøre det.
- **Supabase/Auth/RLS ikke live-testet** — RLS-krysstest med ≥ 2 organisasjoner gjenstår (negativtest at A ikke når B, og at uautentisert avvises).
- **Backup/restore/retention ikke besluttet/testet** — frister er utkast (`RETENTION_POLICY.md`), ikke juridisk vedtatt.
- **Rate limiting er in-memory** — må erstattes med plattform-/cache-/DB-basert før bredere bruk.
- **Drift mangler** — sikkerhetshoder, strukturert logging, alarmer, feilsporing.
- **Juridisk** — databehandleravtaler og behandlingsgrunnlag (særlig valgfritt fødselsår/alder) må fullføres; intern informasjonstekst til ansatte finnes i `docs/EMPLOYEE_INFORMATION_TEXT.md` og bør tas i bruk.
- **E-post (Resend)** — domene, avsender og levering ikke verifisert; sending simuleres til det er på plass.
- **Hemmeligheter** — service-role/Resend/Gemini/`CRON_SECRET` kun server-side; kjør `npm run scan:secrets` i CI før deploy.

Disse er i hovedsak allerede identifisert i dine egne `docs/` — styrken er at planen finnes; risikoen er at den ennå ikke er *utført og verifisert live*.

---

## 14. Forslag til neste prompt for implementering

Bruk denne for første implementeringsrunde (Fase A — rydding). Den er bevisst avgrenset og lav-risiko:

> **Oppgave: Fase A — rydding av Ivaretatt (ingen nye funksjoner, ingen redesign ennå).**
> Jobb i `C:\Prosjekter\Apper og Spill\Lederpåminnelse av merkedager\ivaretatt`. Behold all personvern-funksjonalitet; endre bare presentasjon, plassering og tekst, pluss de konkrete feilene under. Hold `npm test`, `npm run lint` og `npm run scan:secrets` grønne, og kjør dem til slutt.
>
> 1. Vis kosthensyn med `FoodPreferenceLabels` overalt (Dashboard-bento, FoodOverview, EmployeeList-merker og valgknapper, ActionModal-oppsummering). Ingen rå enum-nøkler i UI.
> 2. Verifiser AI-oppsettet: bekreft at `model: "gemini-3.5-flash"` i `server.ts` (3 steder) er korrekt gjeldende API-identifikator og at nøkkelen har tilgang. Modellen er reell (Gemini 3.5 Flash, mai 2026); endre bare hvis verifisering viser at identifikatoren er feil.
> 3. Rett tegnkoding (æøå) i `src/App.tsx` (CSV-fødselsår-feil) og `server.ts` (kake-fallback), og «oppfølgninger» → «oppfølginger».
> 4. Flytt «Simulert dato»-kontrollen fra `Dashboard` til teknisk visning (developerMode).
> 5. Gjør modus-banneret diskret: vis det kun i demo eller kun i teknisk visning, ikke som permanent fullbredde-banner i produksjon.
> 6. Ta «Lederpilot» ut av hovednavigasjonen (behold komponenten bak teknisk visning / et miljøflagg).
> 7. Flytt drifts-/diagnostikk (statustabellen i «Ledervarsler», AI-/server-status, systemtester, aktivitetslogg) slik at de kun vises i teknisk visning.
> 8. Erstatt de spredte GDPR-/«HR Vibe»-boksene med én diskret, gjenbrukbar `PrivacyNotice` der det faktisk trengs.
> 9. Oppdater mikrocopy etter tabellen i analysedokumentet (mykere, mindre teknisk).
> Lever en kort changelog over hva som ble flyttet/rettet, og bekreft at testene er grønne. Ikke kall appen produksjonsklar.

Etterfølgende runder: **Fase B** (token-først, så palett/typografi/komponentstil) og **Fase C** (trekk ut `FormField`, `ModalShell`, knapper, `StatusBadge`, `FoodSummaryBadge`, deretter `AppShell` og oppdeling av `App.tsx`).

---

*Slutt på analyse. Ingen kildekode er endret. Anbefalt neste steg: Fase A over.*



