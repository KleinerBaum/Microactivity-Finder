import { createHash } from "node:crypto";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import {
  AGE_BAND_LABELS,
  AVAILABLE_MINUTE_LABELS,
  BUDGET_LIMIT_LABELS,
  INSPIRATION_BLUEPRINTS,
  SCHEMA_VERSION,
  SETTING_LABELS,
  THEME_LABELS,
  WebInspirationItemSchema,
  WebInspirationModelOutputSchema,
  WebInspirationRequestSchema,
  WebInspirationResultSchema,
  evaluateHardGates,
  type InspirationBlueprint,
  type RecommendationContext,
  type WebInspirationModelOutput,
  type WebInspirationRequest,
  type WebInspirationItem,
  type WebInspirationResult
} from "@/src/domain";
import {
  containsValueLevelPII,
  defaultModerationCheck,
  validateModelWording,
  type ModerationCheck
} from "./moderation";

const DEFAULT_MODEL = "gpt-5.6-terra";
const DEFAULT_TIMEOUT_MS = 30_000;
const CACHE_TTL_MS = 10 * 60_000;
const RATE_WINDOW_MS = 10 * 60_000;
const GLOBAL_RATE_LIMIT = 40;
const CALLER_RATE_LIMIT = 5;
const GLOBAL_CONCURRENCY_LIMIT = 2;
const CALLER_CONCURRENCY_LIMIT = 1;
const MAX_CALLER_WINDOWS = 512;
const MAX_RESPONSE_CACHE = 128;
const MAX_IN_FLIGHT = 32;

const TRUSTED_SOURCE_DOMAINS = [
  "kindergesundheit-info.de",
  "familienportal.de",
  "nabu.de",
  "naturdetektive.bfn.de",
  "umweltbundesamt.de",
  "stiftunglesen.de",
  "bildungsserver.de",
  "dkhw.de"
] as const;

type RuntimeConfig = {
  enabled: boolean;
  apiKey?: string;
  model: string;
  timeoutMs: number;
};

type WebModelResult = {
  output: WebInspirationModelOutput;
  sources: string[];
};

export type WebInspirationModelCall = (args: {
  apiKey: string;
  model: string;
  request: WebInspirationRequest;
  candidates: readonly InspirationBlueprint[];
  timeoutMs: number;
}) => Promise<WebModelResult>;

type InFlightEntry = {
  expiresAt: number;
  promise: Promise<WebInspirationResult>;
};

const responseCache = new Map<
  string,
  { expiresAt: number; result: WebInspirationResult }
>();
const inFlight = new Map<string, InFlightEntry>();
let globalRateWindow: number[] = [];
const callerRateWindows = new Map<string, number[]>();
let globalConcurrency = 0;
const callerConcurrency = new Map<string, number>();

export function buildWebInspirationContext(
  request: WebInspirationRequest
): RecommendationContext {
  const parsed = WebInspirationRequestSchema.parse(request);
  return {
    schemaVersion: SCHEMA_VERSION,
    ageBand: parsed.ageBand,
    availableMinutes: parsed.availableMinutes,
    setting: parsed.setting,
    childEnergy: parsed.childEnergy,
    caregiverEnergy: parsed.caregiverEnergy,
    maxBudgetEur: parsed.maxBudgetEur,
    themes: parsed.themes,
    constraints: parsed.constraints,
    seed: `web-inspiration:${parsed.ageBand}:${parsed.availableMinutes}:${parsed.setting}`
  };
}

export function getEligibleInspirationBlueprints(
  request: WebInspirationRequest
): readonly InspirationBlueprint[] {
  const context = buildWebInspirationContext(request);
  return INSPIRATION_BLUEPRINTS.filter(
    (blueprint) => evaluateHardGates(blueprint, context).length === 0
  );
}

