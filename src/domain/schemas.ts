import { z } from "zod";

import {
  AGE_BANDS,
  AVAILABLE_MINUTES,
  BUDGET_LIMITS_EUR,
  CONSTRAINT_IDS,
  DEVELOPMENT_GOALS,
  EDITORIAL_STATUSES,
  ENERGY_LEVELS,
  HARD_GATE_CODES,
  HAZARD_FLAGS,
  MATERIAL_IDS,
  REASON_CODES,
  SAFETY_LEVELS,
  SCHEMA_VERSION,
  SETTINGS,
  SUPERVISION_LEVELS,
  THEME_IDS,
  VARIANT_IDS,
  WEATHER_FITS
} from "./constants";

const nonEmptyText = (max: number) => z.string().trim().min(1).max(max);
const uniqueArray = <T extends z.ZodTypeAny>(item: T, max: number) =>
  z
    .array(item)
    .max(max)
    .refine((values) => new Set(values).size === values.length, {
      message: "Values must be unique"
    });

export const AgeBandSchema = z.enum(AGE_BANDS);
export const AvailableMinutesSchema = z.union(
  AVAILABLE_MINUTES.map((value) => z.literal(value)) as [
    z.ZodLiteral<10>,
    z.ZodLiteral<20>,
    z.ZodLiteral<30>,
    z.ZodLiteral<45>,
    z.ZodLiteral<60>,
    z.ZodLiteral<90>
  ]
);
export const BudgetLimitSchema = z.union(
  BUDGET_LIMITS_EUR.map((value) => z.literal(value)) as [
    z.ZodLiteral<0>,
    z.ZodLiteral<5>,
    z.ZodLiteral<15>,
    z.ZodLiteral<250>
  ]
);
export const SettingSchema = z.enum(SETTINGS);
export const EnergyLevelSchema = z.enum(ENERGY_LEVELS);
export const SafetyLevelSchema = z.enum(SAFETY_LEVELS);
export const SupervisionLevelSchema = z.enum(SUPERVISION_LEVELS);
export const DevelopmentGoalSchema = z.enum(DEVELOPMENT_GOALS);
export const ThemeIdSchema = z.enum(THEME_IDS);
export const MaterialIdSchema = z.enum(MATERIAL_IDS);
export const WeatherFitSchema = z.enum(WEATHER_FITS);
export const HazardFlagSchema = z.enum(HAZARD_FLAGS);
export const ConstraintIdSchema = z.enum(CONSTRAINT_IDS);
export const VariantIdSchema = z.enum(VARIANT_IDS);
export const EditorialStatusSchema = z.enum(EDITORIAL_STATUSES);
export const ReasonCodeSchema = z.enum(REASON_CODES);
export const HardGateCodeSchema = z.enum(HARD_GATE_CODES);

export const AccessibilityProfileSchema = z
  .object({
    strollerSuitable: z.boolean(),
    lowSensory: z.boolean(),
    stepFree: z.boolean()
  })
  .strict();

export const ActivityStepSchema = z
  .object({
    id: nonEmptyText(80),
    text: nonEmptyText(600)
  })
  .strict();

export const ParentPromptSchema = z
  .object({
    kind: z.enum(["say", "do"]),
    text: nonEmptyText(400)
  })
  .strict();

export const VariantConstraintSchema = z
  .discriminatedUnion("mode", [
    z.object({ mode: z.literal("safety_invariant") }).strict(),
    z
      .object({
        mode: z.literal("context_revalidation"),
        setting: SettingSchema.optional(),
        materialsRequired: uniqueArray(MaterialIdSchema, MATERIAL_IDS.length).optional()
      })
      .strict()
      .refine(
        (constraint) =>
          constraint.setting !== undefined || constraint.materialsRequired !== undefined,
        { message: "Context-revalidated variants require a constraint override" }
      )
  ]);

