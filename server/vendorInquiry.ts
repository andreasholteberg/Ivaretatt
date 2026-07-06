import type { FoodRequirementSummary } from "./ai/types";

export interface VendorInquiryInput {
  confirmed: boolean;
  recipientEmail: string;
  recipientName?: string;
  inquiryType: "cake" | "flower";
  organizationName?: string;
  peopleCount?: number;
  foodRequirements?: Partial<FoodRequirementSummary>;
  budgetLevel?: string;
  deliveryContext?: string;
}

export interface VendorInquiryDeliveryResult {
  status: "sent" | "simulated";
  message: string;
}

type VendorInquiryEnvironment = {
  EMAIL_PROVIDER?: string;
  RESEND_API_KEY?: string;
  FROM_EMAIL?: string;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;",
  })[character] || character);
}

function optionalSafeText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(/[\r\n]+/g, " ").trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLength);
}

function countPeople(value: unknown): number {
  const count = Number(value);
  return Number.isFinite(count) && count > 0 ? Math.min(500, Math.floor(count)) : 10;
}

function normalizeFoodRequirements(value: Partial<FoodRequirementSummary> | undefined): FoodRequirementSummary {
  return {
    glutenFree: Math.max(0, Math.floor(Number(value?.glutenFree) || 0)),
    dairyFree: Math.max(0, Math.floor(Number(value?.dairyFree) || 0)),
    lactoseFree: Math.max(0, Math.floor(Number(value?.lactoseFree) || 0)),
    nutFree: Math.max(0, Math.floor(Number(value?.nutFree) || 0)),
    vegetarian: Math.max(0, Math.floor(Number(value?.vegetarian) || 0)),
    vegan: Math.max(0, Math.floor(Number(value?.vegan) || 0)),
    noFoodCelebration: Math.max(0, Math.floor(Number(value?.noFoodCelebration) || 0)),
  };
}

function foodLines(foodRequirements?: Partial<FoodRequirementSummary>): string[] {
  const food = normalizeFoodRequirements(foodRequirements);
  const labels: Array<[keyof FoodRequirementSummary, string]> = [
    ["glutenFree", "glutenfritt"],
    ["dairyFree", "melkefritt"],
    ["lactoseFree", "laktosefritt"],
    ["nutFree", "nøttefritt"],
    ["vegetarian", "vegetar"],
    ["vegan", "vegansk"],
    ["noFoodCelebration", "ønsker ikke kake/mat"],
  ];
  return labels
    .filter(([key]) => food[key] > 0)
    .map(([key, label]) => `${food[key]} ${label}`);
}

function budgetLabel(value: string | undefined): string {
  if (value === "low") return "cirka 300 kr";
  if (value === "high") return "cirka 800 kr";
  return "cirka 500 kr";
}

function deliveryLabel(value: string | undefined): string {
  return value === "home" ? "hjemmelevering" : "henting eller levering til arbeidsplassen";
}

export function validateVendorInquiryInput(value: unknown): VendorInquiryInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Forespørselen må være et objekt.");
  const input = value as Partial<VendorInquiryInput>;
  if (input.confirmed !== true) throw new Error("Leder må bekrefte før forespørsel sendes.");
  if (input.inquiryType !== "cake" && input.inquiryType !== "flower") throw new Error("Forespørselstype er ugyldig.");
  if (typeof input.recipientEmail !== "string" || !/^\S+@\S+\.\S+$/.test(input.recipientEmail)) {
    throw new Error("Leverandørens e-postadresse er ugyldig.");
  }
  return {
    confirmed: true,
    inquiryType: input.inquiryType,
    recipientEmail: input.recipientEmail.trim(),
    recipientName: optionalSafeText(input.recipientName, 120),
    organizationName: optionalSafeText(input.organizationName, 160),
    peopleCount: countPeople(input.peopleCount),
    foodRequirements: normalizeFoodRequirements(input.foodRequirements),
    budgetLevel: optionalSafeText(input.budgetLevel, 20),
    deliveryContext: optionalSafeText(input.deliveryContext, 40),
  };
}

