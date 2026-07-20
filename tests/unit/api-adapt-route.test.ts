import { beforeEach, describe, expect, it, vi } from "vitest";

import { APPROVED_ACTIVITIES } from "@/src/domain";
import { createAdaptRoute } from "@/app/api/adapt/route";
import {
  buildCuratedPlan,
  type AdaptationResult,
  type adaptActivity
} from "@/src/server/ai-adaptation";
import type { AIAdaptationRequest } from "@/src/domain/schemas";

const activity = APPROVED_ACTIVITIES[0]!;
const body: AIAdaptationRequest = {
  activityId: activity.id,
  ageBand: "4_6",
  availableMinutes: 60,
  childEnergy: "low",
  caregiverEnergy: "low",
  setting: "outdoor",
  constraints: [],
  availableMaterials: null,
  excludedMaterials: [],
  excludedHazards: [],
  maxBudgetEur: null
};
const curatedResult: AdaptationResult = {
  status: "disabled",
  plan: buildCuratedPlan(activity, body)
};

function requestWith(
  overrides: {
    body?: BodyInit | null;
    contentType?: string | null;
    origin?: string | null;
    secFetchSite?: string | null;
    extraHeaders?: Record<string, string>;
  } = {}
): Request {
  const headers = new Headers({
    "content-type": overrides.contentType ?? "application/json",
    origin: overrides.origin ?? "https://app.example",
    "sec-fetch-site": overrides.secFetchSite ?? "same-origin",
    "x-forwarded-for": "192.0.2.10",
    ...overrides.extraHeaders
  });
  if (overrides.contentType === null) headers.delete("content-type");
  if (overrides.origin === null) headers.delete("origin");
  if (overrides.secFetchSite === null) headers.delete("sec-fetch-site");
  return new Request("https://app.example/api/adapt", {
    method: "POST",
    headers,
    body: overrides.body === undefined ? JSON.stringify(body) : overrides.body
  });
}

describe("POST /api/adapt boundary", () => {
  const adapt = vi.fn(
    async (args: Parameters<typeof adaptActivity>[0]) => {
      void args;
      return curatedResult;
    }
  );
  const post = createAdaptRoute({
    adapt,
    getActivities: () => [activity]
  });

  beforeEach(() => adapt.mockClear());

  it("accepts a small same-origin JSON request", async () => {
    const response = await post(requestWith());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(adapt).toHaveBeenCalledTimes(1);
    expect(adapt.mock.calls[0]?.[0].callerKey).toBe("192.0.2.10");
  });

  it("rejects a hard-gate mismatch before invoking the adapter", async () => {
    const response = await post(
      requestWith({
        body: JSON.stringify({ ...body, availableMinutes: 10 })
      })
    );
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: "ACTIVITY_CONTEXT_MISMATCH"
    });
    expect(adapt).not.toHaveBeenCalled();
  });

  it.each([
    { label: "cross-site origin", overrides: { origin: "https://evil.example" } },
    { label: "Sec-Fetch-Site cross-site", overrides: { secFetchSite: "cross-site" } },
    { label: "missing Origin", overrides: { origin: null } },
    { label: "missing Sec-Fetch-Site", overrides: { secFetchSite: null } }
  ])("rejects $label", async ({ overrides }) => {
    const response = await post(requestWith(overrides));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "CROSS_SITE_REQUEST_REJECTED" });
    expect(adapt).not.toHaveBeenCalled();
  });

  it.each([null, "text/plain", "application/x-www-form-urlencoded"])(
    "rejects non-JSON content type %s",
    async (contentType) => {
      const response = await post(requestWith({ contentType }));
      expect(response.status).toBe(415);
      expect(await response.json()).toEqual({ error: "UNSUPPORTED_MEDIA_TYPE" });
      expect(adapt).not.toHaveBeenCalled();
    }
  );

  it("rejects unsupported content encoding", async () => {
    const response = await post(
      requestWith({ extraHeaders: { "content-encoding": "gzip" } })
    );
    expect(response.status).toBe(415);
    expect(adapt).not.toHaveBeenCalled();
  });

  it("enforces the streaming body-size cap without trusting Content-Length", async () => {
    const oversized = JSON.stringify({ ...body, padding: "x".repeat(5_000) });
    const response = await post(requestWith({ body: oversized }));
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "BODY_TOO_LARGE" });
    expect(adapt).not.toHaveBeenCalled();
  });

  it("rejects a declared oversized body before reading it", async () => {
    const response = await post(
      requestWith({ extraHeaders: { "content-length": "5000" } })
    );
    expect(response.status).toBe(413);
    expect(adapt).not.toHaveBeenCalled();
  });

  it("never serializes an internal fingerprint from an injected adapter", async () => {
    const unsafeAdapter = vi.fn(async () => ({
      ...curatedResult,
      fingerprint: "internal-only"
    })) as unknown as typeof adaptActivity;
    const hardenedPost = createAdaptRoute({
      adapt: unsafeAdapter,
      getActivities: () => [activity]
    });
    const response = await hardenedPost(requestWith());
    const serialized = JSON.stringify(await response.json());
    expect(serialized).not.toContain("fingerprint");
    expect(serialized).not.toContain("internal-only");
  });
});
