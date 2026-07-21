"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  AGE_BANDS,
  AGE_BAND_LABELS,
  AVAILABLE_MINUTES,
  AVAILABLE_MINUTE_LABELS,
  SETTINGS,
  SETTING_LABELS,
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

const REQUIRED_GROUPS = [
  { name: "ageBand", label: "Altersband" },
  { name: "availableMinutes", label: "verfügbare Zeit" },
  { name: "setting", label: "Ort" },
  { name: "childEnergy", label: "Energie des Kindes" },
  { name: "caregiverEnergy", label: "deine Energie" },
] as const;

export function ContextForm({ initialQuery = "" }: { initialQuery?: string }) {
  const [errors, setErrors] = useState<string[]>([]);
  const errorRef = useRef<HTMLDivElement>(null);
  const seed = new Date().toLocaleDateString("sv-SE");
  const initialValues = useMemo(() => new URLSearchParams(initialQuery), [initialQuery]);

  useEffect(() => {
    if (errors.length > 0) {
      errorRef.current?.focus();
    }
  }, [errors]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const missing = REQUIRED_GROUPS.filter(({ name }) => !data.get(name));
    if (missing.length === 0) {
      setErrors([]);
      return;
    }

    event.preventDefault();
    setErrors(missing.map(({ label }) => `Bitte wähle ${label} aus.`));
  }

  return (
    <form className="form-card" action="/ideen" method="get" noValidate onSubmit={validate}>
      <input type="hidden" name="seed" value={seed} />

      {errors.length > 0 ? (
        <div ref={errorRef} className="error-summary" role="alert" tabIndex={-1}>
          <h2>Bitte ergänze deine Auswahl.</h2>
          <ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul>
        </div>
      ) : null}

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
        options={AVAILABLE_MINUTES.map((value) => ({
          value: String(value),
          label: AVAILABLE_MINUTE_LABELS[value],
        }))}
      />
      <ChoiceFieldset
        legend="Wo soll es stattfinden?"
        name="setting"
        wide
        selectedValue={initialValues.get("setting")}
        options={SETTINGS.map((value) => ({ value, label: SETTING_LABELS[value] }))}
      />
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

      <div className="sticky-submit">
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
