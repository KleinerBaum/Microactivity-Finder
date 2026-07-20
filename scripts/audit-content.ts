import { fileURLToPath } from "node:url";
import path from "node:path";

import { z } from "zod";

import activitiesData from "../src/data/activities.de.json";
import deferredData from "../src/data/activity-library.deferred.json";
import migrationReportData from "../src/data/content-migration-report.json";
import { ActivitiesSchema } from "../src/domain/schemas";

const SOURCE_REPO = "KleinerBaum/Miris-Mikroabenteuer-Guide-2026";
const SOURCE_COMMIT = "c56c8deb4ff152e606f62923403c6cd38082f6ab";
const SOURCE_DATA_BLOB = "b4fbffa8f9965fce6e3e662764ebf714ef64280f";
const SOURCE_LIBRARY_BLOB = "5086287d504ed336b788e257f8f81f5dd4ffb242";

const DeferredLibrarySchema = z
  .object({
    schemaVersion: z.literal("1.0.0"),
    status: z.literal("deferred"),
    reason: z.string().min(1),
    provenance: z
      .object({
        sourceRepo: z.literal(SOURCE_REPO),
        sourceCommit: z.literal(SOURCE_COMMIT),
        sourcePath: z.literal("data/activity_library.json"),
        sourceBlobSha: z.literal(SOURCE_LIBRARY_BLOB)
      })
      .strict(),
    activities: z
      .array(
        z
          .object({
            id: z.string().min(1),
            title: z.string().min(1),
            description: z.string().min(1),
            domain_tags: z.array(z.string()),
            age_min_years: z.number(),
            age_max_years: z.number(),
            indoor_outdoor: z.enum(["indoor", "outdoor", "mixed"]),
            duration_min: z.number().int(),
            materials: z.array(z.string()),
            safety_notes: z.array(z.string()).min(1),
            effort: z.enum(["niedrig", "mittel", "hoch"]),
            estimated_cost_eur: z.number()
          })
          .strict()
      )
      .length(6)
  })
  .strict();

const MigrationReportSchema = z
  .object({
    schemaVersion: z.literal("1.0.0"),
    generatedAt: z.iso.datetime(),
    source: z.object({
      repository: z.literal(SOURCE_REPO),
      commit: z.literal(SOURCE_COMMIT),
      dataSeed: z.object({
        path: z.literal("src/mikroabenteuer/data_seed.py"),
        blobSha: z.literal(SOURCE_DATA_BLOB)
      }),
      deferredLibrary: z.object({
        path: z.literal("data/activity_library.json"),
        blobSha: z.literal(SOURCE_LIBRARY_BLOB)
      })
    }),
    summary: z.object({
      sourceRecords: z.literal(39),
      migratedRecords: z.literal(39),
      approved: z.number().int().nonnegative(),
      pending: z.number().int().nonnegative(),
      rejected: z.number().int().nonnegative(),
      deferredLibraryRecords: z.literal(6)
    }),
    decisions: z.array(z.string().min(1)).min(1),
    globalLossesAndAmbiguities: z.array(z.string().min(1)).min(1),
    records: z
      .array(
        z.object({
          sourceOrdinal: z.number().int().min(1).max(39),
          sourceId: z.string().min(1),
          editorialStatus: z.enum(["pending", "approved", "rejected"]),
          inferredFields: z.array(z.string()),
          unresolvedIssues: z.array(z.string()),
          safetyAudit: z.object({
            hazards: z.array(z.string()).min(1),
            supervision: z.string().min(1),
            mitigationCount: z.number().int().min(1),
            stopConditionCount: z.number().int().min(1)
          })
        })
      )
      .length(39),
    deferredLibrary: z.object({
      count: z.literal(6),
      ids: z.array(z.string()).length(6),
      decision: z.string().min(1)
    })
  })
  .passthrough();

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export type ContentAuditSummary = {
  migrated: number;
  approved: number;
  pending: number;
  rejected: number;
  deferred: number;
};

export function auditContent(): ContentAuditSummary {
  const activities = ActivitiesSchema.parse(activitiesData);
  const deferred = DeferredLibrarySchema.parse(deferredData);
  const report = MigrationReportSchema.parse(migrationReportData);

  const activityIds = new Set(activities.map((activity) => activity.id));
  const deferredIds = deferred.activities.map((activity) => activity.id);
  invariant(
    deferredIds.every((id) => !activityIds.has(id)),
    "Deferred library IDs must never enter the canonical catalogue"
  );

  const canonicalText = JSON.stringify(activities);
  invariant(!canonicalText.includes("Carla"), "Canonical content still contains a child name");
  invariant(
    !canonicalText.includes("20251219_155329"),
    "Forbidden child-photo identifier found in canonical content"
  );

  const counts = activities.reduce(
    (result, activity) => {
      result[activity.provenance.editorialStatus] += 1;
      invariant(activity.id === activity.provenance.sourceId, `${activity.id}: sourceId drift`);
      if (activity.provenance.editorialStatus !== "pending") {
        invariant(activity.provenance.reviewedAt, `${activity.id}: reviewed content needs reviewedAt`);
      }
      return result;
    },
    { approved: 0, pending: 0, rejected: 0 }
  );

  invariant(counts.approved > 0, "At least one fully audited activity is required");
  invariant(
    counts.approved === report.summary.approved &&
      counts.pending === report.summary.pending &&
      counts.rejected === report.summary.rejected,
    "Migration report status counts do not match the catalogue"
  );
  invariant(
    report.records.every(
      (record, index) =>
        record.sourceOrdinal === index + 1 &&
        record.sourceId === activities[index]?.id &&
        record.editorialStatus === activities[index]?.provenance.editorialStatus
    ),
    "Migration report order/status must match the canonical catalogue"
  );

  return { migrated: 39, ...counts, deferred: deferred.activities.length };
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : undefined;
if (invokedPath && fileURLToPath(import.meta.url) === invokedPath) {
  const summary = auditContent();
  process.stdout.write(`${JSON.stringify(summary)}\n`);
}
