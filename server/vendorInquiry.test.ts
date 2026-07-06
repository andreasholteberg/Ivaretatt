import { describe, expect, it, vi } from "vitest";
import { buildVendorInquiryEmail, createVendorInquiryService, validateVendorInquiryInput } from "./vendorInquiry";

describe("vendor inquiry flow", () => {
  it("does not send without explicit leader confirmation", () => {
    expect(() => validateVendorInquiryInput({
      confirmed: false,
      inquiryType: "cake",
      recipientEmail: "baker@example.no",
    })).toThrow("bekrefte");
  });

  it("labels cake email as an inquiry, not an order", () => {
    const email = buildVendorInquiryEmail({
      confirmed: true,
      inquiryType: "cake",
      recipientEmail: "baker@example.no",
      organizationName: "Ivaretatt Test",
      peopleCount: 18,
      foodRequirements: { glutenFree: 2, dairyFree: 1 },
    });

    expect(email.subject).toContain("Forespørsel");
    expect(email.text).toContain("ønsker å høre");
    expect(email.text.toLowerCase()).not.toContain("bindende bestilling");
    expect(email.text).not.toContain("Kake er bestilt");
  });

  it("includes aggregated dietary needs without employee names", () => {
    const email = buildVendorInquiryEmail({
      confirmed: true,
      inquiryType: "cake",
      recipientEmail: "baker@example.no",
      organizationName: "Ivaretatt Test",
      peopleCount: 18,
      foodRequirements: { glutenFree: 2, dairyFree: 1, nutFree: 1 },
    });

    expect(email.text).toContain("2 glutenfritt");
    expect(email.text).toContain("1 melkefritt");
    expect(email.text).toContain("1 nøttefritt");
    expect(email.text).not.toContain("Kari");
    expect(email.text).not.toContain("Ola");
    expect(email.text).not.toContain("ansattliste");
  });

  it("simulates delivery when Resend is missing", async () => {
    const fetchMock = vi.fn();
    const service = createVendorInquiryService({ EMAIL_PROVIDER: "resend", FROM_EMAIL: "hei@example.no" }, fetchMock as any);

    const result = await service.send({
      confirmed: true,
      inquiryType: "flower",
      recipientEmail: "blomster@example.no",
      organizationName: "Ivaretatt Test",
      budgetLevel: "medium",
      deliveryContext: "workplace",
    });

    expect(result.status).toBe("simulated");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends only the safe inquiry email payload through Resend", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ id: "email-id" }), { status: 200 }));
    const service = createVendorInquiryService({
      EMAIL_PROVIDER: "resend",
      RESEND_API_KEY: "test-key",
      FROM_EMAIL: "hei@example.no",
    }, fetchMock as any);

    await service.send({
      confirmed: true,
      inquiryType: "cake",
      recipientEmail: "baker@example.no",
      organizationName: "Ivaretatt Test",
      peopleCount: 18,
      foodRequirements: { glutenFree: 2 },
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(body.to).toEqual(["baker@example.no"]);
    expect(body.subject).toContain("Forespørsel");
    expect(body.text).toContain("2 glutenfritt");
    expect(body.text).not.toContain("Kari");
    expect(body.text).not.toContain("prompt");
    expect(body.text).not.toContain("diagnose");
  });
});
