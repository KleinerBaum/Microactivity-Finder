import { createHash } from "node:crypto";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";

import { SCHEMA_VERSION } from "@/src/domain/constants";
import {
  AdaptedPlanSchema,
  AIAdaptationRequestSchema,
  RecommendationContextSchema,
  type Activity,
  type AdaptedPlan,
  type AIAdaptationRequest,
  type RecommendationContext
} from "@/src/domain/schemas";
import { evaluateHardGates } from "@/src/domain/recommender";
import {
  containsValueLevelPII,
  defaultModerationCheck,
  isFiniteAdaptationRequest,
  validateModelWording,
  type ModerationCheck
} from "@/src/server/moderation";

const DEFAULT_MODEL = "gpt-5.6-terra";
const DEFAULT_TIMEOUT_MS = 15_000;
const CACHE_TTL_MS = 5 * 60_000;
const RATE_WINDOW_MS = 10 * 60_000;
const GLOBAL_RATE_LIMIT = 60;
const CALLER_RATE_LIMIT = 8;
const GLOBAL_CONCURRENCY_LIMIT = 3;
const CALLER_CONCURRENCY_LIMIT = 1;
const MAX_CALLER_WINDOWS = 512;
const MAX_RESPONSE_CACHE = 256;
const MAX_IN_FLIGHT = 64;

const ModelWordingSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    summary: z.string().trim().min(1).max(600)
  })
  .strict();

type ModelWording = z.infer<typeof ModelWordingSchema>;

export type AIOutboundPayload = {
  activity: {
    id: string;
    title: string;
    teaser: string;
    selectedPlan: string[];
    canonicalWording: {
      title: string;
      summary: string;
    };
  };
  context: {
    ageBand: AIAdaptationRequest["ageBand"];
    availableMinutes: AIAdaptationRequest["availableMinutes"];
    childEnergy: AIAdaptationRequest["childEnergy"];
    caregiverEnergy: AIAdaptationRequest["caregiverEnergy"];
    setting: AIAdaptationRequest["setting"];
    requestedVariant?: AIAdaptationRequest["requestedVariant"];
  };
};

export type AdaptationModelCall = (args: {
  model: string;
  payload: AIOutboundPayload;
  timeoutMs: number;
}) => Promise<ModelWording>;

export type AdaptationResult =
  | { status: "disabled"; plan: AdaptedPlan }
  | { status: "adapted"; plan: AdaptedPlan }
  | { status: "curated_fallback"; plan: AdaptedPlan; reason: string }
  | { status: "rate_limited"; plan: AdaptedPlan };

type RuntimeConfig = {
  enabled: boolean;
  apiKey?: string;
  model: string;
  timeoutMs: number;
};

type InFlightEntry = {
  expiresAt: number;
  promise: Promise<AdaptationResult>;
};

const responseCache = new Map<
  string,
  { expiresAt: number; result: AdaptationResult }
>();
const inFlight = new Map<string, InFlightEntry>();
let globalRateWindow: number[] = [];
const callerRateWindows = new Map<string, number[]>();
let globalConcurrency = 0;
const callerConcurrency = new Map<string, number>();

function selectedPlan(activity: Activity, request: AIAdaptationRequest): string[] {
  if (!request.requestedVariant) {
    return activity.steps.map((step) => step.text);
  }
  return activity.variants[request.requestedVariant].steps;
}

function planSteps(activity: Activity, request: AIAdaptationRequest) {
  const texts = selectedPlan(activity, request);
  return texts.map((text, index) => ({
    id: request.requestedVariant
      ? `${request.requestedVariant}-${index + 1}`
      : activity.steps[index]?.id ?? `step-${index + 1}`,
    text
  }));
}

export function buildCuratedPlan(
  activity: Activity,
  request: AIAdaptationRequest
): AdaptedPlan {
  const variant = request.requestedVariant
    ? activity.variants[request.requestedVariant]
    : undefined;

  return AdaptedPlanSchema.parse({
    schemaVersion: SCHEMA_VERSION,
    activityId: activity.id,
    title: variant?.title ?? activity.title,
    summary: variant?.summary ?? activity.teaser,
    steps: planSteps(activity, request),
    parentPrompts: activity.parentPrompts,
    variants: activity.variants,
    safety: activity.safety,
    generatedBy: "curated"
  });
}

