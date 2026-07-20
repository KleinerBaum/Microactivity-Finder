"use client";

import Link from "next/link";
import { getActivityById } from "@/src/domain";
import { useLocalActivities } from "./use-local-activities";

export function SavedActivities() {
  const { localState } = useLocalActivities();
  const activities = localState.favoriteActivityIds
    .map((id) => getActivityById(id))
    .filter((activity) => activity !== undefined);

  if (activities.length === 0) return null;

  return (
    <section className="page-section" aria-labelledby="saved-title">
      <p className="eyebrow">Nur auf diesem Gerät</p>
      <h2 id="saved-title">Lokal gemerkte Ideen</h2>
      <div className="activity-grid">
        {activities.map((activity) => (
          <article className="info-card" key={activity.id}>
            <h3>{activity.title}</h3>
            <p>{activity.teaser}</p>
            <Link href={`/aktivitaet/${encodeURIComponent(activity.id)}`}>
              {activity.title} öffnen
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
