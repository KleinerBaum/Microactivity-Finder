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
  mergeLocalActivityStates,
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

  it("drops unrecognized values from corrupted browser storage", () => {
    window.localStorage.setItem(
      LOCAL_ACTIVITY_STORAGE_KEY,
      JSON.stringify({
        favoriteActivityIds: ["safe-id", "<script>alert(1)</script>", 23],
        recentActivityIds: "not-an-array",
        childName: "must-not-survive",
      }),
    );

    expect(loadLocalActivityState()).toEqual({
      favoriteActivityIds: ["safe-id"],
      recentActivityIds: [],
    });
  });

  it("merges independently changed tab state instead of replacing additions", () => {
    expect(
      mergeLocalActivityStates(
        { favoriteActivityIds: ["wolkenkino"], recentActivityIds: ["wolkenkino"] },
        {
          favoriteActivityIds: ["wetter-detektiv"],
          recentActivityIds: ["wetter-detektiv"],
        },
      ),
    ).toEqual({
      favoriteActivityIds: ["wolkenkino", "wetter-detektiv"],
      recentActivityIds: ["wolkenkino", "wetter-detektiv"],
    });

    const received: string[][] = [];
    const unsubscribe = subscribeToLocalActivityState((state) => {
      received.push(state.favoriteActivityIds);
    });
    saveLocalActivityState({ favoriteActivityIds: ["wolkenkino"], recentActivityIds: [] });
    window.localStorage.setItem(
      LOCAL_ACTIVITY_STORAGE_KEY,
      JSON.stringify({ favoriteActivityIds: ["wetter-detektiv"], recentActivityIds: [] }),
    );
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: LOCAL_ACTIVITY_STORAGE_KEY,
        newValue: window.localStorage.getItem(LOCAL_ACTIVITY_STORAGE_KEY),
      }),
    );

    expect(loadLocalActivityState().favoriteActivityIds).toEqual([
      "wetter-detektiv",
      "wolkenkino",
    ]);
    expect(received.at(-1)).toEqual(["wetter-detektiv", "wolkenkino"]);
    unsubscribe();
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
