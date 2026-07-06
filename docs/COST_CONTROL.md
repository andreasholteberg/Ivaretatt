# AI-kostnadskontroll

M6 legger inn enkel bruksgrense for AI per organisasjon.

```env
AI_MONTHLY_ORG_LIMIT=100
AI_DAILY_ORG_LIMIT=20
```

Telleren er foreløpig in-memory per serverinstans. Den er egnet for privat pilot og én server, men må flyttes til database eller delt cache før bred produksjon med flere instanser.

## Hva telles

For hvert AI-forsøk registreres bare metadata:

- `organizationId`
- feature: `greeting`, `cakeInquiry`, `flowerInquiry`, `vendorSummary`
- provider
- model
- timestamp
- status: `success`, `fallback`, `limited`, `error`
- estimert input-/output-tokenmengde

Prompt og respons lagres ikke.

## Ved grense

Når daglig eller månedlig grense er nådd, returnerer serveren trygg standardmal:

> AI-grensen for perioden er nådd. Du kan fortsatt bruke standardmalen.

Appen skal ikke krasje og leder kan fortsatt kopiere eller sende en vanlig forespørsel.
