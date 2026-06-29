/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { timingSafeEqual } from "node:crypto";
import { CelebrationEvent, FoodSummary, SentReminder } from "./src/types";
import { createEmailService } from "./server/emailService";
import { RequestReminderRepository, runReminderCheck } from "./server/reminderService";
import { ApiAuthError, authenticateStorageRequest, type AuthenticatedContext } from "./server/auth";
import { checkSupabaseConnection, createSupabaseServiceClient, getSupabaseServerConfig } from "./server/supabaseClient";
import { SupabaseStorageRepository } from "./server/supabaseStorageRepository";
import { SupabaseReminderRepository } from "./server/supabaseReminderRepository";
import { rejectSensitiveFieldsDeep, ValidationError, validateCustomMilestoneInput, validateEmployeeInput, validateUuid } from "./server/validation";
import { getRateLimitKey, InMemoryRateLimiter, RATE_LIMIT_MESSAGE } from "./server/rateLimit";
import type { PersistedAppState } from "./src/types";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json());
const rateLimiter = new InMemoryRateLimiter();

// Lazy-loaded Gemini AI client to prevent startup crashes if key is missing
let aiClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === "MY_GEMINI_API_KEY" || key === "") {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "ivaretatt-server",
        },
      },
    });
  }
  return aiClient;
}

// --------------------------------------------------------------------
// API ROUTES
// --------------------------------------------------------------------

// Health check and environment diagnostic
function isProductionApp(): boolean {
  return process.env.VITE_APP_MODE === "production" || process.env.NODE_ENV === "production";
}

function getClientErrorMessage(error: unknown, productionFallback: string): string {
  if (isProductionApp()) return productionFallback;
  return error instanceof Error ? error.message : productionFallback;
}

function rejectIfRateLimited(
  request: express.Request,
  response: express.Response,
  scope: string,
  maxRequests: number,
  windowMs = 60_000
): boolean {
  const result = rateLimiter.check({
    key: getRateLimitKey(request, scope),
    maxRequests,
    windowMs,
  });
  if (result.allowed) return false;
  response.status(429).json({ error: RATE_LIMIT_MESSAGE });
  return true;
}

app.get("/api/health", async (_req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY";
  const fromEmailConfigured = !!process.env.FROM_EMAIL;
  const emailConfigured = process.env.EMAIL_PROVIDER === "resend" && !!process.env.RESEND_API_KEY && fromEmailConfigured;
  const supabaseConfig = getSupabaseServerConfig();
  const databaseConnected = supabaseConfig
    ? await checkSupabaseConnection(createSupabaseServiceClient(supabaseConfig)).catch(() => false)
    : false;
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    geminiConfigured: hasKey,
    emailConfigured,
    emailMode: emailConfigured ? "resend" : "simulated",
    fromEmailConfigured,
    reminderEndpointProtected: !!process.env.CRON_SECRET,
    supabaseConfigured: !!supabaseConfig,
    databaseConnected,
    appUrl: process.env.APP_BASE_URL || "http://localhost:3000",
  });
});

