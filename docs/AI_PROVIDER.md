# AI-provider og forespørselsflyt

Ivaretatt bruker AI som en begrenset støttefunksjon for å lage:

- hilsenstekst;
- kake-/matforespørsel;
- blomsterforespørsel;
- kort oppsummering av leverandørforslag.

AI er ikke appens hovedmotor. Uten ekstern AI-nøkkel bruker appen trygge norske standardmaler.

## Provider-valg

Serveren leser:

```env
AI_PROVIDER=mock
AI_MODEL=
GEMINI_API_KEY=
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
```

Støttede verdier:

- `mock` — standardmal/fallback, ingen ekstern AI.
- `gemini` — bruker `GEMINI_API_KEY`.
- `openai` — bruker `OPENAI_API_KEY`.
- `anthropic` — bruker `ANTHROPIC_API_KEY`.

Hvis `AI_PROVIDER` mangler, velges Gemini automatisk bare når `GEMINI_API_KEY` finnes. Ellers brukes `mock`.

Alle nøkler er server-side. De skal aldri ha `VITE_`-prefiks.

## Data som kan sendes til AI

- Hilsen: fornavn, markeringstype, tone og eventuelt `ageLabel` når personverninnstillingene tillater det.
- Kake/mat: antall personer og aggregerte kosthensyn.
- Blomster: markeringstype, budsjettkategori og leveringskontekst.

## Data som ikke skal sendes til AI

- full ansattliste;
- etternavn;
- fødselsår eller full fødselsdato;
- kosthensyn koblet til navn;
- private notater;
- fritekstbeskrivelse for egendefinerte merkedager;
- auditlogger eller CSV-rådata.

## Forespørsel, ikke bestilling

Appen kan sende en leverandørforespørsel via Resend etter eksplisitt lederklikk. Den:

- betaler ikke;
- oppretter ikke ordre;
- antar ikke at leverandør har bekreftet;
- sender ikke uten lederbekreftelse.

Hvis Resend mangler, simuleres sending og ingen e-post går ut.