export function resolveWebInspirationConfig(
  env: NodeJS.ProcessEnv = process.env
): RuntimeConfig {
  const parsedTimeout = Number(env.OPENAI_WEB_SEARCH_TIMEOUT_MS);
  return {
    enabled:
      env.ENABLE_WEB_INSPIRATION === "true" && Boolean(env.OPENAI_API_KEY),
    apiKey: env.OPENAI_API_KEY,
    model: env.OPENAI_MODEL_INSPIRATION?.trim() || DEFAULT_MODEL,
    timeoutMs:
      Number.isFinite(parsedTimeout) && parsedTimeout >= 5_000
        ? Math.min(parsedTimeout, 45_000)
        : DEFAULT_TIMEOUT_MS
  };
}

function outboundPayload(
  request: WebInspirationRequest,
  candidates: readonly InspirationBlueprint[]
) {
  return {
    context: {
      ageBand: request.ageBand,
      availableMinutes: request.availableMinutes,
      setting: request.setting,
      childEnergy: request.childEnergy,
      caregiverEnergy: request.caregiverEnergy,
      maxBudgetEur: request.maxBudgetEur,
      themes: request.themes,
      constraints: request.constraints
    },
    candidates: candidates.map((candidate) => ({
      id: candidate.id,
      title: candidate.title,
      teaser: candidate.teaser,
      themes: candidate.themes,
      steps: candidate.steps.map((step) => step.text)
    }))
  };
}

export async function defaultWebInspirationModelCall(args: {
  apiKey: string;
  model: string;
  request: WebInspirationRequest;
  candidates: readonly InspirationBlueprint[];
  timeoutMs: number;
}): Promise<WebModelResult> {
  const client = new OpenAI({ apiKey: args.apiKey });
  const response = await client.responses.parse(
    {
      model: args.model,
      store: false,
      reasoning: { effort: "low" },
      tools: [
        {
          type: "web_search",
          search_context_size: "low",
          filters: { allowed_domains: [...TRUSTED_SOURCE_DOMAINS] }
        }
      ],
      tool_choice: "required",
      max_tool_calls: 3,
      include: ["web_search_call.action.sources"],
      instructions:
        "Du recherchierst für erwachsene Bezugspersonen nach einem frischen, alltagstauglichen Blick auf gemeinsames Spiel mit Kindern. " +
        "Nutze die Websuche und ausschließlich seriöse deutschsprachige Bildungs-, Familien-, Natur- oder Gesundheitsquellen. " +
        "Wähle exakt drei verschiedene IDs aus den gelieferten Kandidaten. Erfinde keine neue Aktivität und ändere keine Schritte. " +
        "Kopiere für jeden Eintrag ausschließlich den mitgelieferten Titel und Teaser des gewählten Kandidaten exakt. " +
        "Nenne keine Alterszahlen, Aufsicht, Gefahren, Materialien, konkrete Orte, Wetter, Veranstaltungen oder personenbezogene Angaben. " +
        "Jeder Eintrag muss ein bis zwei tatsächlich verwendete Quellen-URLs enthalten.",
      input: JSON.stringify(outboundPayload(args.request, args.candidates)),
      text: {
        format: zodTextFormat(
          WebInspirationModelOutputSchema,
          "web_inspiration_selection"
        )
      }
    },
    { signal: AbortSignal.timeout(args.timeoutMs) }
  );

  const sources = response.output
    .filter(
      (
        item
      ): item is Extract<
        (typeof response.output)[number],
        { type: "web_search_call" }
      > => item.type === "web_search_call"
    )
    .flatMap((item) =>
      item.action.type === "search"
        ? (item.action.sources ?? []).map((source) => source.url)
        : []
    );

  return {
    output: WebInspirationModelOutputSchema.parse(response.output_parsed),
    sources: uniqueTrustedUrls(sources)
  };
}

function isFiniteRequest(request: WebInspirationRequest): boolean {
  return Object.values(request).every((value) => {
    if (typeof value === "string") return true;
    if (typeof value === "number") return Number.isFinite(value);
    return Array.isArray(value) && value.every((item) => typeof item === "string");
  });
}