function hasValidCronSecret(request: express.Request): boolean {
  const expected = process.env.CRON_SECRET || "";
  const bearer = request.headers.authorization?.startsWith("Bearer ")
    ? request.headers.authorization.slice(7)
    : "";
  const received = String(request.headers["x-cron-secret"] || bearer);
  if (!expected || expected.length !== received.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}

// Demo mode accepts request-scoped sample data. Production reads every organization,
// event and recipient from Supabase and trusts only the server-side CRON_SECRET.
app.post("/api/reminders/run", async (req, res) => {
  if (rejectIfRateLimited(req, res, "reminders-run", isProductionApp() ? 10 : 60)) return;
  if (isProductionApp()) {
    if (!process.env.CRON_SECRET) {
      return res.status(503).json({ error: "CRON_SECRET mangler. Varslingsendepunktet er deaktivert." });
    }
    if (!hasValidCronSecret(req)) {
      return res.status(401).json({ error: "Ugyldig cron-autentisering." });
    }

    const today = typeof req.body?.today === "string" ? req.body.today : new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) return res.status(400).json({ error: "Datoen er ugyldig." });
    const config = getSupabaseServerConfig();
    if (!config) return res.status(503).json({ error: "Supabase-serverkonfigurasjon mangler." });
    try {
      const repository = new SupabaseReminderRepository(createSupabaseServiceClient(config));
      const organizationIds = await repository.listOrganizationIds();
      const emailService = createEmailService(process.env);
      const totals = { sent: 0, simulated: 0, alreadySent: 0, failed: 0 };
      const organizations: Array<{ organizationId: string; status: "ok" | "failed" }> = [];
      for (const organizationId of organizationIds) {
        try {
          const result = await runReminderCheck({
            organizationId,
            today,
            actionUrl: process.env.APP_BASE_URL,
          }, { repository, emailService });
          totals.sent += result.sent;
          totals.simulated += result.simulated;
          totals.alreadySent += result.alreadySent;
          totals.failed += result.failed;
          organizations.push({ organizationId, status: "ok" });
        } catch {
          totals.failed += 1;
          organizations.push({ organizationId, status: "failed" });
          console.error("[Ivaretatt reminders failed]", { organizationId });
        }
      }
      return res.json({ ...totals, organizationCount: organizationIds.length, organizations });
    } catch (error) {
      console.error("[Ivaretatt reminder job failed]");
      return res.status(500).json({ error: getClientErrorMessage(error, "Varslingssjekken feilet.") });
    }
  }

  const body = req.body as {
    organizationId?: string;
    today?: string;
    events?: CelebrationEvent[];
    sentReminders?: SentReminder[];
    recipientEmail?: string;
    foodSummary?: FoodSummary;
    actionUrl?: string;
  };
  if (!body.organizationId || !body.today || !/^\d{4}-\d{2}-\d{2}$/.test(body.today)
    || !body.recipientEmail || !/^\S+@\S+\.\S+$/.test(body.recipientEmail)
    || !Array.isArray(body.events) || !Array.isArray(body.sentReminders)) {
    return res.status(400).json({ error: "Ugyldig eller ufullstendig varslingsforespørsel." });
  }
  if (body.events.length > 1000 || body.sentReminders.length > 5000) {
    return res.status(413).json({ error: "Varslingsforespørselen er for stor." });
  }

  try {
    const repository = new RequestReminderRepository({
      organizationId: body.organizationId,
      events: body.events,
      sentReminders: body.sentReminders,
      recipientEmail: body.recipientEmail,
      foodSummary: body.foodSummary,
    });
    const emailService = createEmailService(process.env);
    const result = await runReminderCheck({
      organizationId: body.organizationId,
      today: body.today,
      actionUrl: body.actionUrl || process.env.APP_BASE_URL,
    }, { repository, emailService });
    return res.json(result);
  } catch (error) {
    console.error("[Ivaretatt reminders failed]", { organizationId: body.organizationId });
    return res.status(500).json({ error: getClientErrorMessage(error, "Varslingssjekken feilet.") });
  }
});

function assertStatePayload(value: unknown): asserts value is PersistedAppState {
  rejectSensitiveFieldsDeep(value);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ValidationError("Tilstanden må være et objekt.");
  const state = value as Partial<PersistedAppState>;
  if (!state.organization || typeof state.organization.id !== "string"
    || !Array.isArray(state.employees) || !Array.isArray(state.customMilestones)
    || !Array.isArray(state.auditLogs) || !Array.isArray(state.sentReminders)
    || !state.handledEventsMap || typeof state.handledEventsMap !== "object") {
    throw new ValidationError("Tilstanden er ufullstendig.");
  }
}

type StorageHandler = (
  request: express.Request,
  response: express.Response,
  auth: AuthenticatedContext,
  repository: SupabaseStorageRepository,
) => Promise<void>;

