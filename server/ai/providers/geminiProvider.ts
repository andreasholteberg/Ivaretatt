import { GoogleGenAI } from "@google/genai";
import type { AiProvider, AiTextRequest, AiTextResult } from "../types";

export function createGeminiProvider(apiKey: string, model = "gemini-3.5-flash"): AiProvider {
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "ivaretatt-server",
      },
    },
  });

  return {
    name: "gemini",
    model,
    async generateText(request: AiTextRequest): Promise<AiTextResult> {
      const response = await client.models.generateContent({
        model,
        contents: request.prompt,
        config: {
          systemInstruction: request.systemInstruction,
          temperature: request.temperature,
        },
      });
      return {
        text: response.text?.trim() || request.fallbackText,
        source: model,
        provider: "gemini",
        model,
      };
    },
  };
}
