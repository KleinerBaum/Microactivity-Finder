"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdaptedPlanSchema,
  MATERIAL_LABELS,
  evaluateHardGates,
  getActivityById,
  recommendationContextSchema,
  type Activity,
  type AdaptedPlan,
  type RecommendationContext,
} from "@/src/domain";
import { downloadActivityCalendarFile } from "@/src/lib/ics";
import { rememberRecentActivity } from "@/src/lib/local-storage";
import { ActivityMetadata } from "./activity-metadata";
import { FavoriteButton } from "./favorite-button";
import { SafetyPanel } from "./safety-panel";

type ExperiencePhase = "preflight" | "playing" | "complete";
type VariantKey = keyof Activity["variants"];

const VARIANT_LABELS: Record<VariantKey, string> = {
  quieter: "Ruhiger",
  moreActive: "Aktiver",
  indoor: "Nach drinnen",
  noMaterials: "Ohne Material",
};

const FEEDBACK_OPTIONS = ["Gut", "Teilweise", "Heute nicht"] as const;
const FEEDBACK_REASONS = [
  "Zu lang",
  "Zu wild",
  "Zu ruhig",
  "Zu viel Vorbereitung",
  "Die Umgebung passte nicht",
  "Heute keine Lust",
] as const;

export function ActivityExperience({
  activityId,
  contextQuery = "",
}: {
  activityId: string;
  contextQuery?: string;
}) {
  const activity = getActivityById(activityId);
  const [phase, setPhase] = useState<ExperiencePhase>("preflight");
  const [stepIndex, setStepIndex] = useState(0);
  const [variantKey, setVariantKey] = useState<VariantKey | null>(null);
  const [adaptedPlan, setAdaptedPlan] = useState<AdaptedPlan | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const activeHeadingRef = useRef<HTMLHeadingElement>(null);
  const recommendationContext = useMemo(
    () => parseRecommendationContext(new URLSearchParams(contextQuery)),
    [contextQuery],
  );
  const canStart = Boolean(
    activity &&
    recommendationContext &&
    evaluateHardGates(activity, recommendationContext).length === 0,
  );

  useEffect(() => {
    if (activity) rememberRecentActivity(activity.id);
  }, [activity]);

  useEffect(() => setHydrated(true), []);

  useEffect(() => {
    activeHeadingRef.current?.focus();
  }, [phase, stepIndex]);

  const plan = useMemo(() => {
    if (!activity) return null;
    if (adaptedPlan && !variantKey) {
      return {
        title: adaptedPlan.title,
        summary: adaptedPlan.summary,
        steps: adaptedPlan.steps.map((step) => step.text),
      };
    }
    if (!variantKey) {
      return {
        title: activity.title,
        summary: activity.teaser,
        steps: activity.steps.map((step) => step.text),
      };
    }
    const variant = activity.variants[variantKey];
    return {
      title: variant.title,
      summary: variant.summary,
      steps: variant.steps.length > 0
        ? variant.steps
        : activity.steps.map((step) => step.text),
    };
  }, [activity, adaptedPlan, variantKey]);

  if (!activity || !plan) {
    return (
      <section className="empty-state-card" aria-labelledby="activity-unavailable-title">
        <p className="eyebrow">Nicht verfügbar</p>
        <h1 id="activity-unavailable-title">Diese Aktivität ist nicht verfügbar.</h1>
        <p>Nur redaktionell freigegebene Ideen können geöffnet werden.</p>
        <a className="button button--primary" href="/bibliothek">Zur Bibliothek</a>
      </section>
    );
  }

  function applyVariant(nextVariant: VariantKey) {
    const isReset = variantKey === nextVariant;
    setVariantKey(isReset ? null : nextVariant);
    setAdaptedPlan(null);
    setStepIndex(0);
    setAnnouncement(
      isReset
        ? "Plan B beendet. Der ursprüngliche Ablauf ist wieder aktiv. Die Sicherheitshinweise bleiben unverändert."
        : `Plan angepasst: ${VARIANT_LABELS[nextVariant].toLocaleLowerCase("de-DE")}. Die Sicherheitshinweise bleiben unverändert.`,
    );
  }

  if (phase === "preflight") {
    return (
      <article data-testid="activity-experience" data-hydrated={hydrated ? "true" : "false"}>
        <p className="eyebrow">Bevor ihr startet</p>
        <h1 ref={activeHeadingRef} tabIndex={-1}>{activity.title}</h1>
        <p className="lede">{activity.teaser}</p>
        <ActivityMetadata activity={activity} />

        <section aria-labelledby="materials-title">
          <h2 id="materials-title">Das braucht ihr</h2>
          {activity.materialsRequired.length > 0 ? (
            <ul>
              {activity.materialsRequired.map((material) => (
                <li key={material}>{MATERIAL_LABELS[material]}</li>
              ))}
            </ul>
          ) : (
            <p>Kein Material nötig.</p>
          )}
        </section>

        <SafetyPanel safety={activity.safety} />

        {canStart && recommendationContext ? (
          <OptionalAdaptation
            activity={activity}
            context={recommendationContext}
            requestedVariant={variantKey}
            onAdapted={(nextPlan) => {
              setAdaptedPlan(nextPlan);
              setAnnouncement("Der Ablauf wurde optional angepasst. Die kuratierte Sicherheit bleibt unverändert.");
            }}
          />
        ) : null}

        <div className="sticky-action-bar">
          <a className="button button--secondary" href="/bibliothek">Noch einmal wählen</a>
          {canStart ? (
            <button
              className="button button--primary"
              type="button"
              disabled={!hydrated}
              onClick={() => {
                setPhase("playing");
                setAnnouncement("Aktivität gestartet. Schritt 1 ist geöffnet.");
              }}
            >
              Aktivität starten
            </button>
          ) : (
            <a
              className="button button--primary"
              href={`/entdecken${contextQuery ? `?${contextQuery}` : ""}`}
            >
              Angaben sicher prüfen
            </a>
          )}
        </div>
        {!canStart ? (
          <p className="status-message" role="status">
            Diese Idee ist hier nur zum Anschauen geöffnet. Vor dem Start prüfen
            wir Alter, Zeit, Ort und alle ausgewählten Ausschlüsse gemeinsam.
          </p>
        ) : null}
        <LiveAnnouncement message={announcement} />
      </article>
    );
  }

  if (phase === "complete") {
    return (
      <article
        className="completion-card"
        data-testid="activity-experience"
        data-hydrated={hydrated ? "true" : "false"}
      >
        <p className="eyebrow">Gemeinsamer Moment</p>
        <h1 ref={activeHeadingRef} tabIndex={-1}>Ihr seid am Ende angekommen.</h1>
        <p className="lede">Es geht nicht um Leistung. Auch ein kurzer gemeinsamer Moment zählt.</p>
        <CompletionFeedback />
        <div className="button-row">
          <FavoriteButton activityId={activity.id} activityTitle={activity.title} />
          <a className="button button--secondary" href="/entdecken">Neue Idee finden</a>
        </div>
        <CalendarExport activity={activity} />
      </article>
    );
  }

  const currentStep = plan.steps[Math.min(stepIndex, plan.steps.length - 1)];
  const currentPrompt = activity.parentPrompts[stepIndex % activity.parentPrompts.length];
  const isLastStep = stepIndex >= plan.steps.length - 1;
  const progress = ((stepIndex + 1) / plan.steps.length) * 100;

  return (
    <article data-testid="activity-experience" data-hydrated={hydrated ? "true" : "false"}>
      <p className="eyebrow">Aktivitätsmodus</p>
      <h1>{plan.title}</h1>
      {variantKey ? <p className="status-message">Plan B: {VARIANT_LABELS[variantKey]}</p> : null}

      <SafetyPanel safety={activity.safety} />

      <p className="progress-label" aria-current="step">
        Schritt {stepIndex + 1} von {plan.steps.length}
      </p>
      <div
        className="progress-track"
        role="progressbar"
        aria-label="Fortschritt"
        aria-valuemin={1}
        aria-valuemax={plan.steps.length}
        aria-valuenow={stepIndex + 1}
      >
        <span style={{ width: `${progress}%` }} />
      </div>

      <section className="step-card" aria-labelledby="current-step-title">
        <h2 id="current-step-title" ref={activeHeadingRef} tabIndex={-1}>
          Schritt {stepIndex + 1}
        </h2>
        <p className="step-text">{currentStep}</p>
        {currentPrompt ? (
          <aside className="parent-prompt" aria-label={`Impuls: ${currentPrompt.kind === "say" ? "Sag das" : "Mach das"}`}>
            <span className="parent-prompt__label">
              {currentPrompt.kind === "say" ? "Sag das" : "Mach das"}
            </span>
            <p>{currentPrompt.text}</p>
          </aside>
        ) : null}
      </section>

      <section className="variant-section" aria-labelledby="variant-title">
        <h2 id="variant-title">Passt es noch nicht?</h2>
        <p>Wähle einen Plan B. Die kuratierten Sicherheitshinweise ändern sich nicht.</p>
        <div className="variant-grid">
          {(Object.keys(VARIANT_LABELS) as VariantKey[]).map((key) => (
            <button
              className="variant-button"
              type="button"
              key={key}
              aria-pressed={variantKey === key}
              onClick={() => applyVariant(key)}
            >
              {VARIANT_LABELS[key]}
            </button>
          ))}
        </div>
      </section>

      {canStart && recommendationContext ? (
        <OptionalAdaptation
          activity={activity}
          context={recommendationContext}
          requestedVariant={variantKey}
          onAdapted={(nextPlan) => {
            setAdaptedPlan(nextPlan);
            setVariantKey(null);
            setStepIndex(0);
            setAnnouncement("Der Ablauf wurde optional angepasst. Die kuratierte Sicherheit bleibt unverändert.");
          }}
        />
      ) : null}

      <div className="sticky-action-bar">
        <button
          className="button button--secondary"
          type="button"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
        >
          Zurück
        </button>
        <button
          className="button button--primary"
          type="button"
          onClick={() => {
            if (isLastStep) {
              setPhase("complete");
              setAnnouncement("Aktivität abgeschlossen.");
            } else {
              setStepIndex((current) => current + 1);
              setAnnouncement(`Schritt ${stepIndex + 2} von ${plan.steps.length} geöffnet.`);
            }
          }}
        >
          {isLastStep ? "Sanft abschließen" : "Weiter"}
        </button>
      </div>
      <LiveAnnouncement message={announcement} />
    </article>
  );
}

