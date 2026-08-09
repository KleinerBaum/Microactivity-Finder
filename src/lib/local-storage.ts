const STORAGE_KEY = "miris-mikroabenteuer:local-state:v1";
const LOCAL_STATE_EVENT = "miris-local-state-change";
const MAX_ACTIVITY_IDS = 100;

export type LocalActivityState = {
  favoriteActivityIds: string[];
  recentActivityIds: string[];
};

const EMPTY_STATE: LocalActivityState = {
  favoriteActivityIds: [],
  recentActivityIds: [],
};

function hasLocalStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function sanitizeActivityIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return [
    ...new Set(
      value.filter(
        (entry): entry is string =>
          typeof entry === "string" &&
          entry.length > 0 &&
          entry.length <= 120 &&
          /^[a-z0-9][a-z0-9_-]*$/i.test(entry),
      ),
    ),
  ].slice(0, MAX_ACTIVITY_IDS);
}

function sanitizeLocalState(value: unknown): LocalActivityState {
  if (!value || typeof value !== "object") return { ...EMPTY_STATE };

  const candidate = value as Record<string, unknown>;
  return {
    favoriteActivityIds: sanitizeActivityIds(candidate.favoriteActivityIds),
    recentActivityIds: sanitizeActivityIds(candidate.recentActivityIds),
  };
}

function mergeActivityIds(
  preferred: readonly string[],
  fallback: readonly string[],
): string[] {
  return sanitizeActivityIds([...preferred, ...fallback]);
}

/**
 * Concurrent tabs cannot perform a storage transaction. Merge independently
 * created local lists on every write and storage event so additions converge
 * instead of silently replacing one another.
 */
export function mergeLocalActivityStates(
  preferred: LocalActivityState,
  fallback: LocalActivityState,
): LocalActivityState {
  return {
    favoriteActivityIds: mergeActivityIds(
      preferred.favoriteActivityIds,
      fallback.favoriteActivityIds,
    ),
    recentActivityIds: mergeActivityIds(
      preferred.recentActivityIds,
      fallback.recentActivityIds,
    ),
  };
}

function localStatesEqual(left: LocalActivityState, right: LocalActivityState): boolean {
  return (
    left.favoriteActivityIds.join("\u0000") === right.favoriteActivityIds.join("\u0000") &&
    left.recentActivityIds.join("\u0000") === right.recentActivityIds.join("\u0000")
  );
}

export function loadLocalActivityState(): LocalActivityState {
  if (!hasLocalStorage()) return { ...EMPTY_STATE };

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? sanitizeLocalState(JSON.parse(stored)) : { ...EMPTY_STATE };
  } catch {
    return { ...EMPTY_STATE };
  }
}

export function saveLocalActivityState(state: LocalActivityState): LocalActivityState {
  const safeState = sanitizeLocalState(state);
  if (!hasLocalStorage()) return safeState;

  try {
    const mergedState = mergeLocalActivityStates(safeState, loadLocalActivityState());
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mergedState));
    window.dispatchEvent(new CustomEvent(LOCAL_STATE_EVENT, { detail: mergedState }));
    return mergedState;
  } catch {
    // A blocked or full localStorage must not interrupt the curated core flow.
  }

  return safeState;
}

export function toggleFavoriteActivity(activityId: string): LocalActivityState {
  const state = loadLocalActivityState();
  const exists = state.favoriteActivityIds.includes(activityId);
  return saveLocalActivityState({
    ...state,
    favoriteActivityIds: exists
      ? state.favoriteActivityIds.filter((id) => id !== activityId)
      : [activityId, ...state.favoriteActivityIds],
  });
}

export function rememberRecentActivity(activityId: string): LocalActivityState {
  const state = loadLocalActivityState();
  return saveLocalActivityState({
    ...state,
    recentActivityIds: [
      activityId,
      ...state.recentActivityIds.filter((id) => id !== activityId),
    ],
  });
}

export function clearLocalActivityState(): boolean {
  if (!hasLocalStorage()) return false;

  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(LOCAL_STATE_EVENT, { detail: EMPTY_STATE }));
    return true;
  } catch {
    return false;
  }
}

export function subscribeToLocalActivityState(
  listener: (state: LocalActivityState) => void,
): () => void {
  if (typeof window === "undefined") return () => undefined;
  let knownState = loadLocalActivityState();

  const onCustomEvent = (event: Event) => {
    const detail = (event as CustomEvent<unknown>).detail;
    knownState = sanitizeLocalState(detail);
    listener(knownState);
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    if (event.newValue === null) {
      knownState = { ...EMPTY_STATE };
      listener(knownState);
      return;
    }

    const remoteState = loadLocalActivityState();
    const mergedState = mergeLocalActivityStates(remoteState, knownState);
    knownState = mergedState;
    if (!localStatesEqual(mergedState, remoteState)) {
      saveLocalActivityState(mergedState);
    }
    listener(mergedState);
  };

  window.addEventListener(LOCAL_STATE_EVENT, onCustomEvent);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(LOCAL_STATE_EVENT, onCustomEvent);
    window.removeEventListener("storage", onStorage);
  };
}

export const LOCAL_ACTIVITY_STORAGE_KEY = STORAGE_KEY;
