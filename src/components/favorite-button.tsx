"use client";

import { useState } from "react";
import { useLocalActivities } from "./use-local-activities";

type FavoriteButtonProps = {
  activityId: string;
  activityTitle: string;
};

export function FavoriteButton({ activityId, activityTitle }: FavoriteButtonProps) {
  const { localState, toggleFavorite } = useLocalActivities();
  const [announcement, setAnnouncement] = useState("");
  const isFavorite = localState.favoriteActivityIds.includes(activityId);

  function handleToggle() {
    toggleFavorite(activityId);
    setAnnouncement(
      isFavorite
        ? `${activityTitle} wurde aus den lokalen Favoriten entfernt.`
        : `${activityTitle} wurde nur auf diesem Gerät gemerkt.`,
    );
  }

  return (
    <>
      <button
        className="button button--ghost"
        type="button"
        aria-pressed={isFavorite}
        aria-label={
          isFavorite
            ? `„${activityTitle}“ nicht mehr lokal merken`
            : `„${activityTitle}“ lokal merken`
        }
        onClick={handleToggle}
      >
        {isFavorite ? "Gemerkt" : "Lokal merken"}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </>
  );
}
