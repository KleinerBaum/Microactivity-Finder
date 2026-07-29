import { beforeEach, describe, expect, it, vi } from "vitest";

import { createInspireRoute } from "@/app/api/inspire/route";
import type {
  WebInspirationRequest,
  WebInspirationResult
} from "@/src/domain";
import type { generateWebInspiration } from "@/src/server/web-inspiration";

const body: WebInspirationRequest = {
  ageBand: "4_6",
  availableMinutes: 20,
  setting: "outdoor",
  childEnergy: "low",
  caregiverEnergy: "low",
  maxBudgetEur: 0,
  themes: ["nature"],
  constraints: ["no_car"]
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
    "x-forwarded-for": "192.0.2.20",
    ...overrides.extraHeaders
  });
  if (overrides.contentType === null) headers.delete("content-type");
  if (overrides.origin === null) headers.delete("origin");
  if (overrides.secFetchSite === null) headers.delete("sec-fetch-site");
  return new Request("https://app.example/api/inspire", {
    method: "POST",
    headers,
    body: overrides.body === undefined ? JSON.stringify(body) : overrides.body
  });
}

describe("POST /api/inspire boundary", () => {
  const disabledResult: WebInspirationResult = { status: "disabled" };
  const generate = vi.fn(
    async (args: Parameters<typeof generateWebInspiration>[0]) => {
      void args;
      return disabledResult;
    }
  );
  const post = createInspireRoute({ generate });

  beforeEach(() => generate.mockClear());

  it("accepts only a small same-origin finite JSON request", async () => {
    const response = await post(requestWith());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(disabledResult);
    expect(generate).toHaveBeenCalledTimes(1);
    expect(generate.mock.calls[0]?.[0].callerKey).toBe("192.0.2.20");
    expect(generate.mock.calls[0]?.[0].request).toEqual(body);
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
    expect(generate).not.toHaveBeenCalled();
  });

  it("rejects free text and identifying fields at the strict schema boundary", async () => {
    const response = await post(
      requestWith({
        body: JSON.stringify({
          ...body,
          childName: "Nicht erlaubt",
          exactLocation: "Nicht erlaubt"
        })
      })
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "INVALID_INSPIRATION_REQUEST"
    });
    expect(generate).not.toHaveBeenCalled();
  });

  it.each([null, "text/plain", "application/x-www-form-urlencoded"])(
    "rejects non-JSON content type %s",
    async (contentType) => {
      const response = await post(requestWith({ contentType }));
      expect(response.status).toBe(415);
      expect(generate).not.toHaveBeenCalled();
    }
  );

  it("enforces content encoding and streaming size caps", async () => {
    const encoded = await post(
      requestWith({ extraHeaders: { "content-encoding": "gzip" } })
    );
    expect(encoded.status).toBe(415);

    const oversized = await post(
      requestWith({
        body: JSON.stringify({ ...body, padding: "x".repeat(5_000) })
      })
    );
    expect(oversized.status).toBe(413);
    expect(generate).not.toHaveBeenCalled();
  });

  it("maps bounded failure states to retryable HTTP responses", async () => {
    const rateLimited = createInspireRoute({
      generate: vi.fn(async () => ({ status: "rate_limited" as const }))
    });
    const unavailable = createInspireRoute({
      generate: vi.fn(async () => ({ status: "unavailable" as const }))
    });
    expect((await rateLimited(requestWith())).status).toBe(429);
    expect((await unavailable(requestWith())).status).toBe(503);
  });

  it("does not serialize fields outside the public result schema", async () => {
    const unsafeGenerate = vi.fn(async () => ({
      status: "disabled" as const,
      secretFingerprint: "internal-only"
    })) as unknown as typeof generateWebInspiration;
    const hardenedPost = createInspireRoute({ generate: unsafeGenerate });
    const response = await hardenedPost(requestWith());
    expect(response.status).toBe(503);
    expect(JSON.stringify(await response.json())).not.toContain("internal-only");
  });
});