export function buildAIOutboundPayload(
  activity: Activity,
  request: AIAdaptationRequest
): AIOutboundPayload {
  const parsed = AIAdaptationRequestSchema.parse(request);
  const curatedPlan = buildCuratedPlan(activity, parsed);
  return {
    activity: {
      id: activity.id,
      title: activity.title,
      teaser: activity.teaser,
      selectedPlan: selectedPlan(activity, parsed),
      canonicalWording: {
        title: curatedPlan.title,
        summary: curatedPlan.summary
      }
    },
    context: {
      ageBand: parsed.ageBand,
      availableMinutes: parsed.availableMinutes,
      childEnergy: parsed.childEnergy,
      caregiverEnergy: parsed.caregiverEnergy,
      setting: parsed.setting,
      ...(parsed.requestedVariant
        ? { requestedVariant: parsed.requestedVariant }
        : {})
    }
  };
}

export function buildAdaptationRecommendationContext(
  request: AIAdaptationRequest
): RecommendationContext {
  const parsed = AIAdaptationRequestSchema.parse(request);
  return RecommendationContextSchema.parse({
    schemaVersion: SCHEMA_VERSION,
    ageBand: parsed.ageBand,
    availableMinutes: parsed.availableMinutes,
    childEnergy: parsed.childEnergy,
    caregiverEnergy: parsed.caregiverEnergy,
    setting: parsed.setting,
    constraints: parsed.constraints,
    ...(parsed.availableMaterials === null
      ? {}
      : { availableMaterials: parsed.availableMaterials }),
    excludedMaterials: parsed.excludedMaterials,
    excludedHazards: parsed.excludedHazards,
    ...(parsed.maxBudgetEur === null
      ? {}
      : { maxBudgetEur: parsed.maxBudgetEur }),
    seed: `ai-adaptation:${parsed.activityId}`
  });
}

export function adaptationFingerprint(
  activity: Activity,
  request: AIAdaptationRequest,
  model = DEFAULT_MODEL
): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        model,
        payload: buildAIOutboundPayload(activity, request),
        curatedPlan: buildCuratedPlan(activity, request)
      })
    )
    .digest("hex");
}

export function resolveAIConfig(
  env: NodeJS.ProcessEnv = process.env
): RuntimeConfig {
  const parsedTimeout = Number(env.OPENAI_REQUEST_TIMEOUT_MS);
  const isLocalPreview =
    env.NODE_ENV === "development" || env.NODE_ENV === "test";
  return {
    enabled:
      isLocalPreview &&
      env.ENABLE_AI_ADAPTATION === "true" &&
      Boolean(env.OPENAI_API_KEY),
    apiKey: env.OPENAI_API_KEY,
    model: env.OPENAI_MODEL_ACTIVITY?.trim() || DEFAULT_MODEL,
    timeoutMs:
      Number.isFinite(parsedTimeout) && parsedTimeout >= 1_000
        ? Math.min(parsedTimeout, 30_000)
        : DEFAULT_TIMEOUT_MS
  };
}

function boundedCallerKey(value: string | undefined): string {
  return createHash("sha256")
    .update(value?.slice(0, 512) || "anonymous")
    .digest("hex")
    .slice(0, 32);
}

/**
 * Best-effort local protection only: state is process-local, non-distributed
 * and resets on cold start. Every map and counter is bounded; capacity fails
 * closed instead of allocating without limit.
 */
function consumeRateLimits(caller: string, now: number): boolean {
  globalRateWindow = globalRateWindow.filter(
    (timestamp) => now - timestamp < RATE_WINDOW_MS
  );
  if (globalRateWindow.length >= GLOBAL_RATE_LIMIT) return false;

  for (const [key, timestamps] of callerRateWindows) {
    const recent = timestamps.filter(
      (timestamp) => now - timestamp < RATE_WINDOW_MS
    );
    if (recent.length === 0) callerRateWindows.delete(key);
    else if (recent.length !== timestamps.length) callerRateWindows.set(key, recent);
  }

  const callerWindow = callerRateWindows.get(caller) ?? [];
  if (callerWindow.length >= CALLER_RATE_LIMIT) return false;
  if (!callerRateWindows.has(caller) && callerRateWindows.size >= MAX_CALLER_WINDOWS) {
    return false;
  }

  globalRateWindow.push(now);
  callerWindow.push(now);
  callerRateWindows.set(caller, callerWindow);
  return true;
}

