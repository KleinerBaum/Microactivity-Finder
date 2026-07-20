import { describe, expect, it } from "vitest";

import {
  ACTIVITIES,
  AIAdaptationRequestSchema,
  ActivitySchema,
  AdaptedPlanSchema,
  APPROVED_ACTIVITIES,
  RecommendationContextSchema
} from "@/src/domain";

describe("canonical domain contracts", () => {
  it("parses every migrated activity and exposes only approved content", () => {
    expect(ACTIVITIES).toHaveLength(39);
    expect(APPROVED_ACTIVITIES).toHaveLength(6);
    for (const activity of ACTIVITIES) {
      expect(ActivitySchema.parse(activity)).toEqual(activity);
    }
    expect(
      APPROVED_ACTIVITIES.every(
        (activity) => activity.provenance.editorialStatus === "approved"
      )
    ).toBe(true);
  });

  it("keeps recommendation input coarse and free of identifying fields", () => {
    const parsed = RecommendationContextSchema.parse({
      schemaVersion: "1.0.0",
      ageBand: "4_6",
      availableMinutes: 45,
      setting: "outdoor",
      childEnergy: "low",
      caregiverEnergy: "low",
      seed: "session-2026-07-20"
    });
    expect(parsed.ageBand).toBe("4_6");
    expect(() =>
      RecommendationContextSchema.parse({ ...parsed, childName: "Nicht erlaubt" })
    ).toThrow();
  });

  it("strictly allowlists the AI adaptation request", () => {
    const request = {
      activityId: APPROVED_ACTIVITIES[0]!.id,
      requestedVariant: "quieter" as const,
      ageBand: "4_6" as const,
      availableMinutes: 45 as const,
      childEnergy: "low" as const,
      caregiverEnergy: "medium" as const,
      setting: "outdoor" as const,
      constraints: [],
      availableMaterials: null,
      excludedMaterials: [],
      excludedHazards: [],
      maxBudgetEur: null
    };
    expect(AIAdaptationRequestSchema.parse(request)).toEqual(request);
    for (const forbidden of ["name", "plz", "birthdate", "latitude", "longitude"]) {
      expect(() =>
        AIAdaptationRequestSchema.parse({ ...request, [forbidden]: "forbidden" })
      ).toThrow();
    }
  });

  it("requires curated safety on every adapted plan", () => {
    const activity = APPROVED_ACTIVITIES[0]!;
    const plan = {
      schemaVersion: "1.0.0",
      activityId: activity.id,
      title: activity.title,
      summary: activity.teaser,
      steps: activity.steps,
      parentPrompts: activity.parentPrompts,
      variants: activity.variants,
      safety: activity.safety,
      generatedBy: "curated" as const
    };
    expect(AdaptedPlanSchema.parse(plan).safety).toEqual(activity.safety);
    const unsafePlan: Record<string, unknown> = { ...plan };
    delete unsafePlan.safety;
    expect(() => AdaptedPlanSchema.parse(unsafePlan)).toThrow();
  });
});