function storageRoute(handler: StorageHandler) {
  return async (request: express.Request, response: express.Response) => {
    if (!isProductionApp()) {
      response.status(409).json({ error: "Demo bruker lokal lagring og har ikke et åpent storage-API." });
      return;
    }
    try {
      const auth = await authenticateStorageRequest(request);
      if (request.method !== "GET" && rejectIfRateLimited(request, response, `storage-write:${auth.organizationId}`, 120)) return;
      const config = getSupabaseServerConfig();
      if (!config) throw new ApiAuthError("Supabase er ikke konfigurert.", 503);
      const repository = new SupabaseStorageRepository(createSupabaseServiceClient(config));
      await handler(request, response, auth, repository);
    } catch (error) {
      if (error instanceof ApiAuthError || error instanceof ValidationError) {
        response.status(error.status).json({ error: error.message });
        return;
      }
      console.error("[Ivaretatt storage API failed]", { path: request.path });
      response.status(500).json({ error: getClientErrorMessage(error, "Storage-API feilet.") });
    }
  };
}

app.get("/api/storage/state", storageRoute(async (_request, response, auth, repository) => {
  response.json(await repository.loadState(auth.organizationId, auth.user.id));
}));

app.post("/api/storage/state", storageRoute(async (request, response, auth, repository) => {
  assertStatePayload(request.body);
  if (request.body.organization.id !== auth.organizationId) throw new ApiAuthError("Tilgang til annen organisasjon er avvist.", 403);
  await repository.saveState(auth.organizationId, auth.user.id, request.body);
  response.status(204).end();
}));

app.post("/api/storage/employees", storageRoute(async (request, response, auth, repository) => {
  const input = validateEmployeeInput(request.body);
  response.status(201).json(await repository.createEmployee(auth.organizationId, auth.user.id, input));
}));

app.patch("/api/storage/employees/:id", storageRoute(async (request, response, auth, repository) => {
  const employeeId = validateUuid(request.params.id, "Ansatt-ID");
  const patch = validateEmployeeInput(request.body, true);
  response.json(await repository.updateEmployee(auth.organizationId, auth.user.id, employeeId, patch));
}));

app.delete("/api/storage/employees/:id", storageRoute(async (request, response, auth, repository) => {
  const employeeId = validateUuid(request.params.id, "Ansatt-ID");
  await repository.deleteEmployee(auth.organizationId, auth.user.id, employeeId);
  response.status(204).end();
}));

app.post("/api/storage/custom-milestones", storageRoute(async (request, response, auth, repository) => {
  const input = validateCustomMilestoneInput(request.body);
  response.status(201).json(await repository.createCustomMilestone(auth.organizationId, auth.user.id, input));
}));

app.patch("/api/storage/custom-milestones/:id", storageRoute(async (request, response, auth, repository) => {
  const milestoneId = validateUuid(request.params.id, "Merkedag-ID");
  const patch = validateCustomMilestoneInput(request.body, true);
  response.json(await repository.updateCustomMilestone(auth.organizationId, auth.user.id, milestoneId, patch));
}));

app.delete("/api/storage/custom-milestones/:id", storageRoute(async (request, response, auth, repository) => {
  const milestoneId = validateUuid(request.params.id, "Merkedag-ID");
  await repository.deleteCustomMilestone(auth.organizationId, auth.user.id, milestoneId);
  response.status(204).end();
}));

// Krev innlogget Supabase-session for AI-endepunkter i produksjon. Demo har ingen
// ekte data og er åpent for enkel testing; rate-limiting gjelder i begge moduser.
async function requireAiAuth(req: express.Request, res: express.Response): Promise<boolean> {
  if (!isProductionApp()) return true;
  try {
    await authenticateStorageRequest(req);
    return true;
  } catch (error) {
    const status = error instanceof ApiAuthError ? error.status : 401;
    res.status(status).json({ error: "Innlogging kreves for AI-funksjoner." });
    return false;
  }
}

