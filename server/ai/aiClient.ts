import { aiUsageStore, estimateTokens, getAiUsageLimits, InMemoryAiUsageStore } from "./aiUsage";
import type {
  AiEnvironment,
  AiFeature,
  AiGenerationResult,
  AiProvider,
  AiProviderName,
  AiTextRequest,
  FoodRequirementSummary,
  GenerateCakeInquiryInput,
  GenerateFlowerInquiryInput,
  GenerateGreetingInput,
  SummarizeVendorSuggestionInput,
} from "./types";
import { createAnthropicProvider } from "./providers/anthropicProvider";
import { createGeminiProvider } from "./providers/geminiProvider";
import { createMockProvider } from "./providers/mockProvider";
import { createOpenAiProvider } from "./providers/openAiProvider";

const AI_LIMIT_MESSAGE = "AI-grensen for perioden er nådd. Du kan fortsatt bruke standardmalen.";

type ProviderOverrides = Partial<Record<AiProviderName, AiProvider>>;

function hasSecret(value: string | undefined): value is string {
  return !!value && value.trim().length > 0 && !value.includes("<") && value !== "MY_GEMINI_API_KEY";
}

function normalizeProviderName(value: string | undefined): AiProviderName | undefined {
  if (value === "gemini" || value === "openai" || value === "anthropic" || value === "mock") return value;
  return undefined;
}

function selectProviderName(environment: AiEnvironment): AiProviderName {
  const configured = normalizeProviderName(environment.AI_PROVIDER);
  if (configured) return configured;
  return hasSecret(environment.GEMINI_API_KEY) ? "gemini" : "mock";
}

function createProvider(
  environment: AiEnvironment,
  fetchImplementation: typeof fetch,
  overrides: ProviderOverrides = {}
): AiProvider {
  const selected = selectProviderName(environment);
  if (overrides[selected]) return overrides[selected]!;
  if (selected === "gemini" && hasSecret(environment.GEMINI_API_KEY)) {
    return createGeminiProvider(environment.GEMINI_API_KEY, environment.AI_MODEL || "gemini-3.5-flash");
  }
  if (selected === "openai" && hasSecret(environment.OPENAI_API_KEY)) {
    return createOpenAiProvider(environment.OPENAI_API_KEY, environment.AI_MODEL || "gpt-4o-mini", fetchImplementation);
  }
  if (selected === "anthropic" && hasSecret(environment.ANTHROPIC_API_KEY)) {
    return createAnthropicProvider(environment.ANTHROPIC_API_KEY, environment.AI_MODEL || "claude-3-5-haiku-latest", fetchImplementation);
  }
  return overrides.mock || createMockProvider();
}

function eventLabel(eventType: string): string {
  if (eventType === "birthday" || eventType === "Bursdag") return "bursdag";
  if (eventType === "anniversary" || eventType === "Arbeidsjubileum") return "arbeidsjubileum";
  return "merkedag";
}

function sanitizeAgeLabel(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return /^\d{1,3} år$/.test(trimmed) ? trimmed : undefined;
}

function countPeople(value: unknown): number {
  const count = Number(value);
  return Number.isFinite(count) && count > 0 ? Math.min(500, Math.floor(count)) : 10;
}

function normalizeFoodRequirements(value: Partial<FoodRequirementSummary> | undefined): FoodRequirementSummary {
  const keys: Array<keyof FoodRequirementSummary> = [
    "glutenFree",
    "dairyFree",
    "lactoseFree",
    "nutFree",
    "vegetarian",
    "vegan",
    "noFoodCelebration",
  ];
  const output = {
    glutenFree: 0,
    dairyFree: 0,
    lactoseFree: 0,
    nutFree: 0,
    vegetarian: 0,
    vegan: 0,
    noFoodCelebration: 0,
  };
  for (const key of keys) {
    const count = Number(value?.[key]);
    output[key] = Number.isFinite(count) && count > 0 ? Math.min(500, Math.floor(count)) : 0;
  }
  return output;
}

function foodSummaryText(foodRequirements: FoodRequirementSummary): string {
  const labels: Array<[keyof FoodRequirementSummary, string]> = [
    ["glutenFree", "glutenfritt"],
    ["dairyFree", "melkefritt"],
    ["lactoseFree", "laktosefritt"],
    ["nutFree", "nøttefritt"],
    ["vegetarian", "vegetar"],
    ["vegan", "vegansk"],
    ["noFoodCelebration", "ønsker ikke kake/mat"],
  ];
  const lines = labels
    .filter(([key]) => foodRequirements[key] > 0)
    .map(([key, label]) => `${foodRequirements[key]} ${label}`);
  return lines.length > 0 ? lines.join(", ") : "Ingen særskilte kosthensyn.";
}

