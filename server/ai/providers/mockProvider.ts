import type { AiProvider, AiTextRequest, AiTextResult } from "../types";

export function createMockProvider(model = "mock-fallback"): AiProvider {
  return {
    name: "mock",
    model,
    async generateText(request: AiTextRequest): Promise<AiTextResult> {
      return {
        text: request.fallbackText,
        source: "mock/fallback",
        provider: "mock",
        model,
      };
    },
  };
}
