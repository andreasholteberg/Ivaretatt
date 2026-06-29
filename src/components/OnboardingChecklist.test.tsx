import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import OnboardingChecklist from "./OnboardingChecklist";

describe("OnboardingChecklist", () => {
  it("returns null when all steps are done", () => {
    const html = renderToStaticMarkup(
      <OnboardingChecklist
        employeesCount={3}
        hasMarkering={true}
        hasCompanyVoice={true}
        onNavigate={() => undefined}
        onAddCustomMilestone={() => undefined}
      />
    );
    expect(html).toBe("");
  });

  it("shows progress and the remaining steps when incomplete", () => {
    const html = renderToStaticMarkup(
      <OnboardingChecklist
        employeesCount={0}
        hasMarkering={false}
        hasCompanyVoice={false}
        onNavigate={() => undefined}
        onAddCustomMilestone={() => undefined}
      />
    );
    expect(html).toContain("Kom i gang");
    expect(html).toContain("0 av 3 klart");
    expect(html).toContain("Legg til folkene dine");
  });

  it("only shows the call-to-action for the first undone step", () => {
    const html = renderToStaticMarkup(
      <OnboardingChecklist
        employeesCount={5}
        hasMarkering={true}
        hasCompanyVoice={false}
        onNavigate={() => undefined}
        onAddCustomMilestone={() => undefined}
      />
    );
    expect(html).toContain("2 av 3 klart");
    expect(html).toContain("Gå til Innstillinger");
  });
});
