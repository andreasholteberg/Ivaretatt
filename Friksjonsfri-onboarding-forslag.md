# Friksjonsfri onboarding — hvordan slippe at lederen taster inn ansatte

*Analyse og forslag. Mål: minst mulig friksjon for lederen ved oppstart (kjøp) og ved løpende ansettelser. Ingen kode er endret; dette er et forslag.*

---

## 1. Hovedanbefaling (kort)

**Snu dataflyten: la den ansatte fylle ut sin egen miniprofil.**

I dag taster lederen inn alt om alle. Den som faktisk vet bursdagen, kosthensynet og om hen ønsker markering — og som eier samtykket — er den ansatte selv. Løsningen er en liten, lenkbasert «fyll ut selv»-flyt:

- Leder legger inn **maks navn + e-post** (helst bare e-post), eller deler én lenke/QR.
- Hver ansatt får en **30-sekunders lenke** og fyller ut bursdag, kosthensyn og samtykker selv.
- Appen oppdateres direkte, og **purrer de ansatte selv** — ikke lederen.

Dette avlaster lederen fra all datainntasting, gir mer korrekte data, og er personvernmessig sterkere (den ansatte gir og samtykker selv).

---

## 2. Dagens friksjon

Per i dag må lederen, for hver ansatt, manuelt fylle ut et ganske langt skjema: fornavn, etternavn, e-post, fødselsdag, fødselsår (+ samtykke til aldersvisning), startdato, kosthensyn, og flere av/på-valg. For et team på 20 betyr det 20 runder med inntasting av andres person­opplysninger.

Tre problemer:

1. **Tidkrevende og kjedelig** — ren transkriberingsjobb som skalerer dårlig.
2. **Unøyaktig** — lederen *gjetter* ofte: eksakt kosthensyn, om noen vil at bursdagen markeres, om alder kan vises. Dette er nettopp data lederen ikke bør gjette på.
3. **Personvern** — lederen legger inn andres opplysninger og «setter» samtykker på vegne av dem. Selvrapportering er klart bedre rettslig grunnlag.

---

## 3. Prinsipp: «data subject self-service»

Den som eier opplysningen, fyller den ut og samtykker selv. Det er både mindre arbeid for lederen *og* GDPR-idealet. Appens eksisterende personvern-arkitektur (allowlist for kosthensyn, alder beregnet ved behov, samtykkeflagg) passer perfekt til dette — vi flytter bare *hvem* som fyller inn.

---

## 4. Mekanismer (rangert)

### A. Personlig lenke / «magic link» — anbefalt hovedflyt
Leder legger inn navn + e-post (eller limer inn en liste med e-poster). Appen sender hver ansatt en personlig, tidsbegrenset lenke til et lite skjema. Innsending går rett inn i riktig organisasjon og person (lenken bærer identiteten — ingen innlogging for den ansatte). Fungerer både ved kjøp (bulk-invitasjon) og løpende (én ny ansatt om gangen).

### B. Felles invitasjonslenke + QR-kode — lavterskel-alternativ
Én lenke/QR for hele virksomheten. Del den i Slack/Teams, på et oppslag, eller i velkomstpakken. Ansatt åpner, fyller ut, sender inn → havner i organisasjonen (eventuelt til en rask godkjenning hos leder). **Null forarbeid for lederen** — ikke engang e-postlisten. Veldig bra ved utrulling rett etter kjøp.

### C. Del av ansettelses-/onboardingflyten — mest «usynlig»
Legg lenken der nyansatte allerede gjør ting: velkomst-e-posten, onboarding-sjekklisten, eller signeringsverktøyet (f.eks. ved kontraktsignering). Da fyller den nyansatte ut profilen som ett naturlig steg i oppstarten, uten at lederen løfter en finger.

### D. CSV-/regnearkimport — for migrering ved kjøp (finnes allerede)
Hvis virksomheten allerede har en liste (navn, e-post, startdato) kan den importeres. Reduserer tasting, men lederen må samle dataene. **Best kombinert med A:** importer navn/e-post, og send automatisk «fyll ut resten selv»-invitasjon for det sensitive (bursdag, kosthensyn, samtykke).

### E. HR-system-kobling — forsiktig, ikke prioritert
Navn og startdato *kan* hentes fra et HR-system. Men bursdag, kosthensyn og samtykke ligger sjelden der og er samtykke-sensitivt — det bør være selvrapportert. Eventuelt senere, kun for navn/startdato.

**Anbefalt kombinasjon:** B (felles lenke/QR) som lettest mulig start + A (personlige lenker) som hovedflyt + D (import) for migrering. C når dere har en onboardingrutine å henge det på.

---

## 5. Skjemaet den ansatte fyller ut

