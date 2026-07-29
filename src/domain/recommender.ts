import {
  AGE_BAND_MONTHS,
  AVAILABLE_MINUTES,
  LOW_BUDGET_MAX_EUR,
  SCHEMA_VERSION
} from "./constants";
import {
  RecommendationContextSchema,
  RecommendationOutcomeSchema,
  type Activity,
  type AvailableMinutes,
  type HardGateCode,
  type InspirationBlueprint,
  type RecommendationContext,
  type RecommendationMatch,
  type RecommendationOutcome,
  type ReasonCode,
  type SuggestedAdjustment
} from "./schemas";
import { ACTIVITIES } from "./catalog";

const ENERGY_ORDER = { low: 0, medium: 1, high: 2 } as const;

function stableHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function unique<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

function hasConstraint(
  context: RecommendationContext,
  constraint: NonNullable<RecommendationContext["constraints"]>[number]
): boolean {
  return context.constraints?.includes(constraint) ?? false;
}

/** Returns every non-relaxable reason an activity is ineligible. */
export function evaluateHardGates(
  activity: Activity | InspirationBlueprint,
  context: RecommendationContext
): HardGateCode[] {
  const rejected: HardGateCode[] = [];
  const band = AGE_BAND_MONTHS[context.ageBand];
  const totalMinutes = activity.prepMinutes + activity.durationMinutes;

  if (activity.provenance.editorialStatus !== "approved") {
    rejected.push("editorial_not_approved");
  }
  // A coarse band is safe only when the activity covers the complete band.
  if (activity.ageMinMonths > band.min || activity.ageMaxMonths < band.max) {
    rejected.push("age_mismatch");
  }
  if (totalMinutes > context.availableMinutes) {
    rejected.push("duration_exceeds_available");
  }
  if (
    context.setting !== "either" &&
    activity.setting !== "either" &&
    activity.setting !== context.setting
  ) {
    rejected.push("setting_mismatch");
  }

  const availableMaterials = context.availableMaterials;
  if (
    availableMaterials !== undefined &&
    activity.materialsRequired.some((material) => !availableMaterials.includes(material))
  ) {
    rejected.push("missing_available_material");
  }
  if (
    context.excludedMaterials?.some((material) =>
      activity.materialsRequired.includes(material)
    )
  ) {
    rejected.push("excluded_material");
  }
  if (
    context.excludedHazards?.some((hazard) => activity.safety.hazards.includes(hazard))
  ) {
    rejected.push("excluded_hazard");
  }

  if (hasConstraint(context, "stroller") && !activity.accessibility.strollerSuitable) {
    rejected.push("accessibility_stroller");
  }
  if (hasConstraint(context, "low_sensory") && !activity.accessibility.lowSensory) {
    rejected.push("accessibility_low_sensory");
  }
  if (hasConstraint(context, "step_free") && !activity.accessibility.stepFree) {
    rejected.push("accessibility_step_free");
  }
  if (hasConstraint(context, "no_car") && activity.requiresCar) {
    rejected.push("requires_car");
  }
  if (hasConstraint(context, "no_materials") && activity.materialsRequired.length > 0) {
    rejected.push("materials_required");
  }
  if (
    hasConstraint(context, "low_budget") &&
    activity.estimatedCostEur > LOW_BUDGET_MAX_EUR
  ) {
    rejected.push("budget_exceeds_low_budget");
  }
  if (
    context.maxBudgetEur !== undefined &&
    activity.estimatedCostEur > context.maxBudgetEur
  ) {
    rejected.push("budget_exceeds_max");
  }

  return unique(rejected);
}

function energyScore(actual: Activity["childEnergy"], requested: Activity["childEnergy"]): number {
  const distance = Math.abs(ENERGY_ORDER[actual] - ENERGY_ORDER[requested]);
  return distance === 0 ? 30 : distance === 1 ? 12 : 0;
}

