import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { APPROVED_ACTIVITIES } from "@/src/domain";
import {
  createActivityCalendarFile,
  createCalendarExportActivity,
} from "@/src/lib/ics";
import {
  LOCAL_ACTIVITY_STORAGE_KEY,
  clearLocalActivityState,
  loadLocalActivityState,
  rememberRecentActivity,
  saveLocalActivityState,
  subscribeToLocalActivityState,
  toggleFavoriteActivity,
} from "@/src/lib/local-storage";

describe("local activity storage", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("persists only sanitized activity IDs and can be fully cleared", () => {
    toggleFavoriteActivity("wolkenkino");
    rememberRecentActivity("geraeusche-bingo");

    expect(loadLocalActivityState()).toEqual({
      favoriteActivityIds: ["wolkenkino"],
      recentActivityIds: ["geraeusche-bingo"],
    });
    expect(window.localStorage.getItem(LOCAL_ACTIVITY_STORAGE_KEY)).not.toContain("name");

    expect(clearLocalActivityState()).toBe(true);
    expect(loadLocalActivityState()).toEqual({ favoriteActivityIds: [], recentActivityIds: [] });
  });

  it("keeps a removed favorite removed after reload and preserves recent activity IDs", () => {
    saveLocalActivityState({
      favoriteActivityIds: [],
      recentActivityIds: ["geraeusche-bingo", "wetter-detektiv"],
    });

    expect(toggleFavoriteActivity("wolkenkino")).toEqual({
      favoriteActivityIds: ["wolkenkino"],
      recentActivityIds: ["geraeusche-bingo", "wetter-detektiv"],
    });
    expect(toggleFavoriteActivity("wolkenkino")).toEqual({
      favoriteActivityIds: [],
      recentActivityIds: ["geraeusche-bingo", "wetter-detektiv"],
    });
    expect(loadLocalActivityState()).toEqual({
      favoriteActivityIds: [],
      recentActivityIds: ["geraeusche-bingo", "wetter-detektiv"],
    });
  });

  it("loads, mutates and saves existing V1 JSON without changing its key or shape", () => {
    window.localStorage.setItem(
      LOCAL_ACTIVITY_STORAGE_KEY,
      JSON.stringify({
        favoriteActivityIds: ["wolkenkino"],
        recentActivityIds: ["geraeusche-bingo"],
      }),
    );

    expect(loadLocalActivityState()).toEqual({
      favoriteActivityIds: ["wolkenkino"],
      recentActivityIds: ["geraeusche-bingo"],
    });
    saveLocalActivityState({
      favoriteActivityIds: [],
      recentActivityIds: ["geraeusche-bingo"],
    });

    expect(window.localStorage.length).toBe(1);
    expect(window.localStorage.key(0)).toBe(LOCAL_ACTIVITY_STORAGE_KEY);
    expect(JSON.parse(window.localStorage.getItem(LOCAL_ACTIVITY_STORAGE_KEY)!)).toEqual({
      favoriteActivityIds: [],
      recentActivityIds: ["geraeusche-bingo"],
    });
    expect(loadLocalActivityState()).toEqual({
      favoriteActivityIds: [],
      recentActivityIds: ["geraeusche-bingo"],
    });
  });

  it("direct save overwrites deletable state and publishes the sanitized replacement", () => {
    window.localStorage.setItem(
      LOCAL_ACTIVITY_STORAGE_KEY,
      JSON.stringify({
        favoriteActivityIds: ["wolkenkino"],
        recentActivityIds: ["geraeusche-bingo"],
      }),
    );
    const received: unknown[] = [];
    const onChange = (event: Event) => received.push((event as CustomEvent).detail);
    window.addEventListener("miris-local-state-change", onChange);

    try {
      expect(
        saveLocalActivityState({
          favoriteActivityIds: ["wetter-detektiv", "wetter-detektiv", ""],
          recentActivityIds: ["aschenputtel-sortieren"],
        }),
      ).toEqual({
        favoriteActivityIds: ["wetter-detektiv"],
        recentActivityIds: ["aschenputtel-sortieren"],
      });
      expect(loadLocalActivityState()).toEqual({
        favoriteActivityIds: ["wetter-detektiv"],
        recentActivityIds: ["aschenputtel-sortieren"],
      });
      expect(received).toEqual([
        {
          favoriteActivityIds: ["wetter-detektiv"],
          recentActivityIds: ["aschenputtel-sortieren"],
        },
      ]);
    } finally {
      window.removeEventListener("miris-local-state-change", onChange);
    }
  });

  it("uses a storage event deletion as the authoritative state without feedback writes", () => {
    const persistedState = {
      favoriteActivityIds: ["wolkenkino", "wetter-detektiv"],
      recentActivityIds: ["geraeusche-bingo"],
    };
    window.localStorage.setItem(
      LOCAL_ACTIVITY_STORAGE_KEY,
      JSON.stringify(persistedState),
    );
    const received: unknown[] = [];
    const unsubscribe = subscribeToLocalActivityState((state) => received.push(state));
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const replacementState = {
      favoriteActivityIds: ["wetter-detektiv"],
      recentActivityIds: ["geraeusche-bingo"],
    };

    try {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: LOCAL_ACTIVITY_STORAGE_KEY,
          newValue: JSON.stringify(replacementState),
        }),
      );

      expect(received).toEqual([replacementState]);
      expect(setItem).not.toHaveBeenCalled();
      expect(loadLocalActivityState()).toEqual(persistedState);
    } finally {
      unsubscribe();
    }
  });

  it("maps a removed storage key to the canonical empty state", () => {
    window.localStorage.setItem(
      LOCAL_ACTIVITY_STORAGE_KEY,
      JSON.stringify({
        favoriteActivityIds: ["wolkenkino"],
        recentActivityIds: ["geraeusche-bingo"],
      }),
    );
    const received: unknown[] = [];
    const unsubscribe = subscribeToLocalActivityState((state) => received.push(state));

    try {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: LOCAL_ACTIVITY_STORAGE_KEY,
          newValue: null,
        }),
      );

      expect(received).toEqual([{ favoriteActivityIds: [], recentActivityIds: [] }]);
    } finally {
      unsubscribe();
    }
  });

  it("falls back safely when a storage event contains corrupt JSON", () => {
    window.localStorage.setItem(
      LOCAL_ACTIVITY_STORAGE_KEY,
      JSON.stringify({
        favoriteActivityIds: ["wolkenkino"],
        recentActivityIds: ["geraeusche-bingo"],
      }),
    );
    const received: unknown[] = [];
    const unsubscribe = subscribeToLocalActivityState((state) => received.push(state));

    try {
      expect(() =>
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: LOCAL_ACTIVITY_STORAGE_KEY,
            newValue: "{not-json",
          }),
        ),
      ).not.toThrow();
      expect(received).toEqual([{ favoriteActivityIds: [], recentActivityIds: [] }]);
    } finally {
      unsubscribe();
    }
  });

  it("keeps sanitization bounds, uniqueness and accepted ordering stable", () => {
    const favoriteIds = Array.from({ length: 105 }, (_, index) => `favorite-${index}`);
    const recentIds = Array.from({ length: 105 }, (_, index) => `recent-${index}`);
    window.localStorage.setItem(
      LOCAL_ACTIVITY_STORAGE_KEY,
      JSON.stringify({
        favoriteActivityIds: [
          favoriteIds[0],
          "",
          23,
          favoriteIds[1],
          favoriteIds[0],
          ...favoriteIds.slice(2),
        ],
        recentActivityIds: [
          recentIds[0],
          " ",
          null,
          recentIds[1],
          recentIds[0],
          ...recentIds.slice(2),
        ],
        childName: "must-not-survive",
      }),
    );

    expect(loadLocalActivityState()).toEqual({
      favoriteActivityIds: favoriteIds.slice(0, 100),
      recentActivityIds: recentIds.slice(0, 100),
    });
  });

  it("returns sanitized state without throwing when localStorage is full or blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });

    expect(() =>
      saveLocalActivityState({
        favoriteActivityIds: ["wolkenkino", "wolkenkino", ""],
        recentActivityIds: ["geraeusche-bingo"],
      }),
    ).not.toThrow();
    expect(
      saveLocalActivityState({
        favoriteActivityIds: ["wolkenkino", "wolkenkino", ""],
        recentActivityIds: ["geraeusche-bingo"],
      }),
    ).toEqual({
      favoriteActivityIds: ["wolkenkino"],
      recentActivityIds: ["geraeusche-bingo"],
    });
  });

  it("reports a failed local deletion instead of claiming success", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    expect(clearLocalActivityState()).toBe(false);
  });
});

