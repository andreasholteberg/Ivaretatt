/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { timingSafeEqual } from "node:crypto";
import { CelebrationEvent, FoodSummary, SentReminder } from "./src/types";
import { createEmailService } from "./server/emailService";
import { createAiService } from "./server/ai/aiClient";
import { createVendorInquiryService, validateVendorInquiryInput } from "./server/vendorInquiry";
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

// Render and Cloudflare sit in front of the app in production. Trusting the
// proxy chain lets Express derive req.ip from forwarded client headers for
// fallback rate limiting and operational logging. Authenticated limits still
// prefer hashed bearer tokens, so this is mainly a production-observability
// hardening.
app.set("trust proxy", true);
app.use(express.json());
const rateLimiter = new InMemoryRateLimiter();
const aiService = createAiService(process.env);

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
  const openAiConfigured = !!process.env.OPENAI_API_KEY;
  const anthropicConfigured = !!process.env.ANTHROPIC_API_KEY;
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
    aiProvider: aiService.providerName,
    aiModel: aiService.model,
    openAiConfigured,
    anthropicConfigured,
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
async function getAiRequestContext(req: express.Request, res: express.Response): Promise<{ organizationId: string } | null> {
  if (!isProductionApp()) {
    const organizationId = typeof req.body?.organizationId === "string" && req.body.organizationId.trim()
      ? req.body.organizationId.trim().slice(0, 120)
      : "demo";
    return { organizationId };
  }
  try {
    const auth = await authenticateStorageRequest(req);
    return { organizationId: auth.organizationId };
  } catch (error) {
    const status = error instanceof ApiAuthError ? error.status : 401;
    res.status(status).json({ error: "Innlogging kreves for AI-funksjoner." });
    return null;
  }
}

// API Endpoint to generate employee greetings (bursdag, jubileum, etc.)
app.post("/api/generate-greeting", async (req, res) => {
  if (rejectIfRateLimited(req, res, "ai-greeting", isProductionApp() ? 30 : 180)) return;
  const aiContext = await getAiRequestContext(req, res);
  if (!aiContext) return;
  const { type, firstName, tone, eventType, ageLabel, isMilestoneBirthday } = req.body;

  if (!firstName) {
    return res.status(400).json({ error: "Fornavn er påkrevd." });
  }

  try {
    const result = await aiService.generateGreeting(aiContext.organizationId, {
      firstName: String(firstName),
      eventType: String(eventType || type || "birthday"),
      tone: typeof tone === "string" ? tone : undefined,
      ageLabel: typeof ageLabel === "string" ? ageLabel : undefined,
      isMilestoneBirthday: isMilestoneBirthday === true,
    });
    return res.json(result);
  } catch {
    console.error("AI greeting route error");
    return res.status(500).json({ error: "Hilsen kunne ikke genereres." });
  }
});

// API Endpoint to generate cake/food order emails based on aggregated food preferences
app.post("/api/generate-cake-order", async (req, res) => {
  if (rejectIfRateLimited(req, res, "ai-cake", isProductionApp() ? 30 : 180)) return;
  const aiContext = await getAiRequestContext(req, res);
  if (!aiContext) return;
  const { eventType, peopleCount, foodRequirements, employeeCount } = req.body;

  try {
    const result = await aiService.generateCakeInquiryText(aiContext.organizationId, {
      eventType: String(eventType || "birthday"),
      peopleCount: Number(peopleCount || employeeCount || 10),
      foodRequirements,
    });
    return res.json(result);
  } catch {
    console.error("AI cake inquiry route error");
    return res.status(500).json({ error: "Kakeforespørsel kunne ikke genereres." });
  }
});

// API Endpoint to generate flower order drafts
app.post("/api/generate-flower-order", async (req, res) => {
  if (rejectIfRateLimited(req, res, "ai-flower", isProductionApp() ? 30 : 180)) return;
  const aiContext = await getAiRequestContext(req, res);
  if (!aiContext) return;
  const { eventType, budgetLevel, deliveryContext, type, budget } = req.body;

  try {
    const result = await aiService.generateFlowerInquiryText(aiContext.organizationId, {
      eventType: String(eventType || type || "birthday"),
      budgetLevel: typeof budgetLevel === "string" ? budgetLevel : undefined,
      deliveryContext: typeof deliveryContext === "string" ? deliveryContext : undefined,
      budget: typeof budget === "string" ? budget : undefined,
    });
    return res.json(result);
  } catch {
    console.error("AI flower inquiry route error");
    return res.status(500).json({ error: "Blomsterforespørsel kunne ikke genereres." });
  }
});

app.post("/api/vendor-inquiries/send", async (req, res) => {
  if (rejectIfRateLimited(req, res, "vendor-inquiry", isProductionApp() ? 20 : 80)) return;
  const aiContext = await getAiRequestContext(req, res);
  if (!aiContext) return;

  try {
    const input = validateVendorInquiryInput(req.body);
    const service = createVendorInquiryService(process.env);
    const result = await service.send(input);
    return res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Forespørselen kunne ikke sendes.";
    return res.status(400).json({ error: message });
  }
});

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