function fallbackGreeting(input: GenerateGreetingInput): string {
  const firstName = input.firstName.trim().split(/\s+/)[0] || "deg";
  const label = eventLabel(input.eventType);
  const ageLabel = sanitizeAgeLabel(input.ageLabel);
  if (label === "bursdag") {
    const ageText = ageLabel ? ` med ${ageLabel}` : "";
    const milestone = input.isMilestoneBirthday ? " Dette er en ekstra fin milepæl, og vi håper dagen blir akkurat så god som du fortjener." : "";
    return `Kjære ${firstName}. Gratulerer så mye${ageText}! Vi håper du får en fantastisk feiring, og vi setter stor pris på alt du bidrar med hos oss.${milestone}`;
  }
  if (label === "arbeidsjubileum") {
    return `Kjære ${firstName}. Gratulerer så mye med arbeidsjubileet! Tusen takk for engasjementet ditt og bidraget du gir til arbeidsmiljøet vårt.`;
  }
  return `Kjære ${firstName}. Gratulerer med markeringen! Vi setter stor pris på deg og ønsker deg en fin dag.`;
}

function fallbackCakeInquiry(input: GenerateCakeInquiryInput): string {
  const count = countPeople(input.peopleCount);
  const summary = foodSummaryText(normalizeFoodRequirements(input.foodRequirements));
  return `Hei!

Vi ønsker å høre om dere kan levere kake eller bakverk til en markering for cirka ${count} personer.

Dette er en forespørsel, ikke en bindende bestilling.

Praktiske kosthensyn:
${summary}

Kan dere tilby en løsning som passer, og gi oss forslag til pris og levering/henting?

Vennlig hilsen`;
}

function fallbackFlowerInquiry(input: GenerateFlowerInquiryInput): string {
  const budget = input.budgetLevel === "low" ? "cirka 300 kr" : input.budgetLevel === "high" ? "cirka 800 kr" : input.budget || "cirka 500 kr";
  const context = input.deliveryContext === "home" ? "hjemmelevering" : "henting eller levering til arbeidsplassen";
  return `Hei!

Vi ønsker å høre om dere kan lage en passende blomsterhilsen til en markering.

Dette er en forespørsel, ikke en bindende bestilling.

Budsjett: ${budget}.
Levering/henting: ${context}.

Kan dere foreslå en løsning som passer?

Vennlig hilsen`;
}

function sanitizeVendorText(value: string): string {
  return value
    .replace(/diagnose/gi, "sensitivt forhold")
    .replace(/allergi[a-z]*/gi, "kosthensyn")
    .replace(/medisin[a-z]*/gi, "sensitivt forhold")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2_000);
}

function fallbackVendorSummary(input: SummarizeVendorSuggestionInput): string {
  const safeText = sanitizeVendorText(input.suggestionText);
  if (!safeText) return "Leverandørforslaget er tomt eller mangler innhold.";
  return `Kort oppsummering: vurder pris, leveringsmulighet og om praktiske kosthensyn er ivaretatt før du svarer leverandøren.`;
}

function buildGreetingRequest(input: GenerateGreetingInput): AiTextRequest {
  const cleanFirstName = input.firstName.trim().split(/\s+/)[0];
  const label = eventLabel(input.eventType);
  const ageLabel = sanitizeAgeLabel(input.ageLabel);
  const ageContext = label === "bursdag" && ageLabel ? `Personen fyller ${ageLabel}. Ikke nevn fødselsår.` : "";
  const milestoneContext = label === "bursdag" && input.isMilestoneBirthday
    ? "Dette er en rund dag/milepælsbursdag, så tonen kan være litt ekstra varm uten å bli privat."
    : "";
  return {
    feature: "greeting",
    fallbackText: fallbackGreeting(input),
    temperature: 0.7,
    systemInstruction: "Du skriver korte, varme og profesjonelle hilsener på feilfri norsk. Ikke inkluder private opplysninger.",
    prompt: `Lag en kort, varm og profesjonell hilsen på norsk til en ansatt som har ${label}.
Fornavnet er "${cleanFirstName}".
Tonaliteten skal være ${input.tone || "varm og vennlig"}.
${ageContext}
${milestoneContext}
Maks 3 setninger. Returner bare selve hilsenen.`,
  };
}

function buildCakeRequest(input: GenerateCakeInquiryInput): AiTextRequest {
  const safeInput = {
    ...input,
    peopleCount: countPeople(input.peopleCount),
    foodRequirements: normalizeFoodRequirements(input.foodRequirements),
  };
  const summary = foodSummaryText(safeInput.foodRequirements);
  return {
    feature: "cakeInquiry",
    fallbackText: fallbackCakeInquiry(safeInput),
    temperature: 0.5,
    systemInstruction: "Du skriver høflige leverandørforespørsler på norsk. Dette er ikke en bindende bestilling eller betaling.",
    prompt: `Lag en kort forespørsel på norsk til bakeri/konditori.
Det gjelder en markering for cirka ${safeInput.peopleCount} personer.
Praktiske kosthensyn, kun aggregert: ${summary}

Be leverandøren foreslå en løsning, pris og levering/henting. Ikke skriv at dette er en bestilling. Ikke inkluder ansattnavn.`,
  };
}