export const ActivityVariantSchema = z
  .object({
    title: nonEmptyText(120),
    summary: nonEmptyText(400),
    steps: z.array(nonEmptyText(400)).min(1).max(8),
    contract: VariantConstraintSchema.optional()
  })
  .strict();

export const ActivityVariantsSchema = z
  .object({
    quieter: ActivityVariantSchema,
    moreActive: ActivityVariantSchema,
    indoor: ActivityVariantSchema,
    noMaterials: ActivityVariantSchema
  })
  .strict()
  .transform((variants) => ({
    quieter: {
      ...variants.quieter,
      contract: variants.quieter.contract ?? { mode: "safety_invariant" as const }
    },
    moreActive: {
      ...variants.moreActive,
      contract: variants.moreActive.contract ?? {
        mode: "safety_invariant" as const
      }
    },
    indoor: {
      ...variants.indoor,
      contract: variants.indoor.contract ?? {
        mode: "context_revalidation" as const,
        setting: "indoor" as const
      }
    },
    noMaterials: {
      ...variants.noMaterials,
      contract: variants.noMaterials.contract ?? {
        mode: "context_revalidation" as const,
        materialsRequired: [] as const
      }
    }
  }));

export const ActivitySafetySchema = z
  .object({
    level: SafetyLevelSchema,
    supervision: SupervisionLevelSchema,
    hazards: uniqueArray(HazardFlagSchema, HAZARD_FLAGS.length).min(1),
    mitigations: z.array(nonEmptyText(500)).min(1).max(12),
    stopConditions: z.array(nonEmptyText(500)).min(1).max(12)
  })
  .strict();

export const ProvenanceSchema = z
  .object({
    kind: z.literal("curated"),
    sourceRepo: z.literal("KleinerBaum/Miris-Mikroabenteuer-Guide-2026"),
    sourceCommit: z.literal("c56c8deb4ff152e606f62923403c6cd38082f6ab"),
    sourceId: nonEmptyText(120),
    editorialStatus: EditorialStatusSchema,
    reviewedAt: z.iso.datetime().optional()
  })
  .strict();

export const ActivitySchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    locale: z.literal("de-DE"),
    title: nonEmptyText(160),
    teaser: nonEmptyText(500),
    ageMinMonths: z.number().int().min(24).max(72),
    ageMaxMonths: z.number().int().min(24).max(72),
    durationMinutes: z.number().int().min(10).max(180),
    prepMinutes: z.number().int().min(0).max(120),
    setting: SettingSchema,
    childEnergy: EnergyLevelSchema,
    caregiverEffort: EnergyLevelSchema,
    estimatedCostEur: z.number().min(0).max(250),
    requiresCar: z.boolean(),
    themes: uniqueArray(ThemeIdSchema, THEME_IDS.length).min(1),
    developmentGoals: uniqueArray(
      DevelopmentGoalSchema,
      DEVELOPMENT_GOALS.length
    ).min(1),
    materialsRequired: uniqueArray(MaterialIdSchema, MATERIAL_IDS.length),
    weatherFit: uniqueArray(WeatherFitSchema, WEATHER_FITS.length).min(1),
    accessibility: AccessibilityProfileSchema,
    steps: z
      .array(ActivityStepSchema)
      .min(1)
      .max(12)
      .refine((steps) => new Set(steps.map((step) => step.id)).size === steps.length, {
        message: "Activity step IDs must be unique"
      }),
    parentPrompts: z.array(ParentPromptSchema).min(1).max(10),
    variants: ActivityVariantsSchema,
    safety: ActivitySafetySchema,
    provenance: ProvenanceSchema
  })
  .strict()
  .refine((activity) => activity.ageMinMonths <= activity.ageMaxMonths, {
    message: "ageMinMonths must not exceed ageMaxMonths",
    path: ["ageMaxMonths"]
  })
  .superRefine((activity, context) => {
    if (activity.provenance.sourceId !== activity.id) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Curated provenance sourceId must match the activity ID",
        path: ["provenance", "sourceId"]
      });
    }
    if (
      activity.provenance.editorialStatus === "approved" &&
      !activity.provenance.reviewedAt
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Approved curated activities require reviewedAt provenance",
        path: ["provenance", "reviewedAt"]
      });
    }
  });

