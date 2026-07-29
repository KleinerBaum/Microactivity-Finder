"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AVAILABLE_MINUTE_LABELS,
  ENERGY_LABELS,
  REASON_CODE_LABELS,
  SETTING_LABELS,
  getActivityById,
  recommendationContextSchema,
  recommendActivities,
  type Activity,
  type RecommendationContext,
  type RecommendationMatch,
} from "@/src/domain";
import { ActivityMetadata } from "./activity-metadata";
import { FavoriteButton } from "./favorite-button";
import { WebInspirationPanel } from "./web-inspiration-panel";

export function RecommendationResults() {
  const searchParams = useSearchParams();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const parsedContext = useMemo(() => parseContext(searchParams), [searchParams]);
  const outcome = useMemo(
    () => (parsedContext.success ? recommendActivities(parsedContext.data) : null),
    [parsedContext],
  );

  useEffect(() => {
    headingRef.current?.focus();
  }, [outcome?.status]);

  if (!parsedContext.success || !outcome) {
    return (
      <section className="empty-state-card" aria-labelledby="invalid-context-title">
        <p className="eyebrow">Auswahl unvollständig</p>
        <h1 id="invalid-context-title" ref={headingRef} tabIndex={-1}>
          Wir brauchen noch ein paar Angaben.
        </h1>
        <p>Wähle Alter, Zeit, Ort und beide Energielevel aus, damit alles sicher geprüft werden kann.</p>
        <Link className="button button--primary" href="/entdecken">Angaben ergänzen</Link>
      </section>
    );
  }

  if (outcome.status === "NO_SAFE_MATCH") {
    const adjustment = outcome.suggestedAdjustment;
    const adjustmentHref = adjustment
      ? buildAdjustmentHref(searchParams, adjustment.field, adjustment.value)
      : null;
    return (
      <>
        <section className="empty-state-card" aria-labelledby="no-match-title">
          <p className="eyebrow">Sicherheit vor Auswahl</p>
          <h1 id="no-match-title" ref={headingRef} tabIndex={-1}>
            Gerade passt keine geprüfte Idee aus der Bibliothek zu allen Angaben.
          </h1>
          <p>
            Wir lockern Alter, Sicherheit oder Ausschlüsse nicht automatisch. Du
            entscheidest selbst, ob du eine nicht sicherheitskritische Angabe ändern möchtest.
          </p>
          <div className="button-row">
            {adjustment && adjustmentHref ? (
              <Link className="button button--primary" href={adjustmentHref}>
                {adjustmentButtonLabel(adjustment.field, adjustment.value)}
              </Link>
            ) : null}
            <Link className="button button--secondary" href={`/entdecken?${searchParams.toString()}`}>
              Andere Angaben ändern
            </Link>
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            Keine sichere Übereinstimmung gefunden.
          </p>
        </section>
        <WebInspirationPanel context={parsedContext.data} />
      </>
    );
  }

  const matches = [outcome.primary, ...outcome.alternatives];
  const resolved = matches
    .map((match) => ({ match, activity: getActivityById(match.activityId) }))
    .filter(
      (entry): entry is { match: RecommendationMatch; activity: Activity } =>
        entry.activity !== undefined,
    );

  return (
    <>
      <header className="recommendation-header">
        <div>
          <p className="eyebrow">Passend zu euren Angaben</p>
          <h1 ref={headingRef} tabIndex={-1}>Ideen für euer Jetzt</h1>
          <p className="result-count">
            {resolved.length === 1
              ? "Eine geprüfte Idee gefunden"
              : `${resolved.length} geprüfte Ideen gefunden`}
          </p>
        </div>
        <Link href={`/entdecken?${searchParams.toString()}`}>Angaben ändern</Link>
      </header>

      <p className="sr-only" role="status" aria-live="polite">
        {resolved.length} sichere {resolved.length === 1 ? "Idee" : "Ideen"} gefunden.
      </p>

      <section className="recommendation-list" aria-label="Empfehlungen">
        {resolved.map(({ match, activity }, index) => (
          <RecommendationCard
            key={activity.id}
            activity={activity}
            match={match}
            primary={index === 0}
            contextQuery={searchParams.toString()}
          />
        ))}
      </section>
      <WebInspirationPanel context={parsedContext.data} />
    </>
  );
}

function RecommendationCard({
  activity,
  match,
  primary,
  contextQuery,
}: {
  activity: Activity;
  match: RecommendationMatch;
  primary: boolean;
  contextQuery: string;
}) {
  return (
    <article className={`activity-card${primary ? " activity-card--primary" : ""}`}>
      {primary ? <span className="card-badge">Passt jetzt am besten</span> : null}
      <h2>{activity.title}</h2>
      <p>{activity.teaser}</p>
      <ActivityMetadata activity={activity} />

      {match.reasonCodes.length > 0 ? (
        <>
          <h3 className="metadata-label">Warum passend</h3>
          <ul className="reason-list">
            {match.reasonCodes.map((reasonCode) => (
              <li key={reasonCode}>{REASON_CODE_LABELS[reasonCode]}</li>
            ))}
          </ul>
        </>
      ) : null}

      <div className="card-actions">
        <Link
          className="button button--primary"
          href={`/aktivitaet/${encodeURIComponent(activity.id)}?${contextQuery}`}
          aria-label={`„${activity.title}“ starten`}
        >
          Diese Idee starten
        </Link>
        <FavoriteButton activityId={activity.id} activityTitle={activity.title} />
      </div>
    </article>
  );
}

function parseContext(searchParams: URLSearchParams | ReadonlyURLSearchParamsLike) {
  const budgetValue = searchParams.get("maxBudgetEur");
  const rawContext = {
    schemaVersion: "1.0.0",
    ageBand: searchParams.get("ageBand"),
    availableMinutes: Number(searchParams.get("availableMinutes")),
    setting: searchParams.get("setting"),
    childEnergy: searchParams.get("childEnergy"),
    caregiverEnergy: searchParams.get("caregiverEnergy"),
    ...(budgetValue === null ? {} : { maxBudgetEur: Number(budgetValue) }),
    themes: searchParams.getAll("themes"),
    constraints: searchParams.getAll("constraints"),
    seed: searchParams.get("seed") || new Date().toLocaleDateString("sv-SE"),
  } satisfies Record<string, unknown>;
  return recommendationContextSchema.safeParse(rawContext);
}

type ReadonlyURLSearchParamsLike = Pick<URLSearchParams, "get" | "getAll" | "toString">;

function buildAdjustmentHref(
  current: ReadonlyURLSearchParamsLike,
  field: string,
  value: string | number,
): string {
  const next = new URLSearchParams(current.toString());
  next.set(field, String(value));
  return `/ideen?${next.toString()}`;
}

function adjustmentButtonLabel(
  field: keyof Pick<
    RecommendationContext,
    "availableMinutes" | "setting" | "childEnergy" | "caregiverEnergy"
  >,
  value: string | number,
): string {
  if (field === "availableMinutes") {
    return `${AVAILABLE_MINUTE_LABELS[value as RecommendationContext["availableMinutes"]]} auswählen`;
  }
  if (field === "setting") {
    return `Ort auf „${SETTING_LABELS[value as RecommendationContext["setting"]]}“ ändern`;
  }
  if (field === "childEnergy") {
    return `Kindenergie auf „${ENERGY_LABELS[value as RecommendationContext["childEnergy"]]}“ ändern`;
  }
  return `Deine Energie auf „${ENERGY_LABELS[value as RecommendationContext["caregiverEnergy"]]}“ ändern`;
}
