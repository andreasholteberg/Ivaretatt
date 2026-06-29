-- Ivaretatt: firmastemme (standard tonefall for hilsener) -- Fase G / G4b.
-- Lagrer kun et kort tekstvalg for standard tonefall (f.eks. "Varm og profesjonell").
-- Ingen sensitive opplysninger. Idempotent: trygg aa kjoere paa nytt.

alter table public.organizations
  add column if not exists default_greeting_tone text;

comment on column public.organizations.default_greeting_tone is
  'Standard tonefall som forhaandsvelges i hilsen-generatoren (firmastemme). Kort tekstvalg, ikke sensitivt.';
