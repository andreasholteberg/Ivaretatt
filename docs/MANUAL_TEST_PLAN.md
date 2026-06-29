# Manuell testplan v0.9

Bruk bare seed-data og en privat testinstans. Den detaljerte live-oppskriften ligger i `docs/SUPABASE_LIVE_TEST.md`.

1. Kjør migrering 001 og 002, opprett Auth-testbrukeren og kjør `seed.sql`.
2. Start i demo uten Supabase-variabler. Bekreft fiktive demoansatte, lokal lagring og ingen innlogging.
3. Start i production uten Supabase-variabler. Bekreft `Supabase er ikke konfigurert.` og at ingen appdata/demoansatte vises.
4. Sett offentlige Supabase-variabler og logg inn med feil passord; bekreft kontrollert norsk feil.
5. Logg inn med riktig passord og test magic link hvis konfigurert.
6. Refresh siden; bekreft at sesjonen og organisasjonsdata beholdes.
7. Opprett en ansatt, refresh, rediger, refresh, deaktiver og slett. Kontroller databasen mellom hvert steg.
8. Opprett, endre, deaktiver og slett en egendefinert merkedag. Kontroller fire varslingspunkter.
9. Forsøk API-kall uten Bearer-token og med utløpt/ugyldig token; forvent 401.
10. Forsøk å sende annen organisasjons-ID i header/state; forvent 403 eller at verdien ignoreres til fordel for medlemskapet.
11. Kjør RLS-krysstest med `supabase/rls_cross_org_test.sql`; verifiser at Organization A/B ikke kan lese eller skrive på tvers.
12. Test bruker uten `organization_members`; forvent `Brukeren er ikke koblet til en organisasjon.`
13. Forsøk `diagnosis`, `notes`, `description`, ukjent kostverdi og ugyldig UUID; forvent 400.
14. Kontroller nettleserbundle og network-fanen: service-role key, Resend key, Gemini key og `CRON_SECRET` må ikke finnes.
15. Åpne Innstillinger og kontroller Auth, Database, Organisasjon, Lagring, E-post og Varslingsendepunkt.
16. Kall cron uten secret og med feil secret; forvent avvist respons.
17. Kall cron med riktig secret på en seed-dato. Kontroller simulert/sendt resultat i `sent_reminders` og teknisk audit.
18. Kall samme cron igjen; kontroller `alreadySent` og ingen duplikatlevering.
19. Aktiver Resend på en intern adresse og kontroller innhold, avsender og lenke.
20. Kjør rate-limit røykprøve på AI eller cron hvis ønskelig; forvent norsk 429-melding ved for mange kall.
21. Logg ut; bekreft at appdata skjules og neste API-kall avvises.
22. Kjør `npm run lint`, `npm test`, `npm run build` og `npm run scan:secrets`.
23. Test ca. 375 px mobilbredde og vanlig desktopbredde uten konsollfeil. Bruk `docs/VISUAL_TEST_CHECKLIST.md`.
24. Dokumenter pass/feil for migrering, seed, Auth, RLS, storage, reminders, Resend/simulering og secret scan.
