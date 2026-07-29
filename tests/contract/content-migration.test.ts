import { describe, expect, it } from "vitest";

import deferredData from "@/src/data/activity-library.deferred.json";
import migrationReport from "@/src/data/content-migration-report.json";
import {
  ACTIVITIES,
  APPROVED_ACTIVITIES,
  INSPIRATION_BLUEPRINTS
} from "@/src/domain";
import { auditContent } from "@/scripts/audit-content";

const EXPECTED_SOURCE_IDS = [
  "blasen-parade",
  "enten-zaehlerei",
  "blaetter-safari",
  "farben-fotojagd",
  "geraeusche-bingo",
  "mini-picknick",
  "pfuetzen-labor",
  "schatten-jagd",
  "wolkenkino",
  "spielplatz-tour",
  "steine-mandala",
  "balancierpfad",
  "foto-geschichte",
  "duft-memo",
  "bank-hopping",
  "formen-schnitzeljagd",
  "mini-botaniker",
  "wind-orchester",
  "spuren-suche",
  "muell-helden",
  "abend-daemmerungsrunde",
  "wetter-detektiv",
  "kreide-wegekunst",
  "mini-schatzkarte",
  "stoecke-trommeln",
  "mini-bootrennen",
  "mini-geschenke-fuer-baeume",
  "morgentau-expedition",
  "regen-orchester",
  "drachen-impro",
  "schatten-theater",
  "baumstamm-parcours",
  "kaefer-detektive",
  "sonnenblumen-zaehlung",
  "frost-spaziergang",
  "mini-kompass-abenteuer",
  "natur-farblabor",
  "hunde-beobachtungsrunde",
  "park-geschichten-bank"
] as const;

const EXPECTED_DEFERRED_IDS = [
  "indoor-shadow-theater",
  "park-nature-bingo",
  "kitchen-senses-lab",
  "mini-bike-loop",
  "rainy-window-art",
  "market-math-hunt"
] as const;

describe("pinned content migration contract", () => {
  it("preserves exactly 39 source IDs in source order with pinned provenance", () => {
    expect(ACTIVITIES.map(({ id }) => id)).toEqual(EXPECTED_SOURCE_IDS);
    expect(new Set(ACTIVITIES.map(({ id }) => id)).size).toBe(39);
    for (const activity of ACTIVITIES) {
      expect(activity.provenance).toMatchObject({
        kind: "curated",
        sourceRepo: "KleinerBaum/Miris-Mikroabenteuer-Guide-2026",
        sourceCommit: "c56c8deb4ff152e606f62923403c6cd38082f6ab",
        sourceId: activity.id
      });
    }
  });

  it("keeps all six incompatible records deferred and outside runtime data", () => {
    expect(deferredData.activities.map(({ id }) => id)).toEqual(EXPECTED_DEFERRED_IDS);
    expect(
      deferredData.activities.every(
        (deferred) => !ACTIVITIES.some((activity) => activity.id === deferred.id)
      )
    ).toBe(true);
  });

  it("keeps web-inspiration blueprints separate from the migrated library", () => {
    expect(INSPIRATION_BLUEPRINTS).toHaveLength(9);
    expect(
      INSPIRATION_BLUEPRINTS.every(
        (blueprint) =>
          blueprint.provenance.kind === "editorial_blueprint" &&
          !ACTIVITIES.some((activity) => activity.id === blueprint.id)
      )
    ).toBe(true);
  });

  it("records conservative age conversion and explicit editorial outcomes", () => {
    expect(ACTIVITIES.find(({ id }) => id === "kaefer-detektive")?.ageMinMonths).toBe(28);
    expect(ACTIVITIES.find(({ id }) => id === "frost-spaziergang")?.ageMinMonths).toBe(27);
    expect(migrationReport.summary).toMatchObject({
      sourceRecords: 39,
      migratedRecords: 39,
      approved: 6,
      pending: 29,
      rejected: 4,
      deferredLibraryRecords: 6
    });
  });

  it("only publishes fully structured approved records", () => {
    expect(APPROVED_ACTIVITIES).toHaveLength(6);
    for (const activity of APPROVED_ACTIVITIES) {
      expect(activity.safety.hazards.length).toBeGreaterThan(0);
      expect(activity.safety.mitigations.length).toBeGreaterThan(0);
      expect(activity.safety.stopConditions.length).toBeGreaterThan(0);
      expect(activity.safety.supervision).toMatch(
        /^(within_hearing|within_reach|continuous_active)$/
      );
      for (const variant of Object.values(activity.variants)) {
        expect(variant.summary).not.toHaveLength(0);
        expect(variant.steps.length).toBeGreaterThan(0);
      }
    }
  });

  it("contains no child photo identifier or source child name in runtime content", () => {
    const runtimeText = JSON.stringify(ACTIVITIES);
    expect(runtimeText).not.toContain("Carla");
    expect(runtimeText).not.toContain("20251219_155329");
  });

  it("passes the machine-readable audit", () => {
    expect(auditContent()).toEqual({
      migrated: 39,
      approved: 6,
      pending: 29,
      rejected: 4,
      deferred: 6
    });
  });
});
