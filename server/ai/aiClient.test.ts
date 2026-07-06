import { describe, expect, it, vi } from "vitest";
import { createAiService } from "./aiClient";
import { InMemoryAiUsageStore } from "./aiUsage";
import type { AiProvider } from "./types";

function fakeProvider(text = "AI-generert tekst"): AiProvider {
  return {
    name: "gemini",
    model: "test-model",
    generateText: vi.fn(async () => ({
      text,
      source: "test-model",
      provider: "gemini" as const,
      model: "test-model",
    })),
  };
}

describe("AI provider layer", () => {
  it("uses mock/fallback without keys", async () => {
    const store = new InMemoryAiUsageStore();
    const service = createAiService({ AI_PROVIDER: "mock" }, store);

    const result = await service.generateGreeting("org-1", {
      firstName: "Ada",
      eventType: "birthday",
      tone: "varm",
    });

    expect(result.provider).toBe("mock");
    expect(result.fallback).toBe(true);
    expect(result.text).toContain("Ada");
  });

  it("uses Gemini when selected and a key exists", async () => {
    const provider = fakeProvider("Hei fra Gemini");
    const service = createAiService(
      { AI_PROVIDER: "gemini", GEMINI_API_KEY: "test-key" },
      new InMemoryAiUsageStore(),
      { providerOverrides: { gemini: provider } }
    );

    const result = await service.generateGreeting("org-1", {
      firstName: "Ada",
      eventType: "birthday",
      tone: "varm",
    });

    expect(result.provider).toBe("gemini");
    expect(result.text).toBe("Hei fra Gemini");
    expect(provider.generateText).toHaveBeenCalledOnce();
  });

  it("falls back to mock when the selected provider lacks a key", async () => {
    const service = createAiService({ AI_PROVIDER: "gemini" }, new InMemoryAiUsageStore());

    const result = await service.generateCakeInquiryText("org-1", {
      eventType: "birthday",
      peopleCount: 18,
      foodRequirements: { glutenFree: 2, dairyFree: 0, lactoseFree: 0, nutFree: 0, vegetarian: 0, vegan: 0, noFoodCelebration: 0 },
    });

    expect(result.provider).toBe("mock");
    expect(result.text).toContain("forespørsel");
  });

  it("ignores OpenAI/Anthropic keys when Gemini is selected", async () => {
    const provider = fakeProvider("Gemini valgt");
    const service = createAiService(
      {
        AI_PROVIDER: "gemini",
        GEMINI_API_KEY: "gemini-key",
        OPENAI_API_KEY: "openai-key",
        ANTHROPIC_API_KEY: "anthropic-key",
      },
      new InMemoryAiUsageStore(),
      { providerOverrides: { gemini: provider } }
    );

    const result = await service.generateFlowerInquiryText("org-1", {
      eventType: "anniversary",
      budgetLevel: "medium",
      deliveryContext: "workplace",
    });

    expect(result.provider).toBe("gemini");
    expect(result.text).toBe("Gemini valgt");
  });

  it("logs only usage metadata, not prompt or response content", async () => {
    const store = new InMemoryAiUsageStore();
    const service = createAiService(
      { AI_PROVIDER: "gemini", GEMINI_API_KEY: "test-key" },
      store,
      { providerOverrides: { gemini: fakeProvider("Privat respons som ikke skal lagres") } }
    );

    await service.generateGreeting("org-1", {
      firstName: "Ada",
      eventType: "birthday",
      tone: "varm",
    });

    const records = store.getRecords();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      organizationId: "org-1",
      feature: "greeting",
      provider: "gemini",
      model: "test-model",
      status: "success",
    });
    const serialized = JSON.stringify(records);
    expect(serialized).not.toContain("Lag en kort");
    expect(serialized).not.toContain("Privat respons");
  });

  it("falls back when the daily organization limit is reached", async () => {
    const store = new InMemoryAiUsageStore();
    const service = createAiService(
      { AI_PROVIDER: "gemini", GEMINI_API_KEY: "test-key", AI_DAILY_ORG_LIMIT: "1", AI_MONTHLY_ORG_LIMIT: "10" },
      store,
      { providerOverrides: { gemini: fakeProvider("Første AI-tekst") } }
    );

    await service.generateGreeting("org-1", { firstName: "Ada", eventType: "birthday" });
    const limited = await service.generateGreeting("org-1", { firstName: "Ada", eventType: "birthday" });

    expect(limited.limitReached).toBe(true);
    expect(limited.message).toContain("AI-grensen");
    expect(limited.provider).toBe("mock");
  });

  it("falls back when the monthly organization limit is reached", async () => {
    const store = new InMemoryAiUsageStore();
    const service = createAiService(
      { AI_PROVIDER: "gemini", GEMINI_API_KEY: "test-key", AI_DAILY_ORG_LIMIT: "10", AI_MONTHLY_ORG_LIMIT: "1" },
      store,
      { providerOverrides: { gemini: fakeProvider("Første AI-tekst") } }
    );

    await service.generateGreeting("org-1", { firstName: "Ada", eventType: "birthday" });
    const limited = await service.generateGreeting("org-1", { firstName: "Ada", eventType: "birthday" });

    expect(limited.limitReached).toBe(true);
    expect(limited.message).toContain("AI-grensen");
  });
});
