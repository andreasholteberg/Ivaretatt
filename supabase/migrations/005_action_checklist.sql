-- Ivaretatt: sjekkliste-state per markering (Fase G / G1).
-- Lagrer KUN strukturerte avkrysninger (hilsen/mat/kosthensyn/blomster) og et
-- valgfritt "ansvarlig"-navn (hvem i teamet som ordner det) som jsonb paa selve
-- handlingen. Ingen helse-, diagnose- eller fritekstnotater om den som feires --
-- de feltnavnene avvises allerede serverside (rejectSensitiveFieldsDeep).
-- Idempotent: trygg aa kjoere paa nytt.

alter table public.action_tasks
  add column if not exists checklist jsonb not null default '{}'::jsonb;

comment on column public.action_tasks.checklist is
  'Strukturert sjekkliste for markeringen: {greeting,food,dietary,flowers: bool, assignedTo?: text}. Operasjonell metadata, ikke sensitive personopplysninger.';