function LiveAnnouncement({ message }: { message: string }) {
  return <p className="sr-only" role="status" aria-live="polite">{message}</p>;
}

function CompletionFeedback() {
  const [fit, setFit] = useState<(typeof FEEDBACK_OPTIONS)[number] | null>(null);
  const [reasons, setReasons] = useState<string[]>([]);

  return (
    <section aria-labelledby="feedback-title">
      <h2 id="feedback-title">Wie hat es heute gepasst?</h2>
      <div className="feedback-grid">
        {FEEDBACK_OPTIONS.map((option) => (
          <button
            className="feedback-button"
            type="button"
            key={option}
            aria-pressed={fit === option}
            onClick={() => setFit(option)}
          >
            {option}
          </button>
        ))}
      </div>

      {fit && fit !== "Gut" ? (
        <fieldset className="filter-fieldset variant-section">
          <legend>Was war heute anders? <span className="optional-label">Optional</span></legend>
          <div className="choice-grid">
            {FEEDBACK_REASONS.map((reason) => {
              const id = `feedback-${reason.toLocaleLowerCase("de-DE").replaceAll(" ", "-")}`;
              return (
                <div key={reason}>
                  <input
                    className="choice-input"
                    id={id}
                    type="checkbox"
                    checked={reasons.includes(reason)}
                    onChange={(event) => setReasons((current) =>
                      event.target.checked
                        ? [...current, reason]
                        : current.filter((item) => item !== reason),
                    )}
                  />
                  <label className="choice-label" htmlFor={id}>{reason}</label>
                </div>
              );
            })}
          </div>
          <p className="helper-text">Die Auswahl bleibt nur für diesen Moment im Browser.</p>
        </fieldset>
      ) : null}
      <p className="sr-only" role="status" aria-live="polite">
        {fit ? `Rückmeldung ausgewählt: ${fit}.` : ""}
      </p>
    </section>
  );
}

