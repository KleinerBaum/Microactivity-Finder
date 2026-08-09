import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Activity, AIAdaptationRequest } from "@/src/domain/schemas";
import {
  adaptActivity,
  buildAIOutboundPayload,
  resetAIAdaptationStateForTests
} from "@/src/server/ai-adaptation";
import {
  containsSafetyWeakeningClaim,
  validateModelWording,
  type ModerationCheck
} from "@/src/server/moderation";

const activity: Activity = {
  schemaVersion: "1.0.0",
  id: "wolkenkino",
  locale: "de-DE",
  title: "Wolkenkino",
  teaser: "Gemeinsam Formen in den Wolken entdecken.",
  ageMinMonths: 24,
  ageMaxMonths: 72,
  durationMinutes: 30,
  prepMinutes: 0,
  setting: "outdoor",
  childEnergy: "low",
  caregiverEffort: "low",
  estimatedCostEur: 0,
  requiresCar: false,
  themes: ["nature", "mindfulness"],
  developmentGoals: ["language", "sensory"],
  materialsRequired: [],
  weatherFit: ["cloudy"],
  accessibility: {
    strollerSuitable: true,
    lowSensory: true,
    stepFree: true
  },
  steps: [
    { id: "look-up", text: "Sucht einen ruhigen, freien Blick nach oben." },
    { id: "describe", text: "Beschreibt abwechselnd eine Wolkenform." }
  ],
  parentPrompts: [
    { kind: "say", text: "Welche Form kannst du entdecken?" },
    { kind: "do", text: "Zeige langsam auf eine Wolke." }
  ],
  variants: {
    quieter: {
      title: "Stilles Wolkenkino",
      summary: "Schaut eine Minute still nach oben.",
      steps: ["Setzt euch ruhig hin.", "Zeigt nur mit dem Finger auf Formen."],
      contract: { mode: "safety_invariant" }
    },
    moreActive: {
      title: "Wolkenbewegungen",
      summary: "Stellt gefundene Formen mit dem Körper dar.",
      steps: ["Findet eine Form.", "Stellt sie auf freier Fläche nach."],
      contract: { mode: "safety_invariant" }
    },
    indoor: {
      title: "Wolken am Fenster",
      summary: "Beobachtet Wolken sicher durch ein geschlossenes Fenster.",
      steps: ["Bleibt auf dem Boden.", "Schaut durch das geschlossene Fenster."],
      contract: { mode: "context_revalidation", setting: "indoor" }
    },
    noMaterials: {
      title: "Wolkenkino ohne Material",
      summary: "Ihr braucht nur einen freien Blick.",
      steps: ["Sucht einen sicheren Platz.", "Beschreibt eure Wolkenbilder."],
      contract: { mode: "context_revalidation", materialsRequired: [] }
    }
  },
  safety: {
    level: "low",
    supervision: "within_reach",
    hazards: ["traffic"],
    mitigations: ["Nur abseits von Straßen stehen bleiben."],
    stopConditions: ["Beendet die Aktivität, wenn die Umgebung unübersichtlich wird."]
  },
  provenance: {
    kind: "curated",
    sourceRepo: "KleinerBaum/Miris-Mikroabenteuer-Guide-2026",
    sourceCommit: "c56c8deb4ff152e606f62923403c6cd38082f6ab",
    sourceId: "wolkenkino",
    editorialStatus: "approved",
    reviewedAt: "2026-07-20T00:00:00.000Z"
  }
};

const request: AIAdaptationRequest = {
  activityId: "wolkenkino",
  requestedVariant: "quieter",
  ageBand: "2_3",
  availableMinutes: 30,
  childEnergy: "low",
  caregiverEnergy: "low",
  setting: "outdoor",
  constraints: [],
  availableMaterials: null,
  excludedMaterials: [],
  excludedHazards: [],
  maxBudgetEur: null
};

const enabledEnv = {
  NODE_ENV: "test",
  ENABLE_AI_ADAPTATION: "true",
  OPENAI_API_KEY: "test-only-placeholder",
  OPENAI_MODEL_ACTIVITY: "gpt-5.6-terra",
  OPENAI_REQUEST_TIMEOUT_MS: "15000"
} as NodeJS.ProcessEnv;

const safeModeration: ModerationCheck = async () => ({ flagged: false });
const safeWording = {
  title: activity.variants.quieter.title,
  summary: activity.variants.quieter.summary
};

