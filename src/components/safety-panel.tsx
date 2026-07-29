import type { Activity } from "@/src/domain";
import { HAZARD_LABELS, SUPERVISION_LABELS } from "@/src/domain";

type SafetyPanelProps = {
  safety: Activity["safety"];
  headingLevel?: 2 | 3;
  headingId?: string;
};

const LEVEL_LABELS: Record<Activity["safety"]["level"], string> = {
  low: "Grundlegende Aufmerksamkeit",
  medium: "Aktive Aufsicht erforderlich",
  elevated: "Durchgehend aktive Aufsicht erforderlich",
};

export function SafetyPanel({
  safety,
  headingLevel = 2,
  headingId = "safety-panel-title",
}: SafetyPanelProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const needsActiveSupervision = safety.level !== "low";

  return (
    <section className="safety-panel" aria-labelledby={headingId}>
      <span className="safety-panel__label">Sicherheit – {LEVEL_LABELS[safety.level]}</span>
      <Heading id={headingId}>Wichtig für die Sicherheit</Heading>
      {needsActiveSupervision ? (
        <p className="supervision-banner">
          Bleib während der gesamten Aktivität aktiv dabei: {SUPERVISION_LABELS[safety.supervision]}.
        </p>
      ) : (
        <p><strong>Aufsicht:</strong> {SUPERVISION_LABELS[safety.supervision]}</p>
      )}

      {safety.hazards.length > 0 ? (
        <>
          <h3>Mögliche Gefahren</h3>
          <ul>
            {safety.hazards.map((hazard) => (
              <li key={hazard}>{HAZARD_LABELS[hazard]}</li>
            ))}
          </ul>
        </>
      ) : null}

      <h3>So bleibt es sicher</h3>
      <ul>
        {safety.mitigations.map((mitigation) => <li key={mitigation}>{mitigation}</li>)}
      </ul>

      <h3>Beendet die Aktivität, wenn …</h3>
      <ul>
        {safety.stopConditions.map((condition) => <li key={condition}>{condition}</li>)}
      </ul>
    </section>
  );
}