export const ActivitiesSchema = z
  .array(ActivitySchema)
  .length(39)
  .refine(
    (activities) => new Set(activities.map((activity) => activity.id)).size === 39,
    { message: "Activity IDs must be unique" }
  );

export const WeatherSnapshotSchema = z
  .object({
    fits: uniqueArray(WeatherFitSchema, WEATHER_FITS.length).min(1)
  })
  .strict();

export const RecommendationContextSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    ageBand: AgeBandSchema,
    availableMinutes: AvailableMinutesSchema,
    setting: SettingSchema,
    childEnergy: EnergyLevelSchema,
    caregiverEnergy: EnergyLevelSchema,
    maxBudgetEur: BudgetLimitSchema.optional(),
    themes: uniqueArray(ThemeIdSchema, 8).optional(),
    developmentGoals: uniqueArray(DevelopmentGoalSchema, 2).optional(),
    constraints: uniqueArray(ConstraintIdSchema, CONSTRAINT_IDS.length).optional(),
    availableMaterials: uniqueArray(MaterialIdSchema, MATERIAL_IDS.length).optional(),
    excludedMaterials: uniqueArray(MaterialIdSchema, MATERIAL_IDS.length).optional(),
    excludedHazards: uniqueArray(HazardFlagSchema, HAZARD_FLAGS.length).optional(),
    weather: WeatherSnapshotSchema.optional(),
    recentActivityIds: uniqueArray(nonEmptyText(120), 20).optional(),
    seed: nonEmptyText(200)
  })
  .strict();

export const RecommendationMatchSchema = z
  .object({
    activityId: nonEmptyText(120),
    score: z.number().finite(),
    reasonCodes: uniqueArray(ReasonCodeSchema, REASON_CODES.length).min(1)
  })
  .strict();

export const SuggestedAdjustmentSchema = z.discriminatedUnion("field", [
  z
    .object({
      field: z.literal("availableMinutes"),
      value: AvailableMinutesSchema,
      reasonCode: z.literal("increase_available_time")
    })
    .strict(),
  z
    .object({
      field: z.literal("setting"),
      value: z.literal("either"),
      reasonCode: z.literal("allow_either_setting")
    })
    .strict()
]);

const rejectedByHardGateSchema = z.record(
  z.string(),
  uniqueArray(HardGateCodeSchema, HARD_GATE_CODES.length).min(1)
);

export const RecommendationMatchesSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    status: z.literal("matches"),
    seed: nonEmptyText(200),
    primary: RecommendationMatchSchema,
    alternatives: z.array(RecommendationMatchSchema).max(2),
    rejectedByHardGate: rejectedByHardGateSchema
  })
  .strict();

export const NoSafeMatchSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    status: z.literal("NO_SAFE_MATCH"),
    seed: nonEmptyText(200),
    rejectedByHardGate: rejectedByHardGateSchema,
    suggestedAdjustment: SuggestedAdjustmentSchema.optional()
  })
  .strict();

export const RecommendationOutcomeSchema = z.discriminatedUnion("status", [
  RecommendationMatchesSchema,
  NoSafeMatchSchema
]);