describe("AI adaptation boundary", () => {
  beforeEach(() => resetAIAdaptationStateForTests());

  it("uses an allowlisted payload without personal or exact location fields", () => {
    const payload = buildAIOutboundPayload(activity, request);
    expect(Object.keys(payload.context).sort()).toEqual([
      "ageBand",
      "availableMinutes",
      "caregiverEnergy",
      "childEnergy",
      "requestedVariant",
      "setting"
    ]);
    const serialized = JSON.stringify(payload).toLowerCase();
    for (const forbidden of [
      "name",
      "plz",
      "postcode",
      "birthdate",
      "birthday",
      "latitude",
      "longitude",
      "address"
    ]) {
      expect(serialized).not.toContain(`"${forbidden}"`);
    }
  });

  it("performs no external call when adaptation is disabled", async () => {
    const modelCall = vi.fn();
    const moderationCheck = vi.fn();
    const result = await adaptActivity({
      activity,
      request,
      env: {
        NODE_ENV: "test",
        ENABLE_AI_ADAPTATION: "false"
      } as NodeJS.ProcessEnv,
      modelCall,
      moderationCheck
    });
    expect(result.status).toBe("disabled");
    expect(modelCall).not.toHaveBeenCalled();
    expect(moderationCheck).not.toHaveBeenCalled();
  });

  it("performs no external call in production even with a flag and key", async () => {
    const modelCall = vi.fn();
    const moderationCheck = vi.fn();
    const result = await adaptActivity({
      activity,
      request,
      env: {
        NODE_ENV: "production",
        ENABLE_AI_ADAPTATION: "true",
        OPENAI_API_KEY: "test-only-placeholder"
      } as NodeJS.ProcessEnv,
      modelCall,
      moderationCheck
    });
    expect(result.status).toBe("disabled");
    expect(modelCall).not.toHaveBeenCalled();
    expect(moderationCheck).not.toHaveBeenCalled();
  });

  it("rejects an ineligible activity before moderation or model calls", async () => {
    const modelCall = vi.fn();
    const moderationCheck = vi.fn();
    const result = await adaptActivity({
      activity,
      request: { ...request, availableMinutes: 20 },
      env: enabledEnv,
      modelCall,
      moderationCheck
    });
    expect(result).toMatchObject({
      status: "curated_fallback",
      reason: "activity_context_mismatch"
    });
    expect(modelCall).not.toHaveBeenCalled();
    expect(moderationCheck).not.toHaveBeenCalled();
  });

  it("reattaches curated behavior and safety without exposing a fingerprint", async () => {
    const result = await adaptActivity({
      activity,
      request,
      env: enabledEnv,
      moderationCheck: safeModeration,
      modelCall: async () => safeWording
    });
    expect(result.status).toBe("adapted");
    expect(result).not.toHaveProperty("fingerprint");
    expect(result.plan.safety).toEqual(activity.safety);
    expect(result.plan.parentPrompts).toEqual(activity.parentPrompts);
    expect(result.plan.variants).toEqual(activity.variants);
    expect(result.plan.steps.map((step) => step.text)).toEqual(
      activity.variants.quieter.steps
    );
  });

  it.each([
    "Das Kind kann diese Idee alleine durchführen.",
    "Dafür ist keine erwachsene Begleitung erforderlich.",
    "Du kannst weggehen, während dein Kind spielt.",
    "Nur gelegentlich nachsehen reicht aus."
  ])("rejects supervision-weakening paraphrase: %s", async (summary) => {
    expect(containsSafetyWeakeningClaim(summary)).toBe(true);
    const result = await adaptActivity({
      activity,
      request,
      env: enabledEnv,
      moderationCheck: safeModeration,
      modelCall: async () => ({ title: "Wolkenkino", summary })
    });
    expect(result).toMatchObject({
      status: "curated_fallback",
      reason: "safety_claim_rejected"
    });
  });

  it.each([
    ["Für Kinder ab 3 Jahre.", "age_claim_rejected"],
    ["Nehmt dafür einen Ball mit.", "invented_material_rejected"],
    ["Probiert die Idee in der Küche.", "invented_location_rejected"],
    ["Setzt euch direkt an den Teich.", "invented_hazard_rejected"],
    ["Ein schöner Moment in 40215.", "pii_guard_rejected"],
    ["Ein ruhiger Moment für Carla.", "pii_guard_rejected"]
  ])("rejects invented domain or PII claim: %s", (summary, reason) => {
    expect(
      validateModelWording({
        activity,
        wording: { title: "Wolkenkino", summary },
        selectedPlan: activity.variants.quieter.steps
      })
    ).toEqual({ safe: false, reason });
  });

  it.each([
    "Gemeinsam Seifenblasen beobachten.",
    "Ein ruhiger Moment auf der Terrasse."
  ])("rejects a non-canonical model wording: %s", async (summary) => {
    const result = await adaptActivity({
      activity,
      request,
      env: enabledEnv,
      moderationCheck: safeModeration,
      modelCall: async () => ({ title: safeWording.title, summary })
    });
    expect(result).toMatchObject({
      status: "curated_fallback",
      reason: "non_canonical_wording_rejected"
    });
  });

  it("fails closed for flagged input before the model call", async () => {
    const modelCall = vi.fn();
    const result = await adaptActivity({
      activity,
      request,
      env: enabledEnv,
      modelCall,
      moderationCheck: async ({ stage }) => ({ flagged: stage === "input" })
    });
    expect(result).toMatchObject({
      status: "curated_fallback",
      reason: "input_moderation_flagged"
    });
    expect(modelCall).not.toHaveBeenCalled();
  });

  it("fails closed for flagged output", async () => {
    const result = await adaptActivity({
      activity,
      request,
      env: enabledEnv,
      modelCall: async () => safeWording,
      moderationCheck: async ({ stage }) => ({ flagged: stage === "output" })
    });
    expect(result).toMatchObject({
      status: "curated_fallback",
      reason: "output_moderation_flagged"
    });
  });

  it("fails closed when moderation is unavailable", async () => {
    const modelCall = vi.fn();
    const result = await adaptActivity({
      activity,
      request,
      env: enabledEnv,
      modelCall,
      moderationCheck: async () => {
        throw new Error("simulated moderation outage");
      }
    });
    expect(result).toMatchObject({
      status: "curated_fallback",
      reason: "moderation_unavailable"
    });
    expect(modelCall).not.toHaveBeenCalled();
  });

  it("rejects value-level PII in curated outbound values", async () => {
    const modelCall = vi.fn();
    const result = await adaptActivity({
      activity: { ...activity, teaser: "Treffpunkt ist die PLZ 40215." },
      request,
      env: enabledEnv,
      modelCall,
      moderationCheck: safeModeration
    });
    expect(result).toMatchObject({
      status: "curated_fallback",
      reason: "pii_guard_rejected"
    });
    expect(modelCall).not.toHaveBeenCalled();
  });

  it("deduplicates parallel identical requests in-flight", async () => {
    let releaseModel!: (value: typeof safeWording) => void;
    const modelCall = vi.fn(
      () =>
        new Promise<typeof safeWording>((resolve) => {
          releaseModel = resolve;
        })
    );
    const first = adaptActivity({
      activity,
      request,
      callerKey: "caller-a",
      env: enabledEnv,
      moderationCheck: safeModeration,
      modelCall
    });
    const second = adaptActivity({
      activity,
      request,
      callerKey: "caller-a",
      env: enabledEnv,
      moderationCheck: safeModeration,
      modelCall
    });
    await vi.waitFor(() => expect(modelCall).toHaveBeenCalledTimes(1));
    releaseModel(safeWording);
    const [firstResult, secondResult] = await Promise.all([first, second]);
    expect(firstResult).toEqual(secondResult);
    expect(modelCall).toHaveBeenCalledTimes(1);
  });

  it("fails closed for a second distinct concurrent request from one caller", async () => {
    let releaseModel!: (value: typeof safeWording) => void;
    const modelCall = vi.fn(
      () =>
        new Promise<typeof safeWording>((resolve) => {
          releaseModel = resolve;
        })
    );
    const first = adaptActivity({
      activity,
      request,
      callerKey: "caller-a",
      env: enabledEnv,
      moderationCheck: safeModeration,
      modelCall
    });
    await vi.waitFor(() => expect(modelCall).toHaveBeenCalledTimes(1));

    const second = await adaptActivity({
      activity,
      request: { ...request, requestedVariant: "moreActive" },
      callerKey: "caller-a",
      env: enabledEnv,
      moderationCheck: safeModeration,
      modelCall
    });

    expect(second.status).toBe("rate_limited");
    releaseModel(safeWording);
    await expect(first).resolves.toMatchObject({ status: "adapted" });
    expect(modelCall).toHaveBeenCalledTimes(1);
  });

  it("deduplicates sequential requests in the bounded response cache", async () => {
    const modelCall = vi.fn(async () => safeWording);
    await adaptActivity({
      activity,
      request,
      callerKey: "caller-a",
      env: enabledEnv,
      moderationCheck: safeModeration,
      modelCall,
      now: 1_000
    });
    await adaptActivity({
      activity,
      request,
      callerKey: "caller-a",
      env: enabledEnv,
      moderationCheck: safeModeration,
      modelCall,
      now: 2_000
    });
    expect(modelCall).toHaveBeenCalledTimes(1);
  });

  it("applies the bounded per-caller request limit even to cache hits", async () => {
    const modelCall = vi.fn(async () => safeWording);
    const results = [];
    for (let index = 0; index < 9; index += 1) {
      results.push(
        await adaptActivity({
          activity,
          request,
          callerKey: "caller-a",
          env: enabledEnv,
          moderationCheck: safeModeration,
          modelCall,
          now: 1_000 + index
        })
      );
    }
    expect(results.at(-1)?.status).toBe("rate_limited");
    expect(modelCall).toHaveBeenCalledTimes(1);
  });
});
