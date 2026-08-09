import activitiesData from "../data/activities.de.json";

import { AVAILABLE_MINUTES, SETTINGS } from "./constants";
import { ActivitiesSchema, type Activity } from "./schemas";

export const ACTIVITIES: readonly Activity[] = Object.freeze(
  ActivitiesSchema.parse(activitiesData)
);

export const APPROVED_ACTIVITIES: readonly Activity[] = Object.freeze(
  ACTIVITIES.filter(
    (activity) => activity.provenance.editorialStatus === "approved"
  )
);

/**
 * Browser choices are derived from the reviewed catalogue. This prevents the
 * finder from advertising a currently unavailable duration or setting while
 * preserving the complete canonical enums for validation and future content.
 */
export const CURATED_AVAILABLE_MINUTES = Object.freeze(
  AVAILABLE_MINUTES.filter((minutes) =>
    APPROVED_ACTIVITIES.some(
      (activity) => activity.prepMinutes + activity.durationMinutes <= minutes
    )
  )
);

export const CURATED_SETTINGS = Object.freeze(
  SETTINGS.filter(
    (setting) =>
      setting === "either" ||
      APPROVED_ACTIVITIES.some(
        (activity) => activity.setting === "either" || activity.setting === setting
      )
  )
);

const activityById = new Map(ACTIVITIES.map((activity) => [activity.id, activity]));

export function getApprovedActivities(): readonly Activity[] {
  return APPROVED_ACTIVITIES;
}

export function getActivityById(
  id: string,
  options: { includeUnapproved?: boolean } = {}
): Activity | undefined {
  const activity = activityById.get(id);
  if (!activity) return undefined;
  if (
    !options.includeUnapproved &&
    activity.provenance.editorialStatus !== "approved"
  ) {
    return undefined;
  }
  return activity;
}
