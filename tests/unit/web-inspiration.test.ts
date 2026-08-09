import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  INSPIRATION_BLUEPRINTS,
  evaluateHardGates,
  type WebInspirationRequest
} from "@/src/domain";
import {
  generateWebInspiration,
  getEligibleInspirationBlueprints,
  resetWebInspirationStateForTests,
  resolveWebInspirationConfig,
  type WebInspirationModelCall
} from "@/src/server/web-inspiration";

const request: WebInspirationRequest = {
  ageBand: "4_6",
  availableMinutes: 10,
  setting: "outdoor",
  childEnergy: "low",
  caregiverEnergy: "low",
  maxBudgetEur: 0,
  themes: ["nature"],
  constraints: ["no_car", "no_materials"]
};

const enabledEnv = {
  NODE_ENV: "test",
  ENABLE_WEB_INSPIRATION: "true",
  OPENAI_API_KEY: "test-only-placeholder",
  OPENAI_MODEL_INSPIRATION: "gpt-5.6-terra",
  OPENAI_WEB_SEARCH_TIMEOUT_MS: "15000"
} as NodeJS.ProcessEnv;

const sourceUrl = "https://www.nabu.de/familie/mikroaktivitaeten";
const unrelatedTrustedSourceUrl = "https://familienportal.de/familie/spielideen";
const safeModeration = async () => ({ flagged: false });

function modelCallWith(
  summary?: string
): WebInspirationModelCall {
  return async ({ candidates }) => ({
    output: {
      inspirations: candidates.slice(0, 3).map((candidate) => ({
        blueprintId: candidate.id,
        title: candidate.title,
        summary: summary ?? candidate.teaser,
        sourceUrls: [sourceUrl]
      })) as [
        {
          blueprintId: string;
          title: string;
          summary: string;
          sourceUrls: [string];
        },
        {
          blueprintId: string;
          title: string;
          summary: string;
          sourceUrls: [string];
        },
        {
          blueprintId: string;
          title: string;
          summary: string;
          sourceUrls: [string];
        }
      ]
    },
    sources: [sourceUrl]
  });
}

