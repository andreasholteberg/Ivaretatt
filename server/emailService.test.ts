import { describe, expect, it, vi } from "vitest";
import { LeaderReminderEmailInput } from "../src/types";
import { buildReminderEmail, createEmailService } from "./emailService";

function createInput(overrides: Partial<LeaderReminderEmailInput> = {}): LeaderReminderEmailInput {
  return {
    recipientEmail: "leder@example.no",
    eventTitle: "Lansering av nytt produkt",
    eventTypeLabel: "Produktlansering",
    eventDate: "2026-07-07",
    daysUntil: 7,
    ...overrides,
  };
}

describe("production-oriented e-mail service", () => {
  it("simulates delivery when the Resend API key is missing", async () => {
    const fetchMock = vi.fn();
    const service = createEmailService({ EMAIL_PROVIDER: "resend", FROM_EMAIL: "varsler@example.no" }, fetchMock);
    const result = await service.send(createInput());

    expect(result.status).toBe("simulated");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not crash when the e-mail provider is disabled", async () => {
    const service = createEmailService({ EMAIL_PROVIDER: "disabled" });
    await expect(service.send(createInput())).resolves.toMatchObject({ status: "simulated" });
  });

  it("simulates delivery when FROM_EMAIL is missing", async () => {
    const service = createEmailService({ EMAIL_PROVIDER: "resend", RESEND_API_KEY: "test-key" });
    await expect(service.send(createInput())).resolves.toMatchObject({ status: "simulated" });
  });

  it("builds a custom milestone message without referring to an employee", () => {
    const email = buildReminderEmail(createInput());
    expect(email.subject).toBe("Ivaretatt: Lansering av nytt produkt om 7 dager");
    expect(email.text).toContain("Merkedag: Lansering av nytt produkt");
    expect(email.text.toLowerCase()).not.toContain("ansatt");
    expect(email.text).not.toContain("undefined");
  });

  it("uses the birthday-specific Norwegian subject", () => {
    const email = buildReminderEmail(createInput({
      eventTitle: "Maria",
      eventTypeLabel: "Bursdag",
    }));
    expect(email.subject).toBe("Ivaretatt: Maria har bursdag om 7 dager");
  });

  it("uses calculated age label for birthday milestones without birth year", () => {
    const email = buildReminderEmail(createInput({
      eventTitle: "Maria",
      eventTypeLabel: "Bursdag",
      ageLabel: "40 år",
      isMilestoneBirthday: true,
      birthdayPriority: "important",
    }));
    expect(email.subject).toBe("Ivaretatt: Maria fyller 40 år om 7 dager");
    expect(email.text).toContain("Maria fyller 40 år om 7 dager.");
    expect(email.text).toContain("rund dag");
    expect(email.text).toContain("viktig");
    expect(email.text).not.toContain("1986");
    expect(email.html).not.toContain("1986");
  });

  it("uses the work-anniversary-specific Norwegian subject", () => {
    const email = buildReminderEmail(createInput({ eventTypeLabel: "Arbeidsjubileum", daysUntil: 14 }));
    expect(email.subject).toBe("Ivaretatt: Arbeidsjubileum om 14 dager");
  });

  it("keeps dietary needs aggregated and detached from names", () => {
    const email = buildReminderEmail(createInput({
      eventTitle: "Maria",
      eventTypeLabel: "Bursdag",
      foodSummary: {
        glutenFree: 2,
        dairyFree: 0,
        lactoseFree: 0,
        nutFree: 1,
        vegetarian: 0,
        vegan: 0,
        noFoodCelebration: 0,
      },
    }));

    expect(email.text).toContain("2 glutenfritt");
    expect(email.text).toContain("1 nøttefritt");
    expect(email.text).not.toContain("Hansen");
    expect(email.html).not.toContain("Hansen");
  });
});