function buildFlowerRequest(input: GenerateFlowerInquiryInput): AiTextRequest {
  const fallbackText = fallbackFlowerInquiry(input);
  const budget = input.budgetLevel === "low" ? "cirka 300 kr" : input.budgetLevel === "high" ? "cirka 800 kr" : input.budget || "cirka 500 kr";
  const context = input.deliveryContext === "home" ? "hjemmelevering" : "henting eller arbeidsplasslevering";
  return {
    feature: "flowerInquiry",
    fallbackText,
    temperature: 0.5,
    systemInstruction: "Du skriver høflige leverandørforespørsler på norsk. Dette er ikke en bindende bestilling eller betaling.",
    prompt: `Lag en kort forespørsel på norsk til en lokal blomsterbutikk.
Anledning: ${eventLabel(input.eventType)}.
Budsjett: ${budget}.
Levering/henting: ${context}.

Be om forslag til en passende bukett. Ikke skriv at noe er bestilt eller betalt.`,
  };
}

function buildVendorSummaryRequest(input: SummarizeVendorSuggestionInput): AiTextRequest {
  const safeText = sanitizeVendorText(input.suggestionText);
  return {
    feature: "vendorSummary",
    fallbackText: fallbackVendorSummary(input),
    temperature: 0.2,
    systemInstruction: "Du oppsummerer leverandørforslag kort på norsk uten å legge til personopplysninger.",
    prompt: `Oppsummer dette leverandørforslaget kort og praktisk. Ikke ta med personopplysninger, diagnoser eller navn:\n\n${safeText}`,
  };
}

export function createAiService(
  environment: AiEnvironment,
  usageStore: InMemoryAiUsageStore = aiUsageStore,
  options: {
    fetchImplementation?: typeof fetch;
    providerOverrides?: ProviderOverrides;
  } = {}
) {
  const provider = createProvider(environment, options.fetchImplementation || fetch, options.providerOverrides);
  const limits = getAiUsageLimits(environment);

  async function generate(organizationId: string, request: AiTextRequest): Promise<AiGenerationResult> {
    const limit = usageStore.checkLimit({
      organizationId,
      dailyLimit: limits.dailyLimit,
      monthlyLimit: limits.monthlyLimit,
    });
    const estimatedInputTokens = estimateTokens(request.prompt + request.systemInstruction);
    if (!limit.allowed) {
      usageStore.record({
        organizationId,
        feature: request.feature,
        provider: provider.name,
        model: provider.model,
        timestamp: new Date().toISOString(),
        status: "limited",
        estimatedInputTokens,
        estimatedOutputTokens: estimateTokens(request.fallbackText),
      });
      return {
        text: request.fallbackText,
        source: "standardmal (AI-grense nådd)",
        provider: "mock",
        model: "mock-fallback",
        fallback: true,
        limitReached: true,
        message: AI_LIMIT_MESSAGE,
      };
    }

    try {
      const result = await provider.generateText(request);
      const fallback = provider.name === "mock" || !result.text || result.text === request.fallbackText;
      const text = result.text || request.fallbackText;
      usageStore.record({
        organizationId,
        feature: request.feature,
        provider: result.provider,
        model: result.model,
        timestamp: new Date().toISOString(),
        status: fallback ? "fallback" : "success",
        estimatedInputTokens,
        estimatedOutputTokens: estimateTokens(text),
      });
      return {
        ...result,
        text,
        fallback,
      };
    } catch {
      usageStore.record({
        organizationId,
        feature: request.feature,
        provider: provider.name,
        model: provider.model,
        timestamp: new Date().toISOString(),
        status: "error",
        estimatedInputTokens,
        estimatedOutputTokens: estimateTokens(request.fallbackText),
      });
      return {
        text: request.fallbackText,
        source: "standardmal (AI-feil)",
        provider: "mock",
        model: "mock-fallback",
        fallback: true,
      };
    }
  }

  return {
    providerName: provider.name,
    model: provider.model,
    generateGreeting: (organizationId: string, input: GenerateGreetingInput) => generate(organizationId, buildGreetingRequest(input)),
    generateCakeInquiryText: (organizationId: string, input: GenerateCakeInquiryInput) => generate(organizationId, buildCakeRequest(input)),
    generateFlowerInquiryText: (organizationId: string, input: GenerateFlowerInquiryInput) => generate(organizationId, buildFlowerRequest(input)),
    summarizeVendorSuggestion: (organizationId: string, input: SummarizeVendorSuggestionInput) => generate(organizationId, buildVendorSummaryRequest(input)),
  };
}

export { AI_LIMIT_MESSAGE, normalizeFoodRequirements, foodSummaryText };
