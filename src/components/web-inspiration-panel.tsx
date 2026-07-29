"use client";

import { useState } from "react";
import {
  MATERIAL_LABELS,
  SETTING_LABELS,
  WebInspirationResultSchema,
  type RecommendationContext,
  type WebInspirationItem,
  type WebInspirationResult
} from "@/src/domain";
import { SafetyPanel } from "./safety-panel";

type PanelState =
  | { phase: "idle"; result: null }
  | { phase: "loading"; result: null }
  | { phase: "complete"; result: WebInspirationResult };

export function WebInspirationPanel({
  context
}: {
  context: RecommendationContext;
}) {
  const [state, setState] = useState<PanelState>({
    phase: "idle",
    result: null
  });

  async function generate() {
    setState({ phase: "loading", result: null });
    try {
      const response = await fetch("/api/inspire", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ageBand: context.ageBand,
          availableMinutes: context.availableMinutes,
          setting: context.setting,
          childEnergy: context.childEnergy,
          caregiverEnergy: context.caregiverEnergy,
          maxBudgetEur: context.maxBudgetEur ?? 250,
          themes: context.themes ?? [],
          constraints: context.constraints ?? []
        })
      });
      const parsed = WebInspirationResultSchema.safeParse(
        (await response.json()) as unknown
      );
      setState({
        phase: "complete",
        result: parsed.success ? parsed.data : { status: "unavailable" }
      });
    } catch {
      setState({ phase: "complete", result: { status: "unavailable" } });
    }
  }

  return (
    <section
      className="web-inspiration-section"
      aria-labelledby="web-inspiration-title"
    >
      <header className="web-inspiration-header">
        <div>
          <p className="eyebrow">Optional · OpenAI mit Websuche</p>
          <h2 id="web-inspiration-title">Noch drei Funken aus dem Netz</h2>
          <p className="lede">
            Die Websuche entdeckt frische Blickwinkel in ausgewählten
            Familien-, Bildungs- und Naturquellen. Ablauf und Sicherheit kommen
            weiterhin aus unserem geprüften Rahmen.
          </p>
        </div>
        <span className="research-seal" aria-label="Webbasiert und sicherheitsgebunden">
          <span aria-hidden="true">↗</span>
          Web-Impuls
        </span>
      </header>

      <div className="privacy-ribbon">
        <strong>Du entscheidest.</strong> Erst mit dem Button werden Altersband,
        Zeit, grober Ort, Energie, Budget und ausgewählte Tags übertragen – keine
        Namen, Adresse, Position oder Freitexte.
      </div>

      {state.phase === "idle" ? (
        <div className="web-inspiration-action">
          <button className="button button--sun" type="button" onClick={generate}>
            Web-Inspiration starten
          </button>
          <p className="helper-text">Die drei Ergebnisse werden nicht in der Bibliothek gespeichert.</p>
        </div>
      ) : null}

      {state.phase === "loading" ? (
        <div className="inspiration-loading" role="status" aria-live="polite">
          <span className="loading-orbit" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <div>
            <strong>Wir lesen, vergleichen und prüfen.</strong>
            <p>Das kann einen kleinen Moment dauern.</p>
          </div>
        </div>
      ) : null}

      {state.phase === "complete" && state.result.status === "generated" ? (
        <>
          <p className="result-count" role="status" aria-live="polite">
            Drei webbasierte Inspirationen im einheitlichen Format
          </p>
          <div className="inspiration-grid">
            {state.result.items.map((item, index) => (
              <InspirationCard
                key={`${item.blueprintId}-${index}`}
                item={item}
                index={index}
              />
            ))}
          </div>
          <div className="web-inspiration-action">
            <button className="button button--ghost" type="button" onClick={generate}>
              Neu recherchieren
            </button>
          </div>
        </>
      ) : null}

      {state.phase === "complete" && state.result.status !== "generated" ? (
        <InspirationStatus status={state.result.status} onRetry={generate} />
      ) : null}
    </section>
  );
}

