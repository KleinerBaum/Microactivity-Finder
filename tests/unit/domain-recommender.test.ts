import { describe, expect, it } from "vitest";

import {
  ACTIVITIES,
  APPROVED_ACTIVITIES,
  evaluateHardGates,
  recommendActivities,
  type Activity,
  type RecommendationContext
} from "@/src/domain";

const baseContext: RecommendationContext = {
  schemaVersion: "1.0.0",
  ageBand: "4_6",
  availableMinutes: 60,
  setting: "outdoor",
  childEnergy: "low",
  caregiverEnergy: "low",
  seed: "stable-seed"
};

describe("deterministic recommender", () => {
  it("returns the same ranked set for identical context and seed", () => {
    const first = recommendActivities(baseContext);
    const second = recommendActivities(baseContext);
    expect(first).toEqual(second);
    expect(first.status).toBe("matches");
    if (first.status === "matches") {
      expect([first.primary, ...first.alternatives]).toHaveLength(3);
      expect(new Set([first.primary, ...first.alternatives].map((item) => item.activityId)).size).toBe(3);
    }
  });

  it("never returns an activity that violates a hard gate", () => {
    const contexts: RecommendationContext[] = [
      baseContext,
      { ...baseContext, ageBand: "2_3" },
      { ...baseContext, constraints: ["stroller", "no_car", "no_materials"] },
      { ...baseContext, excludedHazards: ["traffic"] }
    ];

    for (const context of contexts) {
      const outcome = recommendActivities(context);
      if (outcome.status !== "matches") continue;
      for (const recommendation of [outcome.primary, ...outcome.alternatives]) {
        const activity = ACTIVITIES.find(({ id }) => id === recommendation.activityId)!;
        expect(evaluateHardGates(activity, context)).toEqual([]);
      }
    }
  });

  it("uses preparation plus duration for the time gate and never falls back", () => {
    const outcome = recommendActivities({ ...baseContext, availableMinutes: 10 });
    expect(outcome.status).toBe("NO_SAFE_MATCH");
    if (outcome.status === "NO_SAFE_MATCH") {
      expect(outcome.suggestedAdjustment).toEqual({
        field: "availableMinutes",
        value: 45,
        reasonCode: "increase_available_time"
      });
      expect(Object.keys(outcome.rejectedByHardGate)).toHaveLength(39);
      expect(
        Object.values(outcome.rejectedByHardGate).every((codes) => codes.length > 0)
      ).toBe(true);
    }
  });

  it("suggests an explicit non-safety setting change without applying it", () => {
    const context = { ...baseContext, setting: "indoor" as const };
    const outcome = recommendActivities(context);
    expect(outcome.status).toBe("NO_SAFE_MATCH");
    if (outcome.status === "NO_SAFE_MATCH") {
      expect(outcome.suggestedAdjustment).toEqual({
        field: "setting",
        value: "either",
        reasonCode: "allow_either_setting"
      });
    }
    expect(context.setting).toBe("indoor");
  });

  it("hard-gates editorial status, materials, accessibility and hazards", () => {
    const template = structuredClone(APPROVED_ACTIVITIES[0]!) as Activity;
    const pending = {
      ...template,
      id: "pending-fixture",
      provenance: {
        ...template.provenance,
        sourceId: "pending-fixture",
        editorialStatus: "pending" as const,
        reviewedAt: undefined
      }
    };
    expect(evaluateHardGates(pending, baseContext)).toContain("editorial_not_approved");

    const constrained = {
      ...template,
      id: "constrained-fixture",
      materialsRequired: ["paper" as const],
      requiresCar: true,
      accessibility: {
        strollerSuitable: false,
        lowSensory: false,
        stepFree: false
      },
      safety: { ...template.safety, hazards: ["traffic" as const] }
    };
    const gates = evaluateHardGates(constrained, {
      ...baseContext,
      availableMaterials: [],
      excludedMaterials: ["paper"],
      excludedHazards: ["traffic"],
      constraints: ["stroller", "low_sensory", "step_free", "no_car", "no_materials"]
    });
    expect(gates).toEqual(
      expect.arrayContaining([
        "missing_available_material",
        "excluded_material",
        "excluded_hazard",
        "accessibility_stroller",
        "accessibility_low_sensory",
        "accessibility_step_free",
        "requires_car",
        "materials_required"
      ])
    );
  });

  it("does not expose pending or rejected records in successful output", () => {
    const outcome = recommendActivities(baseContext);
    expect(outcome.status).toBe("matches");
    if (outcome.status === "matches") {
      for (const item of [outcome.primary, ...outcome.alternatives]) {
        expect(
          APPROVED_ACTIVITIES.some((activity) => activity.id === item.activityId)
        ).toBe(true);
      }
    }
  });

  it("applies device-local recent IDs as a ranking penalty without changing gates", () => {
    const first = structuredClone(APPROVED_ACTIVITIES[0]!) as Activity;
    const second = structuredClone(APPROVED_ACTIVITIES[1]!) as Activity;
    first.id = "recent-fixture-one";
    first.provenance.sourceId = first.id;
    second.id = "recent-fixture-two";
    second.provenance.sourceId = second.id;
    const catalogue = [first, second];
    const withoutRecent = recommendActivities(baseContext, catalogue);
    const withRecent = recommendActivities(
      { ...baseContext, recentActivityIds: [first.id] },
      catalogue
    );

    expect(withoutRecent.status).toBe("matches");
    expect(withRecent.status).toBe("matches");
    if (withoutRecent.status !== "matches" || withRecent.status !== "matches") return;
    const before = [withoutRecent.primary, ...withoutRecent.alternatives].find(
      (match) => match.activityId === first.id
    )!;
    const after = [withRecent.primary, ...withRecent.alternatives].find(
      (match) => match.activityId === first.id
    )!;
    expect(after.score).toBe(before.score - 23);
    expect(after.reasonCodes).not.toContain("not_recent");
    expect(evaluateHardGates(first, { ...baseContext, recentActivityIds: [first.id] })).toEqual([]);
  });
});