function scoreActivity(
  activity: Activity,
  context: RecommendationContext
): RecommendationMatch & { tieBreaker: number } {
  let score = 0;
  const reasonCodes: ReasonCode[] = ["fits_age", "fits_time", "fits_setting"];

  const childScore = energyScore(activity.childEnergy, context.childEnergy);
  score += childScore;
  if (childScore === 30) reasonCodes.push("matches_child_energy");

  const caregiverScore = energyScore(activity.caregiverEffort, context.caregiverEnergy);
  score += caregiverScore;
  if (caregiverScore === 30) reasonCodes.push("matches_caregiver_energy");

  const themeMatches = context.themes?.filter((theme) => activity.themes.includes(theme));
  if (themeMatches?.length) {
    score += themeMatches.length * 8;
    reasonCodes.push("supports_theme");
  }

  const goalMatches = context.developmentGoals?.filter((goal) =>
    activity.developmentGoals.includes(goal)
  );
  if (goalMatches?.length) {
    score += goalMatches.length * 8;
    reasonCodes.push("supports_development_goal");
  }

  const weatherMatches = context.weather?.fits.filter((fit) =>
    activity.weatherFit.includes(fit)
  );
  if (weatherMatches?.length) {
    score += weatherMatches.length * 6;
    reasonCodes.push("weather_fit");
  }

  if (
    context.maxBudgetEur === undefined ||
    activity.estimatedCostEur <= context.maxBudgetEur
  ) {
    score += 5;
    reasonCodes.push("within_budget");
  }
  if (activity.prepMinutes <= 5) {
    score += 4;
    reasonCodes.push("low_prep");
  }
  if (activity.safety.level === "low") {
    score += 3;
    reasonCodes.push("low_risk");
  }

  if (hasConstraint(context, "stroller")) reasonCodes.push("stroller_friendly");
  if (hasConstraint(context, "low_sensory")) reasonCodes.push("low_sensory");
  if (hasConstraint(context, "step_free")) reasonCodes.push("step_free");
  if (hasConstraint(context, "no_car")) reasonCodes.push("car_free");
  if (hasConstraint(context, "no_materials")) reasonCodes.push("no_materials");

  if (context.recentActivityIds?.includes(activity.id)) {
    score -= 20;
  } else {
    score += 3;
    reasonCodes.push("not_recent");
  }

  return {
    activityId: activity.id,
    score,
    reasonCodes: unique(reasonCodes),
    tieBreaker: stableHash(`${context.seed}|${activity.id}`)
  };
}

function nextAvailableMinutes(
  current: RecommendationContext["availableMinutes"]
): AvailableMinutes[] {
  return AVAILABLE_MINUTES.filter((minutes) => minutes > current);
}

function findSuggestedAdjustment(
  context: RecommendationContext,
  catalogue: readonly Activity[]
): SuggestedAdjustment | undefined {
  for (const minutes of nextAvailableMinutes(context.availableMinutes)) {
    const adjusted = { ...context, availableMinutes: minutes };
    if (catalogue.some((activity) => evaluateHardGates(activity, adjusted).length === 0)) {
      return {
        field: "availableMinutes",
        value: minutes,
        reasonCode: "increase_available_time"
      };
    }
  }

  if (context.setting !== "either") {
    const adjusted = { ...context, setting: "either" as const };
    if (catalogue.some((activity) => evaluateHardGates(activity, adjusted).length === 0)) {
      return {
        field: "setting",
        value: "either",
        reasonCode: "allow_either_setting"
      };
    }
  }
  return undefined;
}

/**
 * Pure, deterministic and offline recommendation. Hard gates are never
 * relaxed; a no-match result is explicit and may only suggest one opt-in,
 * non-safety preference change.
 */
export function recommendActivities(
  input: RecommendationContext,
  catalogue: readonly Activity[] = ACTIVITIES
): RecommendationOutcome {
  const context = RecommendationContextSchema.parse(input);
  const rejectedByHardGate: Record<string, HardGateCode[]> = {};
  const eligible: Activity[] = [];

  for (const activity of catalogue) {
    const rejected = evaluateHardGates(activity, context);
    if (rejected.length > 0) rejectedByHardGate[activity.id] = rejected;
    else eligible.push(activity);
  }

  if (eligible.length === 0) {
    return RecommendationOutcomeSchema.parse({
      schemaVersion: SCHEMA_VERSION,
      status: "NO_SAFE_MATCH",
      seed: context.seed,
      rejectedByHardGate,
      suggestedAdjustment: findSuggestedAdjustment(context, catalogue)
    });
  }

  const ranked = eligible
    .map((activity) => scoreActivity(activity, context))
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.tieBreaker - right.tieBreaker ||
        left.activityId.localeCompare(right.activityId)
    )
    .slice(0, 3)
    .map((match) => ({
      activityId: match.activityId,
      score: match.score,
      reasonCodes: match.reasonCodes
    }));

  const [primary, ...alternatives] = ranked;
  return RecommendationOutcomeSchema.parse({
    schemaVersion: SCHEMA_VERSION,
    status: "matches",
    seed: context.seed,
    primary,
    alternatives,
    rejectedByHardGate
  });
}