function InspirationCard({
  item,
  index
}: {
  item: WebInspirationItem;
  index: number;
}) {
  const totalMinutes = item.durationMinutes + item.prepMinutes;
  return (
    <article className="inspiration-card">
      <div className="inspiration-card__topline">
        <span>Web-Impuls {String(index + 1).padStart(2, "0")}</span>
        <span>nicht gespeichert</span>
      </div>
      <h3>{item.title}</h3>
      <p className="inspiration-card__teaser">{item.teaser}</p>

      <ul className="metadata-list" aria-label="Eckdaten">
        <li><strong>{formatAge(item.ageMinMonths, item.ageMaxMonths)}</strong> Alter</li>
        <li><strong>{totalMinutes} Min.</strong> insgesamt</li>
        <li><strong>{formatCost(item.estimatedCostEur)}</strong> Kosten</li>
        <li><strong>{SETTING_LABELS[item.setting]}</strong></li>
      </ul>

      <h4>Warum es gerade passt</h4>
      <ul className="reason-list inspiration-reasons">
        {item.fitReasons.map((reason) => <li key={reason}>{reason}</li>)}
      </ul>

      <details className="inspiration-details" open={index === 0}>
        <summary>So geht’s · {item.steps.length} Schritte</summary>
        <ol className="inspiration-steps">
          {item.steps.map((step) => <li key={step.id}>{step.text}</li>)}
        </ol>
        {item.parentPrompts[0] ? (
          <aside className="parent-prompt">
            <span className="parent-prompt__label">
              {item.parentPrompts[0].kind === "say" ? "Sag das" : "Mach das"}
            </span>
            <p>{item.parentPrompts[0].text}</p>
          </aside>
        ) : null}
      </details>

      <div className="inspiration-safety">
        <SafetyPanel
          safety={item.safety}
          headingLevel={3}
          headingId={`web-safety-${index}`}
        />
      </div>

      <div className="materials-line">
        <strong>Ihr braucht:</strong>{" "}
        {item.materialsRequired.length === 0
          ? "nichts extra"
          : item.materialsRequired.map((material) => MATERIAL_LABELS[material]).join(", ")}
      </div>

      <div className="source-block">
        <span>Quellen der Webrecherche</span>
        <ul>
          {item.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.label}
                <span className="sr-only"> (öffnet in neuem Tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function InspirationStatus({
  status,
  onRetry
}: {
  status: Exclude<WebInspirationResult["status"], "generated">;
  onRetry: () => void;
}) {
  const copy = {
    disabled:
      "Die Web-Inspiration ist gerade nicht aktiviert. Die geprüften Ideen oben bleiben vollständig nutzbar.",
    no_safe_match:
      "Für diese Kombination gibt es im geprüften Sicherheitsrahmen noch keine drei Web-Impulse. Wir lockern keine Grenze automatisch.",
    rate_limited:
      "Die Websuche braucht gerade eine Pause. Bitte versuche es in einigen Minuten erneut.",
    unavailable:
      "Die Websuche ist gerade nicht erreichbar. Deine geprüften Offline-Ideen bleiben davon unberührt."
  }[status];

  return (
    <div className="inspiration-status" role="status">
      <p>{copy}</p>
      <button className="button button--ghost" type="button" onClick={onRetry}>
        Noch einmal versuchen
      </button>
    </div>
  );
}

function formatAge(minMonths: number, maxMonths: number): string {
  const minYears = Math.floor(minMonths / 12);
  const maxYears = Math.floor(maxMonths / 12);
  return minYears === maxYears ? `${minYears} Jahre` : `${minYears}–${maxYears} Jahre`;
}

function formatCost(cost: number): string {
  if (cost === 0) return "kostenlos";
  return `ca. ${new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0
  }).format(cost)}`;
}
