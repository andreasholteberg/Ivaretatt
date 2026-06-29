# Data inventory for Ivaretatt

Dette er en teknisk oversikt for produktutvikling og DPIA-/GDPR-arbeid. Den er ikke juridisk rådgivning.

## Organisasjon

- `organizations`: navn, aldersvisningspolicy for bursdagsvarsler, milepælsaldre.
- `organization_locations`: kontoradresse for lokale leverandørforslag.
- `organization_members`: rolle og valgfri varslingsadresse for leder.

## Ansatte

- `employees`: fornavn, etternavn, valgfri e-post, aktiv/deaktiv, feiringsvalg, matmarkering, `age_display_enabled`, `birthday_priority`.
- `employee_dates`: bursdag som dag/måned, valgfritt `birth_year`, startdato for arbeidsjubileum.
- `food_preferences`: allowlistede praktiske kostvalg. Diagnoser og helsenotater skal ikke registreres.

## Hendelser og varsler

- `custom_milestones`: egendefinerte merkedager med tittel, kategori, dato og om den er relevant for mat/blomster/hilsen.
- `reminder_schedules`: varslingspunkter 14, 7, 1 og 0 dager før.
- `sent_reminders`: teknisk deduplisering av sendte/simulerte varsler.
- `action_tasks`: status for oppfølging.
- `audit_logs`: teknisk handling, objekt-ID, status og count-only metadata.

## Avledede data

Beregnet alder lagres ikke. Når både organisasjons- og ansattinnstilling tillater det, beregnes alder fra `birth_year` + bursdag + målår og sendes videre som kort label, for eksempel `40 år`. Rått fødselsår skal ikke sendes til e-post, AI eller audit.
