import { FoodSummary, LeaderReminderEmailInput } from "../src/types";

export interface EmailDeliveryResult {
  status: "sent" | "simulated";
  message: string;
}

export interface EmailService {
  isConfigured(): boolean;
  send(input: LeaderReminderEmailInput): Promise<EmailDeliveryResult>;
}

type EmailEnvironment = {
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

function formatReminderDate(date: string): string {
  return new Intl.DateTimeFormat("nb-NO", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

function getTimeLabel(daysUntil: number): string {
  if (daysUntil === 0) return "i dag";
  if (daysUntil === 1) return "i morgen";
  return `om ${daysUntil} dager`;
}

function getFoodLines(foodSummary?: FoodSummary): string[] {
  if (!foodSummary) return [];
  const labels: Array<[keyof FoodSummary, string]> = [
    ["glutenFree", "glutenfritt"],
    ["dairyFree", "melkefritt"],
    ["lactoseFree", "laktosefritt"],
    ["nutFree", "nøttefritt"],
    ["vegetarian", "vegetar"],
    ["vegan", "vegansk"],
    ["noFoodCelebration", "ønsker ikke matmarkering"],
  ];
  return labels
    .filter(([key]) => Number(foodSummary[key]) > 0)
    .map(([key, label]) => `${Number(foodSummary[key])} ${label}`);
}

function getSubject(input: LeaderReminderEmailInput, timeLabel: string): string {
  const normalizedType = input.eventTypeLabel.toLowerCase();
  if (normalizedType.includes("bursdag")) {
    const birthdayText = input.ageLabel
      ? `${input.eventTitle} fyller ${input.ageLabel}`
      : `${input.eventTitle} har bursdag`;
    return `Ivaretatt: ${birthdayText} ${timeLabel}`;
  }
  if (normalizedType.includes("arbeidsjubileum")) {
    return `Ivaretatt: Arbeidsjubileum ${timeLabel}`;
  }
  return `Ivaretatt: ${input.eventTitle} ${timeLabel}`;
}

export function buildReminderEmail(input: LeaderReminderEmailInput) {
  const timeLabel = getTimeLabel(input.daysUntil);
  const subject = getSubject(input, timeLabel);
  const foodLines = getFoodLines(input.foodSummary);
  const eventLines = input.eventTypeLabel.toLowerCase().includes("bursdag")
    ? [
      input.ageLabel
        ? `${input.eventTitle} fyller ${input.ageLabel} ${timeLabel}.`
        : `${input.eventTitle} har bursdag ${timeLabel}.`,
      ...(input.isMilestoneBirthday ? ["Dette er markert som en rund dag."] : []),
      ...(input.birthdayPriority === "important" ? ["Bursdagen er markert som viktig for ekstra oppfølging."] : []),
    ]
    : input.eventTypeLabel.toLowerCase().includes("arbeidsjubileum")
      ? [`Arbeidsjubileum for ${input.eventTitle} er ${timeLabel}.`]
      : [`Merkedag: ${input.eventTitle}`, `Type: ${input.eventTypeLabel}`, `Tid igjen: ${timeLabel}`];
  const textLines = [
    "Hei!",
    "",
    "Dette er en påminnelse fra Ivaretatt.",
    "",
    ...eventLines,
    `Dato: ${formatReminderDate(input.eventDate)}`,
    "",
    "Du kan planlegge markering, kake, blomster eller hilsen i Ivaretatt.",
    ...(foodLines.length > 0 ? ["", "Kosthensyn ved matmarkering:", ...foodLines.map((line) => `- ${line}`)] : []),
    "",
    input.actionUrl ? `Åpne Ivaretatt: ${input.actionUrl}` : "Åpne Ivaretatt for å følge opp.",
  ];
  const htmlFood = foodLines.length > 0
    ? `<p><strong>Kosthensyn ved matmarkering:</strong></p><ul>${foodLines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>`
    : "";
  const safeActionUrl = input.actionUrl && /^https?:\/\//.test(input.actionUrl) ? input.actionUrl : undefined;
  const html = `<p>Hei!</p><p>Dette er en påminnelse fra Ivaretatt.</p><p>${eventLines.map(escapeHtml).join("<br>")}<br><strong>Dato:</strong> ${escapeHtml(formatReminderDate(input.eventDate))}</p><p>Du kan planlegge markering, kake, blomster eller hilsen i Ivaretatt.</p>${htmlFood}<p>${safeActionUrl ? `<a href="${escapeHtml(safeActionUrl)}">Åpne Ivaretatt for å følge opp</a>` : "Åpne Ivaretatt for å følge opp."}</p>`;
  return { subject, text: textLines.join("\n"), html };
}

export function createEmailService(
  environment: EmailEnvironment,
  fetchImplementation: typeof fetch = fetch
): EmailService {
  const configured = environment.EMAIL_PROVIDER === "resend"
    && !!environment.RESEND_API_KEY
    && !!environment.FROM_EMAIL;

  return {
    isConfigured: () => configured,
    async send(input) {
      const email = buildReminderEmail(input);
      if (!configured) {
        return {
          status: "simulated",
          message: "E-post er simulert. Resend-nøkkel, leverandør eller avsender mangler.",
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
      if (!response.ok) {
        throw new Error(`Resend svarte ${response.status}.`);
      }
      return { status: "sent", message: "E-postvarselet er sendt." };
    },
  };
}
