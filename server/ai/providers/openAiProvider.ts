import type { AiProvider, AiTextRequest, AiTextResult } from "../types";

export function createOpenAiProvider(
  apiKey: string,
  model = "gpt-4o-mini",
  fetchImplementation: typeof fetch = fetch
): AiProvider {
  return {
    name: "openai",
    model,
    async generateText(request: AiTextRequest): Promise<AiTextResult> {
      const response = await fetchImplementation("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: request.systemInstruction },
            { role: "user", content: request.prompt },
          ],
          temperature: request.temperature,
        }),
      });
      if (!response.ok) throw new Error(`OpenAI svarte ${response.status}.`);
      const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
      return {
        text: data.choices?.[0]?.message?.content?.trim() || request.fallbackText,
        source: model,
        provider: "openai",
        model,
      };
    },
  };
}
