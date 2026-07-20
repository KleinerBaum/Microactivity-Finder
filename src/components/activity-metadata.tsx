import type { Activity } from "@/src/domain";
import { SETTING_LABELS, SUPERVISION_LABELS } from "@/src/domain";

export function ActivityMetadata({ activity }: { activity: Activity }) {
  const totalMinutes = activity.durationMinutes + activity.prepMinutes;

  return (
    <ul className="metadata-list" aria-label="Eckdaten">
      <li><strong>{totalMinutes} Min.</strong> insgesamt</li>
      <li><strong>{activity.prepMinutes} Min.</strong> Vorbereitung</li>
      <li><strong>{formatCost(activity.estimatedCostEur)}</strong> Kosten</li>
      <li><strong>{SETTING_LABELS[activity.setting]}</strong></li>
      <li><strong>{SUPERVISION_LABELS[activity.safety.supervision]}</strong> Aufsicht</li>
    </ul>
  );
}

function formatCost(cost: number): string {
  if (cost === 0) return "kostenlos";
  return `ca. ${new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(cost)}`;
}
