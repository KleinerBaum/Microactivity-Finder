import type { Activity, AdaptedPlan } from "@/src/domain";

type CalendarFileOptions = {
  start: Date;
  now?: Date;
  uid?: string;
};

/** Keeps immutable activity constraints while exporting the visible active plan. */
export function createCalendarExportActivity(
  activity: Activity,
  plan: Pick<AdaptedPlan, "title" | "summary">,
): Activity {
  return { ...activity, title: plan.title, teaser: plan.summary };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatUtcDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const segments: string[] = [];
  let segment = "";
  let byteLimit = 75;

  for (const character of line) {
    if (encoder.encode(segment + character).length > byteLimit) {
      segments.push(segment);
      segment = character;
      byteLimit = 74;
    } else {
      segment += character;
    }
  }

  if (segment) segments.push(segment);
  return segments.join("\r\n ");
}

function safeFileName(title: string): string {
  const normalized = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${normalized || "mikroabenteuer"}.ics`;
}

export function createActivityCalendarFile(
  activity: Activity,
  options: CalendarFileOptions,
): string {
  if (Number.isNaN(options.start.getTime())) {
    throw new TypeError("A valid calendar start is required.");
  }

  const now = options.now ?? new Date();
  const totalMinutes = Math.max(1, activity.prepMinutes + activity.durationMinutes);
  const end = new Date(options.start.getTime() + totalMinutes * 60_000);
  const uid = options.uid ?? `${activity.id}-${options.start.getTime()}@miris-mikroabenteuer`;
  const safetySummary = activity.safety.mitigations.join(" ");
  const description = [activity.teaser, safetySummary && `Sicherheit: ${safetySummary}`]
    .filter(Boolean)
    .join("\n\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Miris Mikroabenteuer//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(uid)}`,
    `DTSTAMP:${formatUtcDate(now)}`,
    `DTSTART:${formatUtcDate(options.start)}`,
    `DTEND:${formatUtcDate(end)}`,
    `SUMMARY:${escapeIcsText(activity.title)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

export function downloadActivityCalendarFile(
  activity: Activity,
  options: CalendarFileOptions,
): void {
  if (typeof document === "undefined") return;

  const blob = new Blob([createActivityCalendarFile(activity, options)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = safeFileName(activity.title);
  anchor.click();
  URL.revokeObjectURL(url);
}