function CalendarExport({ activity }: { activity: Activity }) {
  const [start, setStart] = useState(defaultLocalDateTime);
  const [status, setStatus] = useState("");

  function download() {
    const date = new Date(start);
    if (Number.isNaN(date.getTime())) {
      setStatus("Bitte wähle einen gültigen Zeitpunkt aus.");
      return;
    }
    downloadActivityCalendarFile(activity, { start: date });
    setStatus("Kalenderdatei wurde erstellt.");
  }

  return (
    <section className="calendar-export" aria-labelledby="calendar-title">
      <h2 id="calendar-title">Für später einplanen</h2>
      <p>Der Zeitpunkt wird nur für die Kalenderdatei verwendet und nicht gespeichert.</p>
      <label htmlFor="calendar-start">Startzeit</label>
      <input
        className="date-time-input"
        id="calendar-start"
        type="datetime-local"
        value={start}
        onChange={(event) => setStart(event.target.value)}
      />
      <div className="button-row">
        <button className="button button--secondary" type="button" onClick={download}>
          Kalenderdatei herunterladen (.ics)
        </button>
      </div>
      <p className="helper-text" role="status" aria-live="polite">{status}</p>
    </section>
  );
}

function defaultLocalDateTime(): string {
  const date = new Date(Date.now() + 60 * 60_000);
  date.setMinutes(Math.ceil(date.getMinutes() / 15) * 15, 0, 0);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseRecommendationContext(
  searchParams: Pick<URLSearchParams, "get" | "getAll">,
): RecommendationContext | null {
  const budgetValue = searchParams.get("maxBudgetEur");
  const parsed = recommendationContextSchema.safeParse({
    schemaVersion: "1.0.0",
    ageBand: searchParams.get("ageBand"),
    availableMinutes: Number(searchParams.get("availableMinutes")),
    setting: searchParams.get("setting"),
    childEnergy: searchParams.get("childEnergy"),
    caregiverEnergy: searchParams.get("caregiverEnergy"),
    ...(budgetValue === null ? {} : { maxBudgetEur: Number(budgetValue) }),
    themes: searchParams.getAll("themes"),
    constraints: searchParams.getAll("constraints"),
    seed: searchParams.get("seed") || "activity-session",
  });
  if (!parsed.success) return null;
  return parsed.data;
}

function OptionalAdaptation({
  activity,
  context,
  requestedVariant,
  onAdapted,
}: {
  activity: Activity;
  context: RecommendationContext;
  requestedVariant: VariantKey | null;
  onAdapted: (plan: AdaptedPlan) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");

  async function adapt() {
    setPending(true);
    setStatus("");
    try {
      const response = await fetch("/api/adapt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          activityId: activity.id,
          ageBand: context.ageBand,
          availableMinutes: context.availableMinutes,
          childEnergy: context.childEnergy,
          caregiverEnergy: context.caregiverEnergy,
          setting: context.setting,
          constraints: context.constraints ?? [],
          availableMaterials: context.availableMaterials ?? null,
          excludedMaterials: context.excludedMaterials ?? [],
          excludedHazards: context.excludedHazards ?? [],
          maxBudgetEur: context.maxBudgetEur ?? null,
          ...(requestedVariant ? { requestedVariant } : {}),
        }),
      });
      const payload: unknown = await response.json();
      if (!payload || typeof payload !== "object" || !("status" in payload)) {
        setStatus("Die Anpassung ist gerade nicht verfügbar. Ihr könnt mit dem geprüften Plan weitermachen.");
        return;
      }
      const result = payload as { status: unknown; plan?: unknown };
      if (result.status === "adapted") {
        const parsedPlan = AdaptedPlanSchema.safeParse(result.plan);
        if (parsedPlan.success) {
          onAdapted(parsedPlan.data);
          setStatus("Ablauf angepasst. Die kuratierten Sicherheitshinweise bleiben unverändert.");
          setConfirming(false);
          return;
        }
      }
      if (result.status === "disabled") {
        setStatus("Die optionale Anpassung ist derzeit ausgeschaltet. Ihr könnt mit dem geprüften Plan weitermachen.");
      } else if (result.status === "rate_limited") {
        setStatus("Die Anpassung braucht gerade eine Pause. Der geprüfte Plan bleibt vollständig nutzbar.");
      } else {
        setStatus("Die Anpassung ist gerade nicht verfügbar. Ihr könnt mit dem geprüften Plan weitermachen.");
      }
    } catch {
      setStatus("Die Anpassung ist gerade nicht verfügbar. Ihr könnt mit dem geprüften Plan weitermachen.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="adaptation-panel" aria-labelledby="adaptation-title">
      <h2 id="adaptation-title">Optional anpassen</h2>
      {!confirming ? (
        <button className="button button--secondary" type="button" onClick={() => setConfirming(true)}>
          Für uns anpassen
        </button>
      ) : (
        <div className="confirmation-panel">
          <p>
            Unser Server prüft dafür Aktivitäts-ID, Altersband, Zeit, Energie,
            Ortseinstellung und ausgewählte Ausschluss-IDs. An OpenAI gehen nur
            der kuratierte Aktivitätsinhalt und die groben Kontextangaben – keine
            Namen, PLZ, genaue Position oder Freitexte.
          </p>
          <div className="button-row button-row--compact">
            <button className="button button--primary" type="button" disabled={pending} onClick={adapt}>
              {pending ? "Wird angepasst …" : "Jetzt optional anpassen"}
            </button>
            <button className="button button--ghost" type="button" disabled={pending} onClick={() => setConfirming(false)}>
              Abbrechen
            </button>
          </div>
        </div>
      )}
      <p className="helper-text" role="status" aria-live="polite">{status}</p>
    </section>
  );
}
