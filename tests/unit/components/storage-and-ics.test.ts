import { beforeEach, describe, expect, it } from "vitest";
import { APPROVED_ACTIVITIES } from "@/src/domain";
import { createActivityCalendarFile } from "@/src/lib/ics";
import {
  LOCAL_ACTIVITY_STORAGE_KEY,
  clearLocalActivityState,
  loadLocalActivityState,
  rememberRecentActivity,
  toggleFavoriteActivity,
} from "@/src/lib/local-storage";

describe("local activity storage", () => {
  beforeEach(() => window.localStorage.clear());

  it("persists only sanitized activity IDs and can be fully cleared", () => {
    toggleFavoriteActivity("wolkenkino");
    rememberRecentActivity("geraeusche-bingo");

    expect(loadLocalActivityState()).toEqual({
      favoriteActivityIds: ["wolkenkino"],
      recentActivityIds: ["geraeusche-bingo"],
    });
    expect(window.localStorage.getItem(LOCAL_ACTIVITY_STORAGE_KEY)).not.toContain("name");

    clearLocalActivityState();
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
});