export function buildVendorInquiryEmail(input: VendorInquiryInput) {
  const organizationName = optionalSafeText(input.organizationName, 160) || "oss";
  if (input.inquiryType === "cake") {
    const lines = foodLines(input.foodRequirements);
    const dietaryText = lines.length > 0
      ? ["Praktiske kosthensyn:", "", ...lines.map((line) => `- ${line}`)].join("\n")
      : "Det er ingen særskilte kosthensyn registrert.";
    const subject = "Forespørsel om kake til markering";
    const text = [
      "Hei!",
      "",
      `Vi ønsker å høre om dere kan levere kake eller bakverk til en markering for cirka ${countPeople(input.peopleCount)} personer hos ${organizationName}.`,
      "",
      dietaryText,
      "",
      "Kan dere tilby en løsning som passer, og gi oss forslag til pris og levering/henting?",
      "",
      "Vennlig hilsen",
      organizationName,
    ].join("\n");
    const html = `<p>Hei!</p><p>Vi ønsker å høre om dere kan levere kake eller bakverk til en markering for cirka ${countPeople(input.peopleCount)} personer hos ${escapeHtml(organizationName)}.</p>${lines.length > 0 ? `<p><strong>Praktiske kosthensyn:</strong></p><ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : "<p>Det er ingen særskilte kosthensyn registrert.</p>"}<p>Kan dere tilby en løsning som passer, og gi oss forslag til pris og levering/henting?</p><p>Vennlig hilsen<br>${escapeHtml(organizationName)}</p>`;
    return { subject, text, html };
  }

  const subject = "Forespørsel om blomster til markering";
  const text = [
    "Hei!",
    "",
    `Vi ønsker å høre om dere kan lage en passende blomsterhilsen til en markering hos ${organizationName}.`,
    "",
    `Budsjett: ${budgetLabel(input.budgetLevel)}.`,
    `Levering/henting: ${deliveryLabel(input.deliveryContext)}.`,
    "",
    "Kan dere foreslå en løsning som passer?",
    "",
    "Vennlig hilsen",
    organizationName,
  ].join("\n");
  const html = `<p>Hei!</p><p>Vi ønsker å høre om dere kan lage en passende blomsterhilsen til en markering hos ${escapeHtml(organizationName)}.</p><p><strong>Budsjett:</strong> ${escapeHtml(budgetLabel(input.budgetLevel))}.<br><strong>Levering/henting:</strong> ${escapeHtml(deliveryLabel(input.deliveryContext))}.</p><p>Kan dere foreslå en løsning som passer?</p><p>Vennlig hilsen<br>${escapeHtml(organizationName)}</p>`;
  return { subject, text, html };
}

export function createVendorInquiryService(
  environment: VendorInquiryEnvironment,
  fetchImplementation: typeof fetch = fetch
) {
  const configured = environment.EMAIL_PROVIDER === "resend"
    && !!environment.RESEND_API_KEY
    && !!environment.FROM_EMAIL;

  return {
    isConfigured: () => configured,
    async send(input: VendorInquiryInput): Promise<VendorInquiryDeliveryResult> {
      const email = buildVendorInquiryEmail(input);
      if (!configured) {
        return {
          status: "simulated",
          message: "E-post er simulert i denne versjonen. Ingen forespørsel er sendt.",
        };
      }

      const response = await fetchImplementation("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${environment.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: environment.FROM_EMAIL,
          to: [input.recipientEmail],
          subject: email.subject,
          text: email.text,
          html: email.html,
        }),
      });
      if (!response.ok) throw new Error(`Resend svarte ${response.status}.`);
      return { status: "sent", message: "Forespørsel er sendt til leverandøren." };
    },
  };
}
