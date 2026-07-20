"use client";

import { useCallback, useEffect, useState } from "react";
import {
  loadLocalActivityState,
  subscribeToLocalActivityState,
  toggleFavoriteActivity,
  type LocalActivityState,
} from "@/src/lib/local-storage";

const EMPTY_LOCAL_STATE: LocalActivityState = {
  favoriteActivityIds: [],
  recentActivityIds: [],
};

export function useLocalActivities() {
  const [localState, setLocalState] = useState<LocalActivityState>(EMPTY_LOCAL_STATE);

  useEffect(() => {
    setLocalState(loadLocalActivityState());
    return subscribeToLocalActivityState(setLocalState);
  }, []);

  const toggleFavorite = useCallback((activityId: string) => {
    setLocalState(toggleFavoriteActivity(activityId));
  }, []);

  return { localState, toggleFavorite };
}
