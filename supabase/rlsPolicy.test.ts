import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const migration = readFileSync(join(process.cwd(), "supabase", "migrations", "001_initial_schema.sql"), "utf8");
const crossOrgFixture = readFileSync(join(process.cwd(), "supabase", "rls_cross_org_test.sql"), "utf8");

const orgScopedTables = [
  "organizations",
  "organization_locations",
  "organization_members",
  "employees",
  "employee_dates",
  "food_preferences",
  "custom_milestones",
  "reminder_schedules",
  "sent_reminders",
  "action_tasks",
  "audit_logs",
];

describe("Supabase RLS policy structure", () => {
  it("enables row-level security for every organization-scoped table", () => {
    for (const table of orgScopedTables) {
      expect(migration).toContain(`alter table public.${table} enable row level security;`);
    }
  });

  it("uses membership checks with write-time checks for mutable organization data", () => {
    for (const policy of [
      "employees_member_access",
      "employee_dates_member_access",
      "food_preferences_member_access",
      "custom_milestones_member_access",
      "reminder_schedules_member_access",
      "action_tasks_member_access",
    ]) {
      const policyIndex = migration.indexOf(`create policy ${policy}`);
      expect(policyIndex).toBeGreaterThan(-1);
      const policySql = migration.slice(policyIndex, migration.indexOf(";", policyIndex) + 1);
      expect(policySql).toContain("using (public.is_organization_member(organization_id))");
      expect(policySql).toContain("with check (public.is_organization_member(organization_id))");
    }
  });

  it("keeps audit logs and sent reminders read-only for authenticated users", () => {
    expect(migration).toContain("create policy sent_reminders_member_access on public.sent_reminders for select");
    expect(migration).toContain("create policy audit_logs_member_access on public.audit_logs for select");
    expect(migration).not.toContain("create policy audit_logs_member_access on public.audit_logs for all");
  });

  it("ships a two-organization live RLS fixture", () => {
    expect(crossOrgFixture).toContain("Organization A");
    expect(crossOrgFixture).toContain("Organization B");
    expect(crossOrgFixture).toContain("ivaretatt.user-a@example.com");
    expect(crossOrgFixture).toContain("ivaretatt.user-b@example.com");
    expect(crossOrgFixture).toContain("ivaretatt.no-org@example.com");
  });
});