function uniqueTrustedUrls(urls: readonly string[]): string[] {
  const unique = new Set<string>();
  for (const rawUrl of urls) {
    try {
      const url = new URL(rawUrl);
      if (url.protocol !== "https:") continue;
      const hostname = url.hostname.toLocaleLowerCase("en-US");
      if (
        !TRUSTED_SOURCE_DOMAINS.some(
          (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
        )
      ) {
        continue;
      }
      unique.add(url.toString());
    } catch {
      continue;
    }
  }
  return [...unique];
}

function sourceLabel(url: string): string {
  return new URL(url).hostname.replace(/^www\./u, "");
}

function deterministicFitReasons(
  blueprint: InspirationBlueprint,
  request: WebInspirationRequest
): string[] {
  const reasons = [
    `Für ${AGE_BAND_LABELS[request.ageBand]} redaktionell geprüft`,
    `Passt in ${AVAILABLE_MINUTE_LABELS[request.availableMinutes]}`,
    `${SETTING_LABELS[blueprint.setting]} und ${BUDGET_LIMIT_LABELS[request.maxBudgetEur].toLocaleLowerCase("de-DE")}`
  ];
  const matchingTheme = request.themes.find((theme) =>
    blueprint.themes.includes(theme)
  );
  if (matchingTheme) reasons.push(`Greift euren Wunsch „${THEME_LABELS[matchingTheme]}“ auf`);
  if (blueprint.prepMinutes <= 2) reasons.push("In höchstens 2 Minuten vorbereitet");
  return reasons.slice(0, 4);
}

function boundedCallerKey(value: string | undefined): string {
  return createHash("sha256")
    .update(value?.slice(0, 512) || "anonymous")
    .digest("hex")
    .slice(0, 32);
}

function fingerprint(
  request: WebInspirationRequest,
  model: string
): string {
  return createHash("sha256")
    .update(JSON.stringify({ model, request }))
    .digest("hex");
}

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

function cachedResult(
  key: string,
  now: number
): WebInspirationResult | undefined {
  for (const [cacheKey, cached] of responseCache) {
    if (cached.expiresAt <= now) responseCache.delete(cacheKey);
  }
  return responseCache.get(key)?.result;
}

function cacheResult(
  key: string,
  result: WebInspirationResult,
  now: number
): void {
  if (result.status !== "generated") return;
  if (responseCache.size >= MAX_RESPONSE_CACHE) {
    const oldest = responseCache.keys().next().value as string | undefined;
    if (oldest) responseCache.delete(oldest);
  }
  responseCache.set(key, { expiresAt: now + CACHE_TTL_MS, result });
}

async function executeGeneration(args: {
  request: WebInspirationRequest;
  candidates: readonly InspirationBlueprint[];
  config: RuntimeConfig & { apiKey: string };
  modelCall?: WebInspirationModelCall;
  moderationCheck?: ModerationCheck;
}): Promise<WebInspirationResult> {
  let modelResult: WebModelResult;
  try {
    modelResult = await (args.modelCall ?? defaultWebInspirationModelCall)({
      apiKey: args.config.apiKey,
      model: args.config.model,
      request: args.request,
      candidates: args.candidates,
      timeoutMs: args.config.timeoutMs
    });
  } catch {
    return { status: "unavailable" };
  }

  const sources = uniqueTrustedUrls(modelResult.sources);
  if (sources.length === 0) return { status: "unavailable" };

  const candidateById = new Map(
    args.candidates.map((candidate) => [candidate.id, candidate])
  );
  const selected = modelResult.output.inspirations.map((inspiration) => ({
    inspiration,
    blueprint: candidateById.get(inspiration.blueprintId)
  }));
  if (selected.some((entry) => !entry.blueprint)) {
    return { status: "unavailable" };
  }

  const moderationCheck: ModerationCheck =
    args.moderationCheck ??
    ((input) =>
      defaultModerationCheck({
        apiKey: args.config.apiKey,
        input: input.input,
        timeoutMs: args.config.timeoutMs
      }));
  try {
    const decision = await moderationCheck({
      input: modelResult.output.inspirations.flatMap((item) => [
        item.title,
        item.summary
      ]),
      stage: "output"
    });
    if (decision.flagged) return { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }

  const sourceSet = new Set(sources);
  const items: WebInspirationItem[] = [];
  for (const { inspiration, blueprint } of selected) {
    const safeBlueprint = blueprint!;
    const wording = validateModelWording({
      activity: safeBlueprint,
      wording: {
        title: inspiration.title,
        summary: inspiration.summary
      },
      selectedPlan: safeBlueprint.steps.map((step) => step.text),
      canonicalWording: {
        title: safeBlueprint.title,
        summary: safeBlueprint.teaser
      }
    });
    if (!wording.safe) return { status: "unavailable" };
    const itemSources = uniqueTrustedUrls(inspiration.sourceUrls).filter((url) =>
      sourceSet.has(url)
    );
    if (itemSources.length === 0) return { status: "unavailable" };
    const selectedSources = itemSources.slice(0, 2);
    items.push(WebInspirationItemSchema.parse({
      schemaVersion: SCHEMA_VERSION,
      blueprintId: safeBlueprint.id,
      title: safeBlueprint.title,
      teaser: safeBlueprint.teaser,
      ageMinMonths: safeBlueprint.ageMinMonths,
      ageMaxMonths: safeBlueprint.ageMaxMonths,
      durationMinutes: safeBlueprint.durationMinutes,
      prepMinutes: safeBlueprint.prepMinutes,
      setting: safeBlueprint.setting,
      estimatedCostEur: safeBlueprint.estimatedCostEur,
      materialsRequired: safeBlueprint.materialsRequired,
      steps: safeBlueprint.steps,
      parentPrompts: safeBlueprint.parentPrompts,
      safety: safeBlueprint.safety,
      fitReasons: deterministicFitReasons(safeBlueprint, args.request),
      sources: selectedSources.map((url) => ({
        url,
        label: sourceLabel(url)
      })),
      generatedBy: "ai_web_grounded",
      model: args.config.model
    }));
  }

  return WebInspirationResultSchema.parse({ status: "generated", items });
}

export async function generateWebInspiration(args: {
  request: WebInspirationRequest;
  callerKey?: string;
  env?: NodeJS.ProcessEnv;
  modelCall?: WebInspirationModelCall;
  moderationCheck?: ModerationCheck;
  now?: number;
}): Promise<WebInspirationResult> {
  const request = WebInspirationRequestSchema.parse(args.request);
  const candidates = getEligibleInspirationBlueprints(request);
  if (candidates.length < 3) return { status: "no_safe_match" };
  if (!isFiniteRequest(request) || containsValueLevelPII(request)) {
    return { status: "unavailable" };
  }

  const config = resolveWebInspirationConfig(args.env);
  if (!config.enabled || !config.apiKey) return { status: "disabled" };

  const now = args.now ?? Date.now();
  const caller = boundedCallerKey(args.callerKey);
  const key = fingerprint(request, config.model);
  // Every request consumes the local availability budget, including a cache
  // hit. These bounded in-memory limits are intentionally not cost controls
  // across worker instances or cold starts.
  if (!consumeRateLimits(caller, now)) return { status: "rate_limited" };
  const cached = cachedResult(key, now);
  if (cached) return cached;

  const existing = inFlight.get(key);
  if (existing && existing.expiresAt > now) return existing.promise;
  if (existing) inFlight.delete(key);
  if (inFlight.size >= MAX_IN_FLIGHT || !acquireConcurrency(caller)) {
    return { status: "rate_limited" };
  }

  const promise = executeGeneration({
    request,
    candidates,
    config: { ...config, apiKey: config.apiKey },
    modelCall: args.modelCall,
    moderationCheck: args.moderationCheck
  });
  inFlight.set(key, {
    expiresAt: now + config.timeoutMs * 2 + 1_000,
    promise
  });

  try {
    const result = await promise;
    cacheResult(key, result, now);
    return result;
  } finally {
    if (inFlight.get(key)?.promise === promise) inFlight.delete(key);
    releaseConcurrency(caller);
  }
}

export function resetWebInspirationStateForTests(): void {
  responseCache.clear();
  inFlight.clear();
  globalRateWindow = [];
  callerRateWindows.clear();
  globalConcurrency = 0;
  callerConcurrency.clear();
}
