import { DEFAULT_TIME_ZONE, SCHEMA_VERSION } from "./constants";
import {
  AgeBandSchema,
  AvailableMinutesSchema,
  BudgetLimitSchema,
  ConstraintIdSchema,
  EnergyLevelSchema,
  RecommendationContextSchema,
  SettingSchema,
  ThemeIdSchema,
  type RecommendationContext
} from "./schemas";

type SearchParamsLike = Pick<URLSearchParams, "get" | "getAll">;

export type RecommendationQueryRecord = Record<
  string,
  string | string[] | undefined
>;

const DATE_SEED = /^\d{4}-\d{2}-\d{2}$/u;

function appendIfValid<T>(
  target: URLSearchParams,
  key: string,
  value: string | null,
  schema: { safeParse: (input: unknown) => { success: boolean; data?: T } }
): void {
  if (value === null) return;
  const parsed = schema.safeParse(value);
  if (parsed.success) target.set(key, String(parsed.data));
}

function appendNumberIfValid<T>(
  target: URLSearchParams,
  key: string,
  value: string | null,
  schema: { safeParse: (input: unknown) => { success: boolean; data?: T } }
): void {
  if (value === null) return;
  const parsed = schema.safeParse(Number(value));
  if (parsed.success) target.set(key, String(parsed.data));
}

function appendManyIfValid<T>(
  target: URLSearchParams,
  key: string,
  values: readonly string[],
  schema: { safeParse: (input: unknown) => { success: boolean; data?: T } }
): void {
  const unique = new Set<string>();
  for (const value of values) {
    const parsed = schema.safeParse(value);
    if (!parsed.success) continue;
    const normalized = String(parsed.data);
    if (unique.has(normalized)) continue;
    unique.add(normalized);
    target.append(key, normalized);
  }
}

/** Returns only the documented, non-identifying finder fields. */
export function sanitizeRecommendationSearchParams(
  source: SearchParamsLike
): URLSearchParams {
  const target = new URLSearchParams();
  appendIfValid(target, "ageBand", source.get("ageBand"), AgeBandSchema);
  appendNumberIfValid(
    target,
    "availableMinutes",
    source.get("availableMinutes"),
    AvailableMinutesSchema
  );
  appendIfValid(target, "setting", source.get("setting"), SettingSchema);
  appendIfValid(
    target,
    "childEnergy",
    source.get("childEnergy"),
    EnergyLevelSchema
  );
  appendIfValid(
    target,
    "caregiverEnergy",
    source.get("caregiverEnergy"),
    EnergyLevelSchema
  );
  appendNumberIfValid(
    target,
    "maxBudgetEur",
    source.get("maxBudgetEur"),
    BudgetLimitSchema
  );
  appendManyIfValid(target, "themes", source.getAll("themes"), ThemeIdSchema);
  appendManyIfValid(
    target,
    "constraints",
    source.getAll("constraints"),
    ConstraintIdSchema
  );
  const seed = source.get("seed");
  if (seed && DATE_SEED.test(seed)) target.set("seed", seed);
  return target;
}

export function sanitizeRecommendationQueryRecord(
  source: RecommendationQueryRecord
): URLSearchParams {
  const raw = new URLSearchParams();
  for (const [key, value] of Object.entries(source)) {
    if (Array.isArray(value)) {
      for (const entry of value) raw.append(key, entry);
    } else if (value !== undefined) {
      raw.set(key, value);
    }
  }
  return sanitizeRecommendationSearchParams(raw);
}

/** Uses one reviewed time zone for deterministic daily recommendation seeds. */
export function createRecommendationSeed(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: DEFAULT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now);
}

export function parseRecommendationContextFromSearchParams(
  source: SearchParamsLike,
  now = new Date()
) {
  const params = sanitizeRecommendationSearchParams(source);
  const budgetValue = params.get("maxBudgetEur");
  return RecommendationContextSchema.safeParse({
    schemaVersion: SCHEMA_VERSION,
    ageBand: params.get("ageBand"),
    availableMinutes: Number(params.get("availableMinutes")),
    setting: params.get("setting"),
    childEnergy: params.get("childEnergy"),
    caregiverEnergy: params.get("caregiverEnergy"),
    ...(budgetValue === null ? {} : { maxBudgetEur: Number(budgetValue) }),
    themes: params.getAll("themes"),
    constraints: params.getAll("constraints"),
    seed: params.get("seed") ?? createRecommendationSeed(now)
  });
}

/** Adds sanitized device-local recency only after URL parsing. */
export function withRecentActivityIds(
  context: RecommendationContext,
  recentActivityIds: readonly string[],
): RecommendationContext {
  return RecommendationContextSchema.parse({
    ...context,
    recentActivityIds: recentActivityIds.slice(0, 20),
  });
}

/** Serializes a validated context without device-local or unknown fields. */
export function serializeRecommendationContext(
  context: RecommendationContext
): string {
  const parsed = RecommendationContextSchema.parse(context);
  const params = new URLSearchParams({
    ageBand: parsed.ageBand,
    availableMinutes: String(parsed.availableMinutes),
    setting: parsed.setting,
    childEnergy: parsed.childEnergy,
    caregiverEnergy: parsed.caregiverEnergy,
    seed: parsed.seed
  });
  if (parsed.maxBudgetEur !== undefined) {
    params.set("maxBudgetEur", String(parsed.maxBudgetEur));
  }
  for (const theme of parsed.themes ?? []) params.append("themes", theme);
  for (const constraint of parsed.constraints ?? []) {
    params.append("constraints", constraint);
  }
  return params.toString();
}