describe("ICS export", () => {
  it("creates a deterministic, escaped calendar event without profile data", () => {
    const activity = APPROVED_ACTIVITIES[0];
    const file = createActivityCalendarFile(activity, {
      start: new Date("2026-08-01T09:00:00.000Z"),
      now: new Date("2026-07-20T09:00:00.000Z"),
      uid: "fixture@example.test",
    });

    expect(file).toContain("BEGIN:VCALENDAR\r\n");
    expect(file).toContain("DTSTART:20260801T090000Z");
    expect(file).toContain("DTEND:20260801T094300Z");
    expect(file).toContain(`SUMMARY:${activity.title}`);
    expect(file).not.toMatch(/childName|postalCode|locationHistory/i);
  });

  it("exports the active plan title and summary while retaining curated timing", () => {
    const activity = APPROVED_ACTIVITIES[0]!;
    const active = createCalendarExportActivity(activity, {
      title: "Aktiver Plan B",
      summary: "Der aktuell ausgewählte Ablauf."
    });
    const file = createActivityCalendarFile(active, {
      start: new Date("2026-08-01T09:00:00.000Z"),
      now: new Date("2026-07-20T09:00:00.000Z"),
      uid: "active-plan@example.test",
    });

    expect(file).toContain("SUMMARY:Aktiver Plan B");
    expect(file).toContain("DESCRIPTION:Der aktuell ausgewählte Ablauf.");
    expect(file).toContain("DTEND:20260801T094300Z");
  });
});
