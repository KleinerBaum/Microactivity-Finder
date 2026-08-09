import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { APPROVED_ACTIVITIES } from "@/src/domain";
import { ActivityExperience } from "@/src/components/activity-experience";

const ELIGIBLE_CONTEXT_QUERY = new URLSearchParams({
  ageBand: "4_6",
  availableMinutes: "90",
  setting: "outdoor",
  childEnergy: "low",
  caregiverEnergy: "low",
  seed: "component-test"
}).toString();

describe("ActivityExperience", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(cleanup);

  it("keeps curated safety visible before and during the activity", async () => {
    const user = userEvent.setup();
    const activity = APPROVED_ACTIVITIES[0];
    render(
      <ActivityExperience
        activityId={activity.id}
        contextQuery={ELIGIBLE_CONTEXT_QUERY}
      />
    );

    expect(screen.getByRole("heading", { name: "Wichtig für die Sicherheit" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Beendet die Aktivität, wenn …" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Aktivität starten" }));

    expect(screen.getByRole("heading", { name: "Wichtig für die Sicherheit" })).toBeVisible();
    expect(screen.getByRole("progressbar", { name: "Fortschritt" })).toHaveAttribute("aria-valuenow", "1");
  });

  it("applies a Plan B without replacing curated safety", async () => {
    const user = userEvent.setup();
    const activity = APPROVED_ACTIVITIES[0];
    render(
      <ActivityExperience
        activityId={activity.id}
        contextQuery={ELIGIBLE_CONTEXT_QUERY}
      />
    );
    await user.click(screen.getByRole("button", { name: "Aktivität starten" }));

    const originalSafety = activity.safety.mitigations[0];
    await user.click(screen.getByRole("button", { name: "Ruhiger" }));

    expect(screen.getByText("Plan B: Ruhiger")).toBeVisible();
    expect(screen.getByText(originalSafety)).toBeVisible();
    expect(screen.getByRole("button", { name: "Ruhiger" })).toHaveAttribute("aria-pressed", "true");
  });

  it("rejects a variant when its own constraints fail the active context", async () => {
    const user = userEvent.setup();
    const activity = APPROVED_ACTIVITIES[0];
    render(
      <ActivityExperience
        activityId={activity.id}
        contextQuery={ELIGIBLE_CONTEXT_QUERY}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Aktivität starten" }));
    await user.click(screen.getByRole("button", { name: "Nach drinnen" }));

    expect(screen.queryByText("Plan B: Nach drinnen")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nach drinnen" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("heading", { name: "Wichtig für die Sicherheit" })).toBeVisible();
  });

  it("keeps a direct library detail view browse-only without a valid context", () => {
    const activity = APPROVED_ACTIVITIES[0];
    render(<ActivityExperience activityId={activity.id} />);

    expect(
      screen.getByText(/Diese Idee ist hier nur zum Anschauen geöffnet/)
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Angaben sicher prüfen" })
    ).toHaveAttribute("href", "/entdecken");
    expect(
      screen.queryByRole("button", { name: "Aktivität starten" })
    ).not.toBeInTheDocument();
  });

  it("blocks a start when the activity fails the supplied age gate", () => {
    const activity = APPROVED_ACTIVITIES.find(
      (candidate) => candidate.id === "wetter-detektiv"
    );
    expect(activity).toBeDefined();
    const tooYoungContext = new URLSearchParams({
      ageBand: "2_3",
      availableMinutes: "90",
      setting: "outdoor",
      childEnergy: "low",
      caregiverEnergy: "low",
      seed: "component-age-gate-test"
    }).toString();

    render(
      <ActivityExperience
        activityId={activity!.id}
        contextQuery={tooYoungContext}
      />
    );

    expect(
      screen.queryByRole("button", { name: "Aktivität starten" })
    ).not.toBeInTheDocument();
  });
});
