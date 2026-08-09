"use client";

import { type FormEvent, useMemo, useRef, useState } from "react";
import {
  AGE_BANDS,
  AGE_BAND_LABELS,
  AVAILABLE_MINUTE_LABELS,
  BUDGET_LIMITS_EUR,
  BUDGET_LIMIT_LABELS,
  CURATED_AVAILABLE_MINUTES,
  CURATED_SETTINGS,
  SETTING_LABELS,
  THEME_LABELS,
  createRecommendationSeed,
  sanitizeRecommendationSearchParams,
} from "@/src/domain";

const CHILD_ENERGY_OPTIONS = [
  { value: "low", label: "Ruhig" },
  { value: "medium", label: "Ausgeglichen" },
  { value: "high", label: "Aktiv" },
] as const;

const CAREGIVER_ENERGY_OPTIONS = [
  { value: "low", label: "Wenig" },
  { value: "medium", label: "Mittel" },
  { value: "high", label: "Viel" },
] as const;

const CONSTRAINT_OPTIONS = [
  { value: "stroller", label: "Kinderwagengeeignet" },
  { value: "low_sensory", label: "Reizarm" },
  { value: "step_free", label: "Stufenlos" },
  { value: "no_car", label: "Ohne Auto" },
  { value: "no_materials", label: "Ohne Material" },
  { value: "low_budget", label: "Bis 5 €" },
] as const;

const THEME_OPTIONS = [
  "nature",
  "movement",
  "creative",
  "learning",
  "mindfulness",
  "social",
] as const;

const REQUIRED_GROUPS = [
  { name: "ageBand", label: "Altersband" },
  { name: "availableMinutes", label: "verfügbare Zeit" },
  { name: "setting", label: "Ort" },
  { name: "maxBudgetEur", label: "Budget" },
  { name: "childEnergy", label: "Energie des Kindes" },
  { name: "caregiverEnergy", label: "deine Energie" },
] as const;

