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

function parseLocalState(value: string | null): LocalActivityState {
  if (value === null) return { ...EMPTY_STATE };

  try {
    return sanitizeLocalState(JSON.parse(value));
  } catch {
    return { ...EMPTY_STATE };
  }
}

export function loadLocalActivityState(): LocalActivityState {
  if (!hasLocalStorage()) return { ...EMPTY_STATE };

  try {
    return parseLocalState(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return { ...EMPTY_STATE };
  }
}

export function saveLocalActivityState(state: LocalActivityState): LocalActivityState {
  const safeState = sanitizeLocalState(state);
  if (!hasLocalStorage()) return safeState;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
    window.dispatchEvent(new CustomEvent(LOCAL_STATE_EVENT, { detail: safeState }));
    return safeState;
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
    knownState = parseLocalState(event.newValue);
    listener(knownState);
  };

  window.addEventListener(LOCAL_STATE_EVENT, onCustomEvent);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(LOCAL_STATE_EVENT, onCustomEvent);
    window.removeEventListener("storage", onStorage);
  };
}

export const LOCAL_ACTIVITY_STORAGE_KEY = STORAGE_KEY;
