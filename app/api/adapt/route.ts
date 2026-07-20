import {
  evaluateHardGates,
  getApprovedActivities,
  type Activity
} from "@/src/domain";
import { AIAdaptationRequestSchema } from "@/src/domain/schemas";
import {
  adaptActivity,
  buildAdaptationRecommendationContext,
  type AdaptationResult
} from "@/src/server/ai-adaptation";

const MAX_BODY_BYTES = 4_096;
const JSON_HEADERS = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8"
};

type AdaptFunction = typeof adaptActivity;
type RouteDependencies = {
  adapt?: AdaptFunction;
  getActivities?: () => readonly Activity[];
};

type BoundedBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; error: "BODY_TOO_LARGE" | "INVALID_JSON" };

function errorResponse(error: string, status: number): Response {
  return Response.json({ error }, { status, headers: JSON_HEADERS });
}

function hasJsonContentType(request: Request): boolean {
  return (
    request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() ===
    "application/json"
  );
}

function isSameOriginBrowserRequest(request: Request): boolean {
  if (request.headers.get("sec-fetch-site")?.toLowerCase() !== "same-origin") {
    return false;
  }
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function readBoundedJson(request: Request): Promise<BoundedBodyResult> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    const parsedLength = Number(declaredLength);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
      return { ok: false, error: "BODY_TOO_LARGE" };
    }
  }

  const reader = request.body?.getReader();
  if (!reader) return { ok: false, error: "INVALID_JSON" };
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let totalBytes = 0;
  let body = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      totalBytes += chunk.value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return { ok: false, error: "BODY_TOO_LARGE" };
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    body += decoder.decode();
    return { ok: true, value: JSON.parse(body) as unknown };
  } catch {
    return { ok: false, error: "INVALID_JSON" };
  } finally {
    reader.releaseLock();
  }
}

function callerBucket(request: Request): string {
  // Proxy headers are only a best-effort local bucket; adaptActivity hashes and
  // bounds the value before storing it in process-local state.
  const candidate =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",", 1)[0] ??
    "anonymous";
  return candidate.trim().slice(0, 128) || "anonymous";
}

function publicResult(result: AdaptationResult): AdaptationResult {
  if (result.status === "curated_fallback") {
    return { status: result.status, plan: result.plan, reason: result.reason };
  }
  return { status: result.status, plan: result.plan };
}

export function createAdaptRoute(
  dependencies: RouteDependencies = {}
): (request: Request) => Promise<Response> {
  const adapt = dependencies.adapt ?? adaptActivity;
  const getActivities = dependencies.getActivities ?? getApprovedActivities;

  return async function handlePost(request: Request): Promise<Response> {
    if (!isSameOriginBrowserRequest(request)) {
      return errorResponse("CROSS_SITE_REQUEST_REJECTED", 403);
    }
    if (!hasJsonContentType(request)) {
      return errorResponse("UNSUPPORTED_MEDIA_TYPE", 415);
    }
    const contentEncoding = request.headers.get("content-encoding");
    if (contentEncoding && contentEncoding.toLowerCase() !== "identity") {
      return errorResponse("UNSUPPORTED_CONTENT_ENCODING", 415);
    }

    const body = await readBoundedJson(request);
    if (!body.ok) {
      return errorResponse(body.error, body.error === "BODY_TOO_LARGE" ? 413 : 400);
    }

    const parsed = AIAdaptationRequestSchema.safeParse(body.value);
    if (!parsed.success) {
      return errorResponse("INVALID_ADAPTATION_REQUEST", 400);
    }

    const activity = getActivities().find(
      (candidate) => candidate.id === parsed.data.activityId
    );
    if (!activity) {
      return errorResponse("ACTIVITY_NOT_AVAILABLE", 404);
    }
    if (
      evaluateHardGates(
        activity,
        buildAdaptationRecommendationContext(parsed.data)
      ).length > 0
    ) {
      return errorResponse("ACTIVITY_CONTEXT_MISMATCH", 409);
    }

    try {
      const result = await adapt({
        activity,
        request: parsed.data,
        callerKey: callerBucket(request)
      });
      return Response.json(publicResult(result), {
        status: result.status === "rate_limited" ? 429 : 200,
        headers: JSON_HEADERS
      });
    } catch {
      return errorResponse("ADAPTATION_UNAVAILABLE", 503);
    }
  };
}

export const POST = createAdaptRoute();
