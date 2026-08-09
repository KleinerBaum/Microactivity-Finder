import { describe, expect, it } from "vitest";

import {
  createRecommendationSeed,
  parseRecommendationContextFromSearchParams,
  sanitizeRecommendationSearchParams,
  serializeRecommendationContext,
  withRecentActivityIds,
} from "@/src/domain";

describe("recommendation URL contract", () => {
  it("keeps only documented, non-identifying context fields", () => {
    const source = new URLSearchParams(
      "ageBand=4_6&availableMinutes=90&setting=outdoor&childEnergy=low&caregiverEnergy=medium&maxBudgetEur=0&themes=nature&themes=nature&constraints=no_car&name=Anna&exactLocation=Park&seed=2026-08-09",
    );
    const safe = sanitizeRecommendationSearchParams(source);

    expect(safe.toString()).toBe(
      "ageBand=4_6&availableMinutes=90&setting=outdoor&childEnergy=low&caregiverEnergy=medium&maxBudgetEur=0&themes=nature&constraints=no_car&seed=2026-08-09",
    );
    expect(safe.toString()).not.toMatch(/name|location/i);
  });

  it("uses Europe/Berlin for the deterministic daily seed", () => {
    expect(createRecommendationSeed(new Date("2026-08-09T22:30:00.000Z"))).toBe(
      "2026-08-10",
    );
  });

  it("keeps local recency out of URLs while using it for the recommendation context", () => {
    const parsed = parseRecommendationContextFromSearchParams(
      new URLSearchParams(
        "ageBand=4_6&availableMinutes=90&setting=outdoor&childEnergy=low&caregiverEnergy=medium&seed=2026-08-09",
      ),
    );
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const withRecent = withRecentActivityIds(parsed.data, ["wolkenkino"]);
    expect(withRecent.recentActivityIds).toEqual(["wolkenkino"]);
    expect(serializeRecommendationContext(withRecent)).not.toContain("recentActivityIds");
  });
});