describe("web-grounded inspiration boundary", () => {
  beforeEach(() => resetWebInspirationStateForTests());

  it("keeps all nine editorial blueprints outside the curated library contract", () => {
    expect(INSPIRATION_BLUEPRINTS).toHaveLength(9);
    expect(
      INSPIRATION_BLUEPRINTS.every(
        (blueprint) =>
          blueprint.provenance.kind === "editorial_blueprint" &&
          blueprint.provenance.editorialStatus === "approved"
      )
    ).toBe(true);
  });

  it("applies every hard gate before any model call", () => {
    const candidates = getEligibleInspirationBlueprints(request);
    expect(candidates).toHaveLength(3);
    for (const candidate of candidates) {
      expect(
        evaluateHardGates(candidate, {
          schemaVersion: "1.0.0",
          ...request,
          seed: "web-boundary-test"
        })
      ).toEqual([]);
    }
  });

  it("performs no external call when the feature or key is unavailable", async () => {
    const modelCall = vi.fn();
    const moderationCheck = vi.fn();
    const result = await generateWebInspiration({
      request,
      env: {
        NODE_ENV: "test",
        ENABLE_WEB_INSPIRATION: "false"
      } as NodeJS.ProcessEnv,
      modelCall,
      moderationCheck
    });
    expect(result).toEqual({ status: "disabled" });
    expect(modelCall).not.toHaveBeenCalled();
    expect(moderationCheck).not.toHaveBeenCalled();
  });

  it("reattaches immutable editorial age, steps and safety to all three items", async () => {
    const modelCall = vi.fn(modelCallWith());
    const result = await generateWebInspiration({
      request,
      env: enabledEnv,
      modelCall,
      moderationCheck: safeModeration,
      callerKey: "test-caller"
    });

    expect(modelCall).toHaveBeenCalledTimes(1);
    expect(result.status).toBe("generated");
    if (result.status !== "generated") return;

    expect(result.items).toHaveLength(3);
    for (const item of result.items) {
      const blueprint = INSPIRATION_BLUEPRINTS.find(
        ({ id }) => id === item.blueprintId
      )!;
      expect(item.ageMinMonths).toBe(blueprint.ageMinMonths);
      expect(item.ageMaxMonths).toBe(blueprint.ageMaxMonths);
      expect(item.durationMinutes).toBe(blueprint.durationMinutes);
      expect(item.steps).toEqual(blueprint.steps);
      expect(item.parentPrompts).toEqual(blueprint.parentPrompts);
      expect(item.safety).toEqual(blueprint.safety);
      expect(item.sources).toEqual([{ url: sourceUrl, label: "nabu.de" }]);
    }
  });

  it("fails closed when model wording is not canonical", async () => {
    const result = await generateWebInspiration({
      request,
      env: enabledEnv,
      modelCall: modelCallWith("Diese Idee ist für Kinder ab 3 Jahre."),
      moderationCheck: safeModeration,
      callerKey: "unsafe-wording-caller"
    });
    expect(result).toEqual({ status: "unavailable" });
  });

  it("fails closed when sources are untrusted or moderation flags output", async () => {
    const untrusted: WebInspirationModelCall = async ({ candidates }) => ({
      output: {
        inspirations: candidates.slice(0, 3).map((candidate) => ({
          blueprintId: candidate.id,
          title: candidate.title,
          summary: candidate.teaser,
          sourceUrls: ["https://tracking.example/idea"]
        })) as [
          {
            blueprintId: string;
            title: string;
            summary: string;
            sourceUrls: [string];
          },
          {
            blueprintId: string;
            title: string;
            summary: string;
            sourceUrls: [string];
          },
          {
            blueprintId: string;
            title: string;
            summary: string;
            sourceUrls: [string];
          }
        ]
      },
      sources: ["https://tracking.example/idea"]
    });
    await expect(
      generateWebInspiration({
        request,
        env: enabledEnv,
        modelCall: untrusted,
        moderationCheck: safeModeration,
        callerKey: "untrusted-source-caller"
      })
    ).resolves.toEqual({ status: "unavailable" });

    await expect(
      generateWebInspiration({
        request,
        env: enabledEnv,
        modelCall: modelCallWith(),
        moderationCheck: async () => ({ flagged: true }),
        callerKey: "flagged-output-caller"
      })
    ).resolves.toEqual({ status: "unavailable" });
  });

  it("rejects an item whose claimed source was not used by its web search", async () => {
    const mismatchedSources: WebInspirationModelCall = async ({ candidates }) => ({
      output: {
        inspirations: candidates.slice(0, 3).map((candidate) => ({
          blueprintId: candidate.id,
          title: candidate.title,
          summary: candidate.teaser,
          sourceUrls: [unrelatedTrustedSourceUrl]
        })) as [
          {
            blueprintId: string;
            title: string;
            summary: string;
            sourceUrls: [string];
          },
          {
            blueprintId: string;
            title: string;
            summary: string;
            sourceUrls: [string];
          },
          {
            blueprintId: string;
            title: string;
            summary: string;
            sourceUrls: [string];
          }
        ]
      },
      sources: [sourceUrl]
    });
    await expect(
      generateWebInspiration({
        request,
        env: enabledEnv,
        modelCall: mismatchedSources,
        moderationCheck: safeModeration,
        callerKey: "mismatched-source-caller"
      })
    ).resolves.toEqual({ status: "unavailable" });
  });

  it("counts cache hits toward the bounded caller request budget", async () => {
    const modelCall = vi.fn(modelCallWith());
    const results = [];
    for (let index = 0; index < 6; index += 1) {
      results.push(
        await generateWebInspiration({
          request,
          env: enabledEnv,
          modelCall,
          moderationCheck: safeModeration,
          callerKey: "cache-budget-caller",
          now: 1_000 + index
        })
      );
    }
    expect(results.at(-1)).toEqual({ status: "rate_limited" });
    expect(modelCall).toHaveBeenCalledTimes(1);
  });

  it("uses a bounded production configuration", () => {
    expect(
      resolveWebInspirationConfig({
        NODE_ENV: "test",
        ENABLE_WEB_INSPIRATION: "true",
        OPENAI_API_KEY: "present",
        OPENAI_WEB_SEARCH_TIMEOUT_MS: "999999"
      } as NodeJS.ProcessEnv)
    ).toMatchObject({
      enabled: true,
      model: "gpt-5.6-terra",
      timeoutMs: 45_000
    });
  });

  it("defaults the optional web feature to disabled until private ingress is configured", () => {
    expect(
      resolveWebInspirationConfig({
        NODE_ENV: "production",
        OPENAI_API_KEY: "present"
      } as NodeJS.ProcessEnv).enabled
    ).toBe(false);
  });
});