// API Endpoint to generate employee greetings (bursdag, jubileum, etc.)
app.post("/api/generate-greeting", async (req, res) => {
  if (rejectIfRateLimited(req, res, "ai-greeting", isProductionApp() ? 30 : 180)) return;
  if (!(await requireAiAuth(req, res))) return;
  const { type, firstName, tone, eventType, ageLabel, isMilestoneBirthday } = req.body;

  if (!firstName) {
    return res.status(400).json({ error: "Fornavn er påkrevd." });
  }

  // Ensure only the first word/first name is used to avoid last name leaks
  const cleanFirstName = firstName.trim().split(/\s+/)[0];
  const finalType = eventType || type || "Bursdag";
  const cleanAgeLabel = typeof ageLabel === "string" && /^\d{1,3} år$/.test(ageLabel.trim())
    ? ageLabel.trim()
    : undefined;
  const cleanMilestone = isMilestoneBirthday === true;

  const ai = getGenAI();
  if (!ai) {
    // Graceful fallback when Gemini key is missing or not configured yet
    const fallbackText = getFallbackGreeting(finalType, cleanFirstName, tone, undefined, cleanAgeLabel, cleanMilestone);
    return res.json({
      text: fallbackText,
      source: "fallback (AI ikke konfigurert)",
    });
  }

  try {
    const eventLabel = finalType === "birthday" || finalType === "Bursdag" ? "bursdag" : finalType === "anniversary" || finalType === "Arbeidsjubileum" ? "arbeidsjubileum" : "en merkedag";
    const ageContext = eventLabel === "bursdag" && cleanAgeLabel
      ? `Personen fyller ${cleanAgeLabel}. Ikke nevn fødselsår.`
      : "";
    const milestoneContext = eventLabel === "bursdag" && cleanMilestone
      ? "Dette er en rund dag/milepælsbursdag, så tonen kan være litt ekstra varm uten å bli privat."
      : "";
    const prompt = `Lag en kort, varm og profesjonell hilsen på norsk til en ansatt som har ${eventLabel}. 
Fornavnet til den ansatte er "${cleanFirstName}". 
Tonaliteten skal være ${tone || "varm og vennlig"}. 
${ageContext}
${milestoneContext}
Hold teksten kort (maks 3 setninger), personlig men profesjonell. 
Vennligst returner kun selve hilsenen, klar til å kopieres, uten hermetegn eller introduksjonstekst.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Du er en omtenksom og profesjonell HR-leder som skriver korte, varme og hyggelige hilsener på feilfri norsk.",
        temperature: 0.7,
      },
    });

    const text = response.text?.trim() || getFallbackGreeting(finalType, cleanFirstName, tone, undefined, cleanAgeLabel, cleanMilestone);
    res.json({ text, source: "gemini-3.5-flash" });
  } catch (error: any) {
    console.error("Gemini greeting error");
    res.json({
      text: getFallbackGreeting(finalType, cleanFirstName, tone, undefined, cleanAgeLabel, cleanMilestone),
      source: "fallback (error)",
    });
  }
});

// Helper for backend privacy filtering (GDPR-compliance)
function privacyFilterForAI(text: string): string {
  if (!text) return "";
  let cleaned = text;

  const sensitiveMap: [RegExp, string][] = [
    [/diagnose/gi, "kosthensyn"],
    [/allergi[a-z]*/gi, "kosthensyn"],
    [/intoleran[a-z]*/gi, "kostbehov"],
    [/cøliaki/gi, "glutenfritt kostbehov"],
    [/syk[a-z]*/gi, "hensyn"],
    [/lege[a-z]*/gi, "kontorleder"],
    [/medisin[a-z]*/gi, "mat"],
  ];

  sensitiveMap.forEach(([regex, replacement]) => {
    cleaned = cleaned.replace(regex, replacement);
  });

  return cleaned.replace(/\s+/g, " ").trim();
}

// API Endpoint to generate cake/food order emails based on aggregated food preferences
app.post("/api/generate-cake-order", async (req, res) => {
  if (rejectIfRateLimited(req, res, "ai-cake", isProductionApp() ? 30 : 180)) return;
  if (!(await requireAiAuth(req, res))) return;
  const { eventType, peopleCount, foodRequirements, employeeCount } = req.body;

  // Reconstruct safely
  const count = peopleCount || employeeCount || 10;
  const finalType = eventType || "birthday";

  let summary = "";
  if (foodRequirements) {
    const parts: string[] = [];
    if (foodRequirements.glutenFree > 0) parts.push(`${foodRequirements.glutenFree} glutenfri`);
    if (foodRequirements.dairyFree > 0) parts.push(`${foodRequirements.dairyFree} melkefri`);
    if (foodRequirements.lactoseFree > 0) parts.push(`${foodRequirements.lactoseFree} laktosefri`);
    if (foodRequirements.nutFree > 0) parts.push(`${foodRequirements.nutFree} nøttefri`);
    if (foodRequirements.vegetarian > 0) parts.push(`${foodRequirements.vegetarian} vegetar`);
    if (foodRequirements.vegan > 0) parts.push(`${foodRequirements.vegan} vegansk`);
    if (foodRequirements.noFoodCelebration > 0) parts.push(`${foodRequirements.noFoodCelebration} ønsker ikke kake/mat`);
    summary = parts.length > 0 ? parts.join(", ") : "Ingen særskilte kostbehov.";
  } else {
    summary = "Ingen særskilte kostbehov.";
  }

  const ai = getGenAI();
  if (!ai) {
    const fallback = getFallbackCakeOrder(count, summary);
    return res.json({ text: fallback, source: "fallback (AI ikke konfigurert)" });
  }

  try {
    const prompt = `Lag en profesjonell og hyggelig bestillingstekst eller e-post på norsk for å bestille kake eller bakverk til en markering i bedriften vår.
Antall personer: ca. ${count} personer.
Kosthensyn som må ivaretas (VIKTIG!): ${summary}

Be leverandøren om å foreslå en god løsning som dekker disse hensynene, og spør om pris og bekreftelse på leveringstidspunkt.
Returner kun selve e-posten/bestillingsteksten uten emnefelt eller introduksjonstekst, klar for kopiering.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Du er en effektiv kontorleder som bestiller kake eller mat. Du snakker feilfri, høflig norsk og er nøye med kosthensyn.",
        temperature: 0.5,
      },
    });

    const text = response.text?.trim() || getFallbackCakeOrder(count, summary);
    res.json({ text, source: "gemini-3.5-flash" });
  } catch (error: any) {
    console.error("Gemini cake order error");
    res.json({
      text: getFallbackCakeOrder(count, summary),
      source: "fallback (error)",
    });
  }
});

