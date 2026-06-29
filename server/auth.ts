import type { Request } from "express";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSupabaseUserClient, getSupabaseServerConfig } from "./supabaseClient";

export interface AuthenticatedContext {
  user: User;
  organizationId: string;
  role: "owner" | "leader";
  accessToken: string;
}

export class ApiAuthError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function extractBearerToken(request: Pick<Request, "headers">): string {
  const authorization = request.headers.authorization || "";
  return authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
}

export async function authenticateAccessToken(input: {
  accessToken: string;
  requestedOrganizationId?: string;
  client: SupabaseClient;
}): Promise<AuthenticatedContext> {
  if (!input.accessToken) throw new ApiAuthError("Du må være innlogget for å bruke produksjonsmodus.", 401);
  const { data: userData, error: userError } = await input.client.auth.getUser(input.accessToken);
  if (userError || !userData.user) throw new ApiAuthError("Sesjonen er utløpt. Logg inn på nytt.", 401);

  const { data: memberships, error: membershipError } = await input.client
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", userData.user.id)
    .is("deleted_at", null)
    .limit(2);
  if (membershipError) throw new ApiAuthError("Brukeren er ikke koblet til en organisasjon.", 403);
  if (!memberships || memberships.length !== 1) {
    throw new ApiAuthError("Brukeren er ikke koblet til en organisasjon.", 403);
  }
  const membership = memberships[0] as { organization_id: string; role: "owner" | "leader" };
  if (!['owner', 'leader'].includes(membership.role)) throw new ApiAuthError("Rollen har ikke tilgang.", 403);
  if (input.requestedOrganizationId && input.requestedOrganizationId !== membership.organization_id) {
    throw new ApiAuthError("Tilgang til annen organisasjon er avvist.", 403);
  }

  return {
    user: userData.user,
    organizationId: membership.organization_id,
    role: membership.role,
    accessToken: input.accessToken,
  };
}

export async function authenticateStorageRequest(request: Request): Promise<AuthenticatedContext> {
  const config = getSupabaseServerConfig();
  if (!config) throw new ApiAuthError("Supabase er ikke konfigurert.", 503);
  const accessToken = extractBearerToken(request);
  const client = createSupabaseUserClient(config, accessToken);
  const requestedOrganizationId = typeof request.headers["x-organization-id"] === "string"
    ? request.headers["x-organization-id"]
    : undefined;
  return authenticateAccessToken({ accessToken, requestedOrganizationId, client });
}