function acquireConcurrency(caller: string): boolean {
  if (globalConcurrency >= GLOBAL_CONCURRENCY_LIMIT) return false;
  const callerActive = callerConcurrency.get(caller) ?? 0;
  if (callerActive >= CALLER_CONCURRENCY_LIMIT) return false;
  globalConcurrency += 1;
  callerConcurrency.set(caller, callerActive + 1);
  return true;
}

function releaseConcurrency(caller: string): void {
  globalConcurrency = Math.max(0, globalConcurrency - 1);
  const remaining = Math.max(0, (callerConcurrency.get(caller) ?? 1) - 1);
  if (remaining === 0) callerConcurrency.delete(caller);
  else callerConcurrency.set(caller, remaining);
}

function cachedResult(fingerprint: string, now: number): AdaptationResult | undefined {
  for (const [key, cached] of responseCache) {
    if (cached.expiresAt <= now) responseCache.delete(key);
  }
  return responseCache.get(fingerprint)?.result;
}

function cacheResult(
  fingerprint: string,
  result: AdaptationResult,
  now: number
): void {
  if (result.status !== "adapted") return;
  if (responseCache.size >= MAX_RESPONSE_CACHE) {
    const oldest = responseCache.keys().next().value as string | undefined;
    if (oldest) responseCache.delete(oldest);
  }
  responseCache.set(fingerprint, { expiresAt: now + CACHE_TTL_MS, result });
}

export async function defaultAdaptationModelCall(args: {
  apiKey: string;
  model: string;
  payload: AIOutboundPayload;
  timeoutMs: number;
}): Promise<ModelWording> {
  const client = new OpenAI({ apiKey: args.apiKey });
  const response = await client.responses.parse(
    {
      model: args.model,
      store: false,
      reasoning: { effort: "none" },
      instructions:
        "Gib ausschließlich den mit canonicalWording gelieferten deutschen Titel und die Zusammenfassung exakt unverändert zurück. " +
        "Wähle keine anderen Wörter, erwähne keine Altersgrenze, Aufsicht, Gefahr, Materialien, Orte oder personenbezogene Angaben. " +
        "Die gelieferten Schritte sind nur Kontext und dürfen nicht verändert werden.",
      input: JSON.stringify(args.payload),
      text: { format: zodTextFormat(ModelWordingSchema, "activity_wording") }
    },
    { signal: AbortSignal.timeout(args.timeoutMs) }
  );

  return ModelWordingSchema.parse(response.output_parsed);
}

async function executeAdaptation(args: {
  activity: Activity;
  request: AIAdaptationRequest;
  payload: AIOutboundPayload;
  curatedPlan: AdaptedPlan;
  config: RuntimeConfig & { apiKey: string };
  modelCall?: AdaptationModelCall;
  moderationCheck?: ModerationCheck;
}): Promise<AdaptationResult> {
  const moderationCheck: ModerationCheck =
    args.moderationCheck ??
    ((input) =>
      defaultModerationCheck({
        apiKey: args.config.apiKey,
        input: input.input,
        timeoutMs: args.config.timeoutMs
      }));

  const inputTexts = [
    args.payload.activity.title,
    args.payload.activity.teaser,
    ...args.payload.activity.selectedPlan
  ];
  try {
    const decision = await moderationCheck({ input: inputTexts, stage: "input" });
    if (decision.flagged) {
      return {
        status: "curated_fallback",
        plan: args.curatedPlan,
        reason: "input_moderation_flagged"
      };
    }
  } catch {
    return {
      status: "curated_fallback",
      plan: args.curatedPlan,
      reason: "moderation_unavailable"
    };
  }

  let wording: ModelWording;
  try {
    wording = await (args.modelCall
      ? args.modelCall({
          model: args.config.model,
          payload: args.payload,
          timeoutMs: args.config.timeoutMs
        })
      : defaultAdaptationModelCall({
          apiKey: args.config.apiKey,
          model: args.config.model,
          payload: args.payload,
          timeoutMs: args.config.timeoutMs
        }));
  } catch {
    return {
      status: "curated_fallback",
      plan: args.curatedPlan,
      reason: "model_unavailable"
    };
  }

  try {
    const decision = await moderationCheck({
      input: [wording.title, wording.summary],
      stage: "output"
    });
    if (decision.flagged) {
      return {
        status: "curated_fallback",
        plan: args.curatedPlan,
        reason: "output_moderation_flagged"
      };
    }
  } catch {
    return {
      status: "curated_fallback",
      plan: args.curatedPlan,
      reason: "moderation_unavailable"
    };
  }

  const domainValidation = validateModelWording({
    activity: args.activity,
    wording,
    selectedPlan: args.payload.activity.selectedPlan,
    canonicalWording: {
      title: args.curatedPlan.title,
      summary: args.curatedPlan.summary
    }
  });
  if (!domainValidation.safe) {
    return {
      status: "curated_fallback",
      plan: args.curatedPlan,
      reason: domainValidation.reason
    };
  }

  const plan = AdaptedPlanSchema.parse({
    ...args.curatedPlan,
    title: args.curatedPlan.title,
    summary: args.curatedPlan.summary,
    generatedBy: "ai_adapted",
    model: args.config.model
  });
  return { status: "adapted", plan };
}