export function ContextForm({ initialQuery = "" }: { initialQuery?: string }) {
  const [errors, setErrors] = useState<string[]>([]);
  const errorRef = useRef<HTMLDivElement>(null);
  const seed = createRecommendationSeed();
  const initialValues = useMemo(
    () => sanitizeRecommendationSearchParams(new URLSearchParams(initialQuery)),
    [initialQuery],
  );

  function validate(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const missing = REQUIRED_GROUPS.filter(({ name }) => !data.get(name));
    if (missing.length === 0) {
      setErrors([]);
      return;
    }

    event.preventDefault();
    setErrors(missing.map(({ label }) => `Bitte wähle ${label} aus.`));
    requestAnimationFrame(() => errorRef.current?.focus());
  }

  return (
    <form className="form-card" action="/ideen" method="get" noValidate onSubmit={validate}>
      <input type="hidden" name="seed" value={seed} />

      <div className="form-card__intro">
        <span className="section-number" aria-hidden="true">01</span>
        <div>
          <p className="eyebrow">Euer Moment, grob umrissen</p>
          <h2>Was passt heute wirklich?</h2>
          <p>Nur Auswahlfelder – keine Namen, keine genaue Adresse und kein Freitext.</p>
        </div>
      </div>

      {errors.length > 0 ? (
        <div ref={errorRef} className="error-summary" role="alert" tabIndex={-1}>
          <h2>Bitte ergänze deine Auswahl.</h2>
          <ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul>
        </div>
      ) : null}

      <section className="form-stage" aria-labelledby="form-stage-rahmen">
        <div className="form-stage__heading">
          <span className="section-number" aria-hidden="true">02</span>
          <h3 id="form-stage-rahmen">Rahmen</h3>
        </div>
        <ChoiceFieldset
          legend="Wie alt ist das Kind?"
          name="ageBand"
          selectedValue={initialValues.get("ageBand")}
          options={AGE_BANDS.map((value) => ({ value, label: AGE_BAND_LABELS[value] }))}
        />
        <ChoiceFieldset
          legend="Wie viel Zeit habt ihr?"
          name="availableMinutes"
          wide
          selectedValue={initialValues.get("availableMinutes")}
          options={CURATED_AVAILABLE_MINUTES.map((value) => ({
            value: String(value),
            label: AVAILABLE_MINUTE_LABELS[value],
          }))}
        />
        <ChoiceFieldset
          legend="Wo soll es stattfinden?"
          name="setting"
          wide
          selectedValue={initialValues.get("setting")}
          options={CURATED_SETTINGS.map((value) => ({ value, label: SETTING_LABELS[value] }))}
        />
        <p className="helper-text">
          Die geprüfte Bibliothek bietet aktuell Ideen für draußen ab 45 Minuten.
        </p>
        <ChoiceFieldset
          legend="Was darf der Moment kosten?"
          name="maxBudgetEur"
          wide
          selectedValue={initialValues.get("maxBudgetEur")}
          options={BUDGET_LIMITS_EUR.map((value) => ({
            value: String(value),
            label: BUDGET_LIMIT_LABELS[value],
          }))}
        />
      </section>

      <section className="form-stage" aria-labelledby="form-stage-energie">
        <div className="form-stage__heading">
          <span className="section-number" aria-hidden="true">03</span>
          <h3 id="form-stage-energie">Energie</h3>
        </div>
        <ChoiceFieldset
          legend="Wie viel Energie hat das Kind gerade?"
          name="childEnergy"
          wide
          selectedValue={initialValues.get("childEnergy")}
          options={CHILD_ENERGY_OPTIONS}
        />
        <ChoiceFieldset
          legend="Wie viel Energie hast du gerade?"
          name="caregiverEnergy"
          wide
          selectedValue={initialValues.get("caregiverEnergy")}
          options={CAREGIVER_ENERGY_OPTIONS}
        />
      </section>

      <section className="form-stage" aria-labelledby="form-stage-wuensche">
        <div className="form-stage__heading">
          <span className="section-number" aria-hidden="true">04</span>
          <h3 id="form-stage-wuensche">Wünsche</h3>
        </div>
        <fieldset className="context-fieldset">
          <legend>
            Worauf habt ihr Lust? <span className="optional-label">Optional</span>
          </legend>
          <div className="choice-grid choice-grid--wide">
            {THEME_OPTIONS.map((value) => {
              const id = `theme-${value}`;
              return (
                <div key={value}>
                  <input
                    className="choice-input"
                    id={id}
                    name="themes"
                    type="checkbox"
                    value={value}
                    defaultChecked={initialValues.getAll("themes").includes(value)}
                  />
                  <label className="choice-label" htmlFor={id}>{THEME_LABELS[value]}</label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="context-fieldset">
          <legend>
            Was soll außerdem passen? <span className="optional-label">Optional</span>
          </legend>
          <div className="choice-grid">
            {CONSTRAINT_OPTIONS.map((option) => {
              const id = `constraint-${option.value}`;
              return (
                <div key={option.value}>
                  <input
                    className="choice-input"
                    id={id}
                    name="constraints"
                    type="checkbox"
                    value={option.value}
                    defaultChecked={initialValues.getAll("constraints").includes(option.value)}
                  />
                  <label className="choice-label" htmlFor={id}>{option.label}</label>
                </div>
              );
            })}
          </div>
        </fieldset>
      </section>

      <div className="sticky-submit">
        <p className="form-submit-note">Zuerst erscheinen sofort die geprüften Offline-Ideen.</p>
        <button className="button button--primary" type="submit">Bis zu 3 Ideen zeigen</button>
      </div>
    </form>
  );
}

type ChoiceOption = Readonly<{ value: string; label: string }>;

function ChoiceFieldset({
  legend,
  name,
  options,
  selectedValue,
  wide = false,
}: {
  legend: string;
  name: string;
  options: readonly ChoiceOption[];
  selectedValue?: string | null;
  wide?: boolean;
}) {
  return (
    <fieldset className="context-fieldset">
      <legend>{legend}</legend>
      <div className={`choice-grid${wide ? " choice-grid--wide" : ""}`}>
        {options.map((option) => {
          const id = `${name}-${option.value}`;
          return (
            <div key={option.value}>
              <input
                className="choice-input"
                id={id}
                name={name}
                type="radio"
                value={option.value}
                defaultChecked={selectedValue === option.value}
              />
              <label className="choice-label" htmlFor={id}>{option.label}</label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
