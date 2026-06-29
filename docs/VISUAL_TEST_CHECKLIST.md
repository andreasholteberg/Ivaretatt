# Visuell testcheckliste v0.9

Forrige automatiske nettleserverifisering ble blokkert av lokal browser-policy. Bruk denne manuelle sjekklisten i privat test.

## Desktop

1. Åpne appen på vanlig desktopbredde.
2. Bekreft at dashboard laster uten konsollfeil.
3. I demo: bekreft demobanner og fiktive ansatte.
4. I production: bekreft login før appdata vises.
5. Logg inn og bekreft at seed-data fra Supabase vises.
6. Sjekk at vanlig bruker ikke drukner i teknisk status.
7. Slå på teknisk visning og sjekk auth/database/org/storage/e-post/cron-status.

## Innlogging

1. Feil passord gir norsk feil.
2. Riktig passord logger inn.
3. Magic link fungerer eller vises som ikke konfigurert.
4. Logout skjuler appdata.
5. Refresh beholder session når innlogget.

## Ansatte

1. Opprett ny ansatt.
2. Refresh og bekreft at ansatt fortsatt finnes.
3. Rediger ansatt.
4. Deaktiver/slett ansatt.
5. Bekreft at slettede/deaktiverte ansatte ikke vises som aktive.
6. Prøv ukjent kosthensyn eller diagnoseord i import; det skal avvises.

## Merkedager

1. Opprett ny egendefinert merkedag.
2. Bekreft at tittel vises i dashboard.
3. Refresh og bekreft persistence.
4. Deaktiver merkedag.
5. Slett merkedag.
6. Bekreft at custom milestone uten ansatt fungerer.

## Kakeflyt

1. Åpne en matrelevant hendelse.
2. Kontroller aggregert kostoversikt.
3. Generer kakebestilling.
4. Bekreft at ingen navn er koblet til kosthensyn.
5. Bekreft at ekstra notat ikke lagres permanent.
6. Marker kake som bestilt.

## E-postsimulering og reminders

1. Kjør varslingssjekk i demo.
2. Kontroller sendt/simulert/allerede sendt/feil-tall.
3. Kjør samme sjekk to ganger og bekreft deduplisering.
4. I production skal UI-knappen vise at jobben kjøres av serverjobb.
5. Kjør cron manuelt med `CRON_SECRET` fra terminal.

## Mobilbredde

1. Test ca. 375 px bredde.
2. Navigasjon skal være brukbar horisontalt/vertikalt.
3. Modaler skal få plass og kunne lukkes.
4. Ansattliste, dashboardkort og innstillinger skal ikke klippe viktig tekst.
5. Login-skjerm skal være lesbar og fullføre på mobilbredde.

## Feilmeldinger

Bekreft disse visuelt:

- `Supabase er ikke konfigurert.`
- `Du må være innlogget for å bruke produksjonsmodus.`
- `Brukeren er ikke koblet til en organisasjon.`
- `Sesjonen er utløpt. Logg inn på nytt.`
- `For mange forespørsler på kort tid. Prøv igjen litt senere.`

## Sluttkontroll

- Ingen ekte nøkler i browser devtools.
- Ingen service-role key i network.
- Ingen stack traces i production-feil.
- Ingen demodata i production.
- Ingen ekte bestilling sendes til baker/blomster.
- Teknisk visning er nyttig for eier, men ikke forstyrrende for vanlig testbruker.
