import type { Activity, VariantId } from "./schemas";

/**
 * Variant text can never replace curated age, cost, car, accessibility or
 * safety facts. Only explicitly declared context overrides are applied before
 * the normal hard-gate check in the activity experience.
 */
export function resolveVariantActivity(
  activity: Activity,
  variantId: VariantId,
): Activity {
  const contract = activity.variants[variantId].contract;
  if (contract.mode === "safety_invariant") return activity;

  return {
    ...activity,
    ...(contract.setting === undefined ? {} : { setting: contract.setting }),
    ...(contract.materialsRequired === undefined
      ? {}
      : { materialsRequired: contract.materialsRequired }),
  };
}