Skal være **lite, mobilvennlig og ta ~30 sekunder.** Opt-in, ikke opt-out.

- **Fornavn** (forhåndsutfylt hvis leder la inn navn).
- **Bursdag** — dag og måned.
- **Fødselsår** *(valgfritt)* + en tydelig hake: «Det er greit at alderen min vises i bursdagspåminnelser.» (styrer `ageDisplayEnabled`).
- **Kosthensyn** — de faste valgene som chips (glutenfritt, vegetar, …) + «ønsker ikke matmarkering».
- **«Vil du at vi markerer bursdagen din?»** (styrer `wantsMarking`) — opt-in.
- **Startdato** *(valgfritt / forhåndsutfylt)* for arbeidsjubileum.
- En kort «hvorfor»-linje + personvern-linje: «Vi bruker dette bare til å markere dagene dine slik *du* ønsker. Du kan endre eller trekke det tilbake når som helst.»

Kun fornavn er egentlig påkrevd; alt annet er frivillig. Den ansatte kan åpne samme lenke senere og **oppdatere selv** (f.eks. nytt kosthensyn).

---

## 6. Leder-siden — kontroll uten tasting

- **Statusoversikt:** «invitert / fylt ut / mangler» per ansatt, slik at lederen ser fremdrift på ett blikk.
- **Appen purrer de ansatte** (vennlig), ikke lederen.
- **Valgfritt godkjenningssteg:** innsendinger kan lande som «til godkjenning» og legges til med ett klikk — lederen beholder kontroll uten å taste.
- Lederen kan fortsatt redigere ved behov.
- I tom-app/onboarding (som nå finnes på Oversikt) bør **«Inviter de ansatte til å fylle ut selv» være den primære knappen**, foran «legg til manuelt».

---

## 7. Personvern som fordel (ikke bare plikt)

Selvrapportering gir:
- **Riktig rettslig grunnlag** — den ansatte gir opplysningene og samtykker selv til markering og aldersvisning.
- **Mer presise samtykker** — ingen gjetting fra leder.
- Allowlist, dataminimering og «alder beregnes ved behov» beholdes uendret.

Dette kan til og med være et **salgspoeng**: «ansatte fyller ut selv og styrer hva som markeres».

---

## 8. Friksjon for den ansatte (også viktig)

Hvis dette skal funke, må det være null friksjon også for den ansatte:
- **Ingen innlogging** — lenken er identiteten (signert, utløpende token).
- **Mobil-først**, ett skjermbilde, ~30 sekunder.
- **Tydelig verdi:** «så arbeidsplassen kan feire deg slik du vil».
- **Opt-in** på alt sensitivt; lett å hoppe over felt.

---

## 9. Teknisk skisse (kort, mot dagens arkitektur)

Realistisk å bygge på det som finnes:
- En **token-scoped, offentlig** side/endepunkt (ingen Supabase-innlogging for den ansatte). Tokenet binder innsendingen til riktig organisasjon (og person ved personlig lenke).
- Innsending **gjenbruker server-validering og allowlist** (samme som dagens `validateEmployeeInput`), så ingen sensitive felt eller fritekst slipper inn.
- Innsendinger kan gå til en **`pending`-tilstand** for valgfri lederbekreftelse, eller rett inn.
- **Magic-link-token:** signert og tidsbegrenset. E-post via eksisterende Resend-oppsett.
- Ingen nye sensitive datatyper — bare en ny *inngang* til de samme feltene.

---

## 10. Trinnvis innføring (MVP → mer)

1. **MVP:** felles invitasjonslenke + QR → selvbetjent skjema → innsendinger til en liste lederen godkjenner med ett klikk. Minst infrastruktur (trenger ikke per-person-e-post).
2. **Neste:** personlige magic-link-invitasjoner + statusoversikt + automatisk vennlig purring.
3. **Senere:** onboarding-/HR-integrasjon (C/E) for navn og startdato.

---

## 11. Hva som ikke bør gjøres

- Ikke tving innlogging på de ansatte.
- Ikke samle mer enn nødvendig (hold skjemaet kort).
- Ikke gjør markering/aldersvisning til opt-out — hold det opt-in.
- Ikke hent fra kalender/e-post automatisk (personvern-fiendtlig, av-merke).
- Ikke flytt friksjonen fra leder til ansatt med et langt skjema — 30 sekunder er målet.

---

## 12. Oppsummert

Lederen går fra **«taste inn alt for alle»** til **«del én lenke (eller lim inn e-poster) én gang»** — så gjør appen resten: samler inn, purrer, og holder profilene oppdatert via de ansatte selv. Ved løpende ansettelser fyller den nyansatte ut sin egen profil som et naturlig steg i oppstarten. Det er den mest friksjonsfrie — og mest personvernvennlige — veien.