export async function adaptActivity(args: {
  activity: Activity;
  request: AIAdaptationRequest;
  callerKey?: string;
  env?: NodeJS.ProcessEnv;
  modelCall?: AdaptationModelCall;
  moderationCheck?: ModerationCheck;
  now?: number;
}): Promise<AdaptationResult> {
  const request = AIAdaptationRequestSchema.parse(args.request);
  const curatedPlan = buildCuratedPlan(args.activity, request);
  const config = resolveAIConfig(args.env);

  if (
    args.activity.id !== request.activityId ||
    evaluateHardGates(
      args.activity,
      buildAdaptationRecommendationContext(request)
    ).length > 0
  ) {
    return {
      status: "curated_fallback",
      plan: curatedPlan,
      reason: "activity_context_mismatch"
    };
  }

  if (!config.enabled || !config.apiKey) {
    return { status: "disabled", plan: curatedPlan };
  }
  if (!isFiniteAdaptationRequest(request)) {
    return {
      status: "curated_fallback",
      plan: curatedPlan,
      reason: "invalid_request_boundary"
    };
  }

  const payload = buildAIOutboundPayload(args.activity, request);
  if (containsValueLevelPII(payload)) {
    return {
      status: "curated_fallback",
      plan: curatedPlan,
      reason: "pii_guard_rejected"
    };
  }

  const now = args.now ?? Date.now();
  const caller = boundedCallerKey(args.callerKey);
  const fingerprint = adaptationFingerprint(args.activity, request, config.model);
  if (!consumeRateLimits(caller, now)) {
    return { status: "rate_limited", plan: curatedPlan };
  }

  const cached = cachedResult(fingerprint, now);
  if (cached) return cached;

  const existing = inFlight.get(fingerprint);
  if (existing && existing.expiresAt > now) return existing.promise;
  if (existing) inFlight.delete(fingerprint);
  if (inFlight.size >= MAX_IN_FLIGHT || !acquireConcurrency(caller)) {
    return { status: "rate_limited", plan: curatedPlan };
  }

  const promise = executeAdaptation({
    activity: args.activity,
    request,
    payload,
    curatedPlan,
    config: { ...config, apiKey: config.apiKey },
    modelCall: args.modelCall,
    moderationCheck: args.moderationCheck
  });
  inFlight.set(fingerprint, {
    // Input moderation, model generation and output moderation each have a timeout.
    expiresAt: now + config.timeoutMs * 3 + 1_000,
    promise
  });

  try {
    const result = await promise;
    cacheResult(fingerprint, result, now);
    return result;
  } finally {
    if (inFlight.get(fingerprint)?.promise === promise) inFlight.delete(fingerprint);
    releaseConcurrency(caller);
  }
}

export function resetAIAdaptationStateForTests(): void {
  responseCache.clear();
  inFlight.clear();
  globalRateWindow = [];
  callerRateWindows.clear();
  globalConcurrency = 0;
  callerConcurrency.clear();
}
