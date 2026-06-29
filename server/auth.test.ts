import { describe, expect, it } from "vitest";
import { ApiAuthError, authenticateAccessToken, extractBearerToken } from "./auth";

const user = { id: "11111111-1111-4111-8111-111111111111", email: "leder@example.no" };

function fakeClient(options: { user?: typeof user | null; memberships?: unknown[]; userError?: boolean; membershipError?: boolean }) {
  const chain = {
    select: () => chain,
    eq: () => chain,
    is: () => chain,
    limit: async () => ({ data: options.memberships || [], error: options.membershipError ? { message: "db" } : null }),
  };
  return {
    auth: {
      getUser: async () => ({ data: { user: options.user === undefined ? user : options.user }, error: options.userError ? { message: "token" } : null }),
    },
    from: () => chain,
  } as any;
}

describe("storage API authentication", () => {
  it("extracts a bearer token", () => {
    expect(extractBearerToken({ headers: { authorization: "Bearer abc.def" } as any })).toBe("abc.def");
  });

  it("rejects requests without a token", async () => {
    await expect(authenticateAccessToken({ accessToken: "", client: fakeClient({}) }))
      .rejects.toMatchObject({
        status: 401,
        message: "Du må være innlogget for å bruke produksjonsmodus.",
      } satisfies Partial<ApiAuthError>);
  });

  it("rejects an invalid token", async () => {
    await expect(authenticateAccessToken({ accessToken: "bad", client: fakeClient({ userError: true, user: null }) }))
      .rejects.toMatchObject({
        status: 401,
        message: "Sesjonen er utløpt. Logg inn på nytt.",
      } satisfies Partial<ApiAuthError>);
  });

  it("rejects users without exactly one active membership", async () => {
    await expect(authenticateAccessToken({ accessToken: "valid", client: fakeClient({ memberships: [] }) }))
      .rejects.toMatchObject({
        status: 403,
        message: "Brukeren er ikke koblet til en organisasjon.",
      } satisfies Partial<ApiAuthError>);
  });

  it("rejects cross-organization access", async () => {
    const client = fakeClient({ memberships: [{ organization_id: "org-a", role: "leader" }] });
    await expect(authenticateAccessToken({ accessToken: "valid", requestedOrganizationId: "org-b", client }))
      .rejects.toMatchObject({ status: 403 } satisfies Partial<ApiAuthError>);
  });

  it("returns server-derived organization scope", async () => {
    const client = fakeClient({ memberships: [{ organization_id: "org-a", role: "owner" }] });
    const result = await authenticateAccessToken({ accessToken: "valid", client });
    expect(result.organizationId).toBe("org-a");
    expect(result.role).toBe("owner");
    expect(result.user.id).toBe(user.id);
  });
});
