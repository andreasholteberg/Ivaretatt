import type { AiProvider, AiTextRequest, AiTextResult } from "../types";

export function createAnthropicProvider(
  apiKey: string,
  model = "claude-3-5-haiku-latest",
  fetchImplementation: typeof fetch = fetch
): AiProvider {
  return {
    name: "anthropic",
    model,
    async generateText(request: AiTextRequest): Promise<AiTextResult> {
      const response = await fetchImplementation("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          max_tokens: 700,
          temperature: request.temperature,
          system: request.systemInstruction,
          messages: [{ role: "user", content: request.prompt }],
        }),
      });
      if (!response.ok) throw new Error(`Anthropic svarte ${response.status}.`);
      const data = await response.json() as { content?: Array<{ type?: string; text?: string }> };
      const text = data.content?.find((part) => part.type === "text")?.text?.trim();
      return {
        text: text || request.fallbackText,
        source: model,
        provider: "anthropic",
        model,
      };
    },
  };
}
