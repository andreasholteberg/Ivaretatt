export type AiProviderName = "gemini" | "openai" | "anthropic" | "mock";

export type AiFeature = "greeting" | "cakeInquiry" | "flowerInquiry" | "vendorSummary";

export interface FoodRequirementSummary {
  glutenFree: number;
  dairyFree: number;
  lactoseFree: number;
  nutFree: number;
  vegetarian: number;
  vegan: number;
  noFoodCelebration: number;
}

export interface GenerateGreetingInput {
  firstName: string;
  eventType: string;
  tone?: string;
  ageLabel?: string;
  isMilestoneBirthday?: boolean;
}

export interface GenerateCakeInquiryInput {
  eventType: string;
  peopleCount: number;
  foodRequirements: FoodRequirementSummary;
}

export interface GenerateFlowerInquiryInput {
  eventType: string;
  budgetLevel?: string;
  budget?: string;
  deliveryContext?: string;
}

export interface SummarizeVendorSuggestionInput {
  suggestionText: string;
}

export interface AiTextRequest {
  feature: AiFeature;
  prompt: string;
  systemInstruction: string;
  temperature: number;
  fallbackText: string;
}

export interface AiTextResult {
  text: string;
  source: string;
  provider: AiProviderName;
  model: string;
}

export interface AiProvider {
  name: AiProviderName;
  model: string;
  generateText(request: AiTextRequest): Promise<AiTextResult>;
}

export interface AiGenerationResult extends AiTextResult {
  fallback: boolean;
  limitReached?: boolean;
  message?: string;
}

export interface AiEnvironment {
  AI_PROVIDER?: string;
  AI_MODEL?: string;
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  AI_MONTHLY_ORG_LIMIT?: string;
  AI_DAILY_ORG_LIMIT?: string;
}
