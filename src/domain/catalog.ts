import activitiesData from "../data/activities.de.json";

import { ActivitiesSchema, type Activity } from "./schemas";

export const ACTIVITIES: readonly Activity[] = Object.freeze(
  ActivitiesSchema.parse(activitiesData)
);

export const APPROVED_ACTIVITIES: readonly Activity[] = Object.freeze(
  ACTIVITIES.filter(
    (activity) => activity.provenance.editorialStatus === "approved"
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