// API Endpoint to generate flower order drafts
app.post("/api/generate-flower-order", async (req, res) => {
  if (rejectIfRateLimited(req, res, "ai-flower", isProductionApp() ? 30 : 180)) return;
  if (!(await requireAiAuth(req, res))) return;
  const { eventType, budgetLevel, deliveryContext, type, budget } = req.body;

  const finalType = eventType || type || "birthday";
  const finalBudget = budgetLevel === "low" ? "300 kr" : budgetLevel === "high" ? "800 kr" : budget || "500 kr";
  const contextText = deliveryContext === "workplace" ? "kontorlevering" : "hjemmelevering";

  const ai = getGenAI();
  if (!ai) {
    const fallback = getFallbackFlowerOrder(finalType, finalBudget, contextText);
    return res.json({ text: fallback, source: "fallback (AI ikke konfigurert)" });
  }

  try {
    const prompt = `Lag en høflig og profesjonell bestillingsforespørsel på norsk til en lokal blomsterbutikk.
Forespørselen gjelder en oppmerksomhet/bukett til en ansatt som markerer: ${finalType === "birthday" || finalType === "Bursdag" ? "bursdag" : finalType === "anniversary" || finalType === "Arbeidsjubileum" ? "arbeidsjubileum" : "merkedag"}.
Budsjett: ca. ${finalBudget}.
Levering/henting: Ønskes som ${contextText}.

Spør om de kan klargjøre buketten til henting eller levere den, og be om forslag til en pen bukett som passer anledningen.
Returner kun selve bestillingsteksten uten introduksjonstekst, klar for kopiering.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Du er en høflig leder som bestiller blomster til en ansatt. Du snakker feilfri og hyggelig norsk.",
        temperature: 0.5,
      },
    });

    const text = response.text?.trim() || getFallbackFlowerOrder(finalType, finalBudget, contextText);
    res.json({ text, source: "gemini-3.5-flash" });
  } catch (error: any) {
    console.error("Gemini flower order error");
    res.json({
      text: getFallbackFlowerOrder(finalType, finalBudget, contextText),
      source: "fallback (error)",
    });
  }
});

// Helper fallbacks when AI is offline or key is missing
function getFallbackGreeting(type: string, firstName: string, tone?: string, customEventName?: string, ageLabel?: string, isMilestoneBirthday?: boolean): string {
  const t = tone ? tone.toLowerCase() : "varm";
  if (type === "Bursdag" || type === "birthday") {
    const birthdayContext = ageLabel ? ` med ${ageLabel}` : "";
    const milestoneSentence = isMilestoneBirthday ? " Dette er en ekstra fin milepæl, og vi håper dagen blir akkurat så god som du fortjener." : "";
    if (t.includes("munter") || t.includes("gøy")) {
      return `Hipp hurra og gratulerer så mye${birthdayContext}, ${firstName}! Håper dagen din blir fylt med masse kake, glede og fine stunder.${milestoneSentence} Vi er kjempeglade for å ha deg på teamet!`;
    }
    return `Kjære ${firstName}. Gratulerer så mye${birthdayContext}! Vi håper du får en fantastisk feiring sammen med dine nære, og vi setter utrolig stor pris på den flotte innsatsen du gjør hver dag.${milestoneSentence}`;
  } else if (type === "Arbeidsjubileum" || type === "anniversary") {
    return `Kjære ${firstName}. Gratulerer så mye med arbeidsjubileet! Tusen takk for ditt engasjement, din lojalitet og det fantastiske bidraget du har gitt til arbeidsmiljøet vårt gjennom disse årene. Vi ser frem til veien videre sammen!`;
  } else {
    return `Kjære ${firstName}. Gratulerer så mye med markeringen av ${customEventName || "merkedagen din"}! Vi feirer deg med glede i dag og setter utrolig stor pris på alt du gjør for oss på arbeidsplassen.`;
  }
}

function getFallbackCakeOrder(count: number, summary: string): string {
  return `Hei! 

Vi ønsker å bestille en kake til en bursdagsmarkering hos oss for cirka ${count || 10} personer. 

For å ivareta alle på teamet vårt, må vi passe på følgende kosthensyn:
${summary || "- Vanlige matpreferanser gjelder."}

Har dere en kake eller en kombinasjon av kaker/bakverk som vil passe godt til dette utvalget? 

Vi ønsker gjerne å hente dette, eller få det levert dersom dere tilbyr utkjøring. Gi oss gjerne en tilbakemelding på hva dere anbefaler, samt pris.

Vennlig hilsen,
[Leder / Bedriftsnavn]`;
}

function getFallbackFlowerOrder(type: string, budget: string, context?: string): string {
  return `Hei!

Vi ønsker å bestille en flott blomsterbukett til en ansatt som markerer ${type ? type.toLowerCase() : "en merkedag"}.

Budsjettet vårt er på ca. ${budget || "500 kr"}.
Levering: Foretrekkes levert til kontor (${context || "kontorlevering"}).

Kan dere sette sammen en dekorativ bukett som passer for anledningen? Vi vil gjerne vite om den kan hentes hos dere eller om dere tilbyr levering til vår bedriftsadresse.

Vennlig hilsen,
[Leder / Bedriftsnavn]`;
}

// --------------------------------------------------------------------
// VITE OR STATIC FILE SERVING
// --------------------------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { port: Number(process.env.HMR_PORT || PORT + 1) },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Ivaretatt API] Server kjører på http://localhost:${PORT}`);
  });
}

startServer();
