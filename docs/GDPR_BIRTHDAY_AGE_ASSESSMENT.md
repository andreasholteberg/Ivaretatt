# GDPR-notat: fødselsår og alder i bursdagsvarsler

Dette er et produktnotat, ikke juridisk rådgivning.

## Vurdering

Fødselsår er en ekstra personopplysning sammenlignet med dag/måned. Det kan gjøre en person lettere identifiserbar og bør derfor bare brukes når formålet er tydelig, ansatte er informert, og virksomheten har et dokumentert behandlingsgrunnlag.

## Valgt produktregel

- Standard organisasjonsmodus: `never`.
- Standard ansattinnstilling: `ageDisplayEnabled = false`.
- Alder beregnes ved behov og lagres ikke.
- Bare avledet label, for eksempel `40 år`, kan sendes til e-post/AI.
- Rått `birth_year` sendes ikke til e-post, AI eller audit.
- Milepælsaldre kan konfigureres, standard `[30, 40, 50, 60]`.
- Manuell `birthday_priority` er et lederflagg og inneholder ikke fødselsår.

## Må avklares før reell bruk

- behandlingsgrunnlag;
- informasjonstekst til ansatte;
- rutine for innsyn, retting og sletting;
- retention-frister;
- hvem i virksomheten kan endre alderpolicy og ansattinnstilling.