export const AIAdaptationRequestSchema = z
  .object({
    activityId: nonEmptyText(120),
    requestedVariant: VariantIdSchema.optional(),
    ageBand: AgeBandSchema,
    availableMinutes: AvailableMinutesSchema,
    childEnergy: EnergyLevelSchema,
    caregiverEnergy: EnergyLevelSchema,
    setting: SettingSchema,
    constraints: uniqueArray(ConstraintIdSchema, CONSTRAINT_IDS.length),
    availableMaterials: uniqueArray(
      MaterialIdSchema,
      MATERIAL_IDS.length
    ).nullable(),
    excludedMaterials: uniqueArray(MaterialIdSchema, MATERIAL_IDS.length),
    excludedHazards: uniqueArray(HazardFlagSchema, HAZARD_FLAGS.length),
    maxBudgetEur: BudgetLimitSchema.nullable()
  })
  .strict();

export const AdaptedPlanSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    activityId: nonEmptyText(120),
    title: nonEmptyText(160),
    summary: nonEmptyText(600),
    steps: z.array(ActivityStepSchema).min(1).max(12),
    parentPrompts: z.array(ParentPromptSchema).min(1).max(10),
    variants: ActivityVariantsSchema,
    safety: ActivitySafetySchema,
    generatedBy: z.enum(["curated", "ai_adapted"]),
    model: nonEmptyText(120).optional()
  })
  .strict();

export const InspirationBlueprintProvenanceSchema = z
  .object({
    kind: z.literal("editorial_blueprint"),
    collection: z.literal("microactivity-finder-v1"),
    sourceId: nonEmptyText(120),
    editorialStatus: z.literal("approved"),
    reviewedAt: z.iso.datetime()
  })
  .strict();

export const InspirationBlueprintSchema = z
  .object({
    ...ActivitySchema.shape,
    provenance: InspirationBlueprintProvenanceSchema
  })
  .omit({ variants: true })
  .strict()
  .refine((activity) => activity.ageMinMonths <= activity.ageMaxMonths, {
    message: "ageMinMonths must not exceed ageMaxMonths",
    path: ["ageMaxMonths"]
  });

export const InspirationBlueprintsSchema = z
  .array(InspirationBlueprintSchema)
  .length(9)
  .refine(
    (activities) =>
      new Set(activities.map((activity) => activity.id)).size === activities.length,
    { message: "Inspiration blueprint IDs must be unique" }
  );

export const WebInspirationRequestSchema = z
  .object({
    ageBand: AgeBandSchema,
    availableMinutes: AvailableMinutesSchema,
    setting: SettingSchema,
    childEnergy: EnergyLevelSchema,
    caregiverEnergy: EnergyLevelSchema,
    maxBudgetEur: BudgetLimitSchema,
    themes: uniqueArray(ThemeIdSchema, 6),
    constraints: uniqueArray(ConstraintIdSchema, CONSTRAINT_IDS.length)
  })
  .strict();

export const WebInspirationModelItemSchema = z
  .object({
    blueprintId: nonEmptyText(120),
    title: nonEmptyText(160),
    summary: nonEmptyText(500),
    // Keep the model-facing JSON Schema free of unsupported URI formats.
    // Trusted HTTPS URL validation happens again at the server boundary.
    sourceUrls: uniqueArray(nonEmptyText(2_048), 2).min(1)
  })
  .strict();

export const WebInspirationModelOutputSchema = z
  .object({
    inspirations: z
      .array(WebInspirationModelItemSchema)
      .length(3)
      .refine(
        (items) =>
          new Set(items.map((item) => item.blueprintId)).size === items.length,
        { message: "Blueprint IDs must be unique" }
      )
  })
  .strict();

export const WebSourceSchema = z
  .object({
    url: z.url().max(2_048),
    label: nonEmptyText(160)
  })
  .strict();

