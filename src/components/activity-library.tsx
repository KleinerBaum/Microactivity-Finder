"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APPROVED_ACTIVITIES, THEME_LABELS, type Activity } from "@/src/domain";
import { ActivityMetadata } from "./activity-metadata";
import { FavoriteButton } from "./favorite-button";

type LibraryFilters = {
  setting: "all" | "indoor" | "outdoor";
  lowPrep: boolean;
  lowEffort: boolean;
  stroller: boolean;
  lowSensory: boolean;
  noMaterials: boolean;
};

const EMPTY_FILTERS: LibraryFilters = {
  setting: "all",
  lowPrep: false,
  lowEffort: false,
  stroller: false,
  lowSensory: false,
  noMaterials: false,
};

export function ActivityLibrary() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<LibraryFilters>(EMPTY_FILTERS);
  const results = useMemo(
    () => APPROVED_ACTIVITIES.filter((activity) => matchesLibrary(activity, query, filters)),
    [query, filters],
  );

  function setBooleanFilter(name: keyof Omit<LibraryFilters, "setting">, value: boolean) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  return (
    <>
      <div className="library-toolbar">
        <div>
          <label className="search-label" htmlFor="library-search">Bibliothek durchsuchen</label>
          <input
            className="search-input"
            id="library-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Titel oder Thema"
          />
        </div>

        <details className="filter-panel">
          <summary>Weitere Filter</summary>
          <div className="filter-groups">
            <fieldset className="filter-fieldset">
              <legend>Ort</legend>
              <div className="choice-grid choice-grid--wide">
                {([
                  ["all", "Egal"],
                  ["indoor", "Drinnen"],
                  ["outdoor", "Draußen"],
                ] as const).map(([value, label]) => (
                  <div key={value}>
                    <input
                      className="choice-input"
                      id={`library-setting-${value}`}
                      name="library-setting"
                      type="radio"
                      checked={filters.setting === value}
                      onChange={() => setFilters((current) => ({ ...current, setting: value }))}
                    />
                    <label className="choice-label" htmlFor={`library-setting-${value}`}>{label}</label>
                  </div>
                ))}
              </div>
            </fieldset>

            <fieldset className="filter-fieldset">
              <legend>Was soll passen?</legend>
              <div className="choice-grid">
                <FilterCheckbox id="low-prep" label="Bis 5 Min. Vorbereitung" checked={filters.lowPrep} onChange={(value) => setBooleanFilter("lowPrep", value)} />
                <FilterCheckbox id="low-effort" label="Wenig Erwachsenenenergie" checked={filters.lowEffort} onChange={(value) => setBooleanFilter("lowEffort", value)} />
                <FilterCheckbox id="stroller" label="Kinderwagengeeignet" checked={filters.stroller} onChange={(value) => setBooleanFilter("stroller", value)} />
                <FilterCheckbox id="low-sensory" label="Reizarm" checked={filters.lowSensory} onChange={(value) => setBooleanFilter("lowSensory", value)} />
                <FilterCheckbox id="no-materials" label="Ohne Material" checked={filters.noMaterials} onChange={(value) => setBooleanFilter("noMaterials", value)} />
              </div>
            </fieldset>
          </div>
        </details>
      </div>

      <p className="result-count" role="status" aria-live="polite">
        {results.length === 1 ? "Eine Idee gefunden" : `${results.length} Ideen gefunden`}
      </p>

      {results.length > 0 ? (
        <section className="activity-grid" aria-label="Aktivitäten">
          {results.map((activity, index) => (
            <LibraryCard key={activity.id} activity={activity} index={index} />
          ))}
        </section>
      ) : (
        <section className="empty-state-card" aria-labelledby="library-empty-title">
          <h2 id="library-empty-title">Dazu gibt es noch keine geprüfte Idee.</h2>
          <p>Ändere die Suche oder setze die Filter zurück. Ungeprüfte Inhalte zeigen wir nicht an.</p>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              setQuery("");
              setFilters(EMPTY_FILTERS);
            }}
          >
            Filter zurücksetzen
          </button>
        </section>
      )}
    </>
  );
}

function LibraryCard({ activity, index }: { activity: Activity; index: number }) {
  const primaryTheme = activity.themes[0]!;
  return (
    <article className="activity-card library-card" data-theme={primaryTheme}>
      <div className="library-card__visual" aria-hidden="true">
        <span>{String(index + 1).padStart(2, "0")}</span>
        <i />
      </div>
      <p className="library-card__theme">{THEME_LABELS[primaryTheme]}</p>
      <h2>{activity.title}</h2>
      <p>{activity.teaser}</p>
      <ActivityMetadata activity={activity} />
      <div className="card-actions">
        <Link
          className="button button--primary"
          href={`/aktivitaet/${encodeURIComponent(activity.id)}`}
          aria-label={`„${activity.title}“ ansehen`}
        >
          Idee ansehen
        </Link>
        <FavoriteButton activityId={activity.id} activityTitle={activity.title} />
      </div>
    </article>
  );
}

function FilterCheckbox({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div>
      <input
        className="choice-input"
        id={`library-${id}`}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <label className="choice-label" htmlFor={`library-${id}`}>{label}</label>
    </div>
  );
}

function matchesLibrary(activity: Activity, query: string, filters: LibraryFilters): boolean {
  const normalizedQuery = query.trim().toLocaleLowerCase("de-DE");
  const localizedThemes = activity.themes.map((theme) => THEME_LABELS[theme]);
  const searchable = `${activity.title} ${activity.teaser} ${localizedThemes.join(" ")}`
    .toLocaleLowerCase("de-DE");
  const settingMatches =
    filters.setting === "all" ||
    activity.setting === "either" ||
    activity.setting === filters.setting;

  return (
    (!normalizedQuery || searchable.includes(normalizedQuery)) &&
    settingMatches &&
    (!filters.lowPrep || activity.prepMinutes <= 5) &&
    (!filters.lowEffort || activity.caregiverEffort === "low") &&
    (!filters.stroller || activity.accessibility.strollerSuitable) &&
    (!filters.lowSensory || activity.accessibility.lowSensory) &&
    (!filters.noMaterials || activity.materialsRequired.length === 0)
  );
}