export const WebInspirationItemSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    blueprintId: nonEmptyText(120),
    title: nonEmptyText(160),
    teaser: nonEmptyText(500),
    ageMinMonths: z.number().int().min(24).max(72),
    ageMaxMonths: z.number().int().min(24).max(72),
    durationMinutes: z.number().int().min(1).max(180),
    prepMinutes: z.number().int().min(0).max(120),
    setting: SettingSchema,
    estimatedCostEur: z.number().min(0).max(250),
    materialsRequired: uniqueArray(MaterialIdSchema, MATERIAL_IDS.length),
    steps: z.array(ActivityStepSchema).min(1).max(12),
    parentPrompts: z.array(ParentPromptSchema).min(1).max(10),
    safety: ActivitySafetySchema,
    fitReasons: z.array(nonEmptyText(200)).min(1).max(6),
    sources: z.array(WebSourceSchema).min(1).max(2),
    generatedBy: z.literal("ai_web_grounded"),
    model: nonEmptyText(120)
  })
  .strict()
  .refine((activity) => activity.ageMinMonths <= activity.ageMaxMonths, {
    message: "ageMinMonths must not exceed ageMaxMonths",
    path: ["ageMaxMonths"]
  });

export const WebInspirationResultSchema = z.discriminatedUnion("status", [
  z
    .object({
      status: z.literal("generated"),
      items: z.array(WebInspirationItemSchema).length(3)
    })
    .strict(),
  z.object({ status: z.literal("disabled") }).strict(),
  z.object({ status: z.literal("no_safe_match") }).strict(),
  z.object({ status: z.literal("rate_limited") }).strict(),
  z.object({ status: z.literal("unavailable") }).strict()
]);

export const activitySchema = ActivitySchema;
export const recommendationContextSchema = RecommendationContextSchema;
export const recommendationOutcomeSchema = RecommendationOutcomeSchema;

export type AgeBand = z.infer<typeof AgeBandSchema>;
export type AvailableMinutes = z.infer<typeof AvailableMinutesSchema>;
export type BudgetLimit = z.infer<typeof BudgetLimitSchema>;
export type Setting = z.infer<typeof SettingSchema>;
export type EnergyLevel = z.infer<typeof EnergyLevelSchema>;
export type DevelopmentGoalId = z.infer<typeof DevelopmentGoalSchema>;
export type ThemeId = z.infer<typeof ThemeIdSchema>;
export type MaterialId = z.infer<typeof MaterialIdSchema>;
export type WeatherFit = z.infer<typeof WeatherFitSchema>;
export type HazardFlag = z.infer<typeof HazardFlagSchema>;
export type ConstraintId = z.infer<typeof ConstraintIdSchema>;
export type VariantId = z.infer<typeof VariantIdSchema>;
export type ReasonCode = z.infer<typeof ReasonCodeSchema>;
export type HardGateCode = z.infer<typeof HardGateCodeSchema>;
export type ActivityStep = z.infer<typeof ActivityStepSchema>;
export type ParentPrompt = z.infer<typeof ParentPromptSchema>;
export type ActivityVariant = z.infer<typeof ActivityVariantSchema>;
export type VariantConstraint = z.infer<typeof VariantConstraintSchema>;
export type ActivitySafety = z.infer<typeof ActivitySafetySchema>;
export type Activity = z.infer<typeof ActivitySchema>;
export type RecommendationContext = z.infer<typeof RecommendationContextSchema>;
export type RecommendationMatch = z.infer<typeof RecommendationMatchSchema>;
export type RecommendationOutcome = z.infer<typeof RecommendationOutcomeSchema>;
export type SuggestedAdjustment = z.infer<typeof SuggestedAdjustmentSchema>;
export type AIAdaptationRequest = z.infer<typeof AIAdaptationRequestSchema>;
export type AdaptedPlan = z.infer<typeof AdaptedPlanSchema>;
export type InspirationBlueprint = z.infer<typeof InspirationBlueprintSchema>;
export type WebInspirationRequest = z.infer<typeof WebInspirationRequestSchema>;
export type WebInspirationModelOutput = z.infer<
  typeof WebInspirationModelOutputSchema
>;
export type WebInspirationItem = z.infer<typeof WebInspirationItemSchema>;
export type WebInspirationResult = z.infer<typeof WebInspirationResultSchema>;
