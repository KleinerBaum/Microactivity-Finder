# Architecture

## Entscheidung

Der MVP ist eine eigenständige ChatGPT-Sites-kompatible Webapp auf Basis des Vinext App Router. Er ist kein Streamlit-Port und kein Apps SDK/MCP-Plugin.

Die im Repository fixierte Toolchain ist:

| Baustein | Version | Rolle |
|---|---:|---|
| Node.js | `>=24.18.0` | lokale Build-Runtime |
| Vinext | `1.0.0-beta.2` | App Router und Sites-kompatibler Build-Pfad |
| React / React DOM | `19.2.7` | UI und Rendering |
| Vite | `8.1.5` | Bundler unter Vinext |
| TypeScript | `7.0.2` | strict Domain- und UI-Typen |
| Zod | `4.4.3` | Runtime-Schemas als Source of Truth |
| OpenAI SDK | `6.48.0` | optionaler serverseitiger AI-Pfad |

Vinext ist Beta-Software. Deshalb bleiben Domain Logic und Content unabhängig vom Framework, und `vinext check`, Production Build sowie Browser-Smoke-Tests sind verpflichtend.

## Verantwortungsgrenzen

```text
Browser
  UI + ephemeral Recommendation Context
  local Favorites / recent Activity IDs
  ephemeral Completion Feedback
  client-side ICS
          |
          v
Pure Domain Layer
  canonical constants + Zod schemas
  hard gates -> deterministic ranking -> reason codes
  curated safety + named variants
          |
          v
Versioned Content
  39 canonical source records
  provenance + editorial status

Optional explicit action only
Browser -> server route -> allowlisted AI DTO -> OpenAI
                       <- schema + safety validation <-
```

### Browser

Der häufigste Flow benötigt keine Texteingabe: grobes Altersband, Zeit, Setting, Kinderenergie, Caregiver Energy und wenige optionale Constraints. Die UI zeigt bis zu drei erklärte Empfehlungen, Activity mode, vier Plan-B-Varianten, sichtbare Safety, lokales Feedback und ICS.

Es gibt keine essential sidebar. Der responsive Vertrag wird bei 360, 768 und 1440 CSS-Pixeln geprüft; Touch Targets sind mindestens 44 × 44 Pixel groß.

### Domain Layer

Canonical constants und Zod-Schemas definieren IDs, Localized Labels und versionierte Contracts. TypeScript-Typen werden daraus abgeleitet. UI, Content Import, Recommendation, Server DTOs und Tests verwenden dieselben Werte.

Recommendation besteht aus zwei klar getrennten Stufen:

1. **Hard Gates:** Alter, verfügbare Zeit, unmögliches Setting, Accessibility, Ausschlüsse, Materials/Allergens, strukturierte Hazards und `editorialStatus`.
2. **Soft Ranking:** Child/Caregiver Energy, Themes, Development Goals, Weather Fit, Budget, Vorbereitung, Sensory Preference und Novelty.

Hard Gates werden nie gelockert. Bei null Kandidaten liefert die Domain `NO_SAFE_MATCH` mit höchstens einer nicht-sicherheitskritischen Präferenz, die der Erwachsene bewusst ändern kann.

### Content

Der Katalog ist ein statisches, schema-validiertes Artefakt. Jeder Eintrag trägt die fixierte Source-Referenz, Source-ID, Editorial Status und strukturierte Safety. Nur `approved` ist runtime-eligible. Die sechs inkompatiblen Library-Einträge bleiben separat deferred.

### Server Boundary

Der kuratierte Kern benötigt keine Server Action. Nur Secrets, Moderation, externe APIs und eine später ausdrücklich aktivierte AI adaptation dürfen serverseitig laufen.

Der AI-Pfad ist durch `ENABLE_AI_ADAPTATION=false` geschlossen und kann in dieser Version nur bei `NODE_ENV=development|test` geöffnet werden. Auch mit vorhandenem API key erfolgt kein Request ohne explizite Nutzeraktion. Der interne Route Request enthält nur Activity ID, grobe Context-Felder und canonical Ausschluss-IDs, nie Namen, PLZ, exact location, Birthdate oder Child Profile. Die Route rekonstruiert daraus den canonical Recommendation Context und prüft sämtliche Hard Gates erneut, bevor Moderation oder Model aufgerufen werden. Der noch kleinere Provider DTO enthält nur kuratierten Activity Content und grobe Alters-/Zeit-/Energie-/Setting-Felder; Ausschluss-IDs werden nicht an OpenAI weitergegeben. Same-origin-, JSON- und 4-KiB-Body-Gates wirken ebenfalls vor dem Handler. Input und Output werden moderiert; Zod, PII- und Domain-Validatoren verhindern neue Alters-, Aufsichts-, Hazard-, Material- oder Ortsbehauptungen. Steps, Parent Prompts, Varianten und Safety werden ausschließlich aus dem kuratierten Plan wieder angehängt; jeder Fehler fällt auf diesen Plan zurück.

Rate Limits, Concurrency, Idempotency und Response Cache sind bounded, aber process-local und resetten bei Cold Starts. Das ist ein lokaler Abuse Guard, kein globales Production-Budget über mehrere Worker. Die Runtime deaktiviert AI deshalb in Production unabhängig vom Flag. Eine Production-Freischaltung darf erst mit einem getesteten durable/shared Primitive und wiederholtem Security Review implementiert werden.

## Local- und Offline-Verhalten

Der Kernpfad ist network-independent, sobald App-Assets und Katalog verfügbar sind:

- lokale Filterung und deterministisches Ranking
- Activity mode und alle vier Varianten
- Safety und Parent Prompts
- Favorites und zuletzt geöffnete Activity IDs im Browser
- Completion Feedback nur im aktuellen UI-/Session-State
- clientseitiger ICS-Download

`ENABLE_AI_ADAPTATION`, `ENABLE_WEATHER` und `ENABLE_LIVE_EVENTS` sind standardmäßig `false`. Tests müssen im deaktivierten Modus null externe Requests nachweisen.

„Offline-first“ ist kein Versprechen eines installierbaren PWA- oder Service-Worker-Caches. Ohne separat implementierten und getesteten Cache benötigt der Browser für den initialen Seiten- und Asset-Load weiterhin die lokale oder gehostete App.

## Storage

- Session Context: nur In-memory und zurücksetzbar.
- Favorites/recent Activity IDs: ausschließlich Browser Storage, maximal 100 IDs je Liste.
- Completion Feedback: ephemer; keine persistente Speicherung im aktuellen MVP.
- ICS: lokal erzeugter Download; keine serverseitige Kopie.
- D1/R2: `null`, nicht Teil des MVP.
- Accounts/Profile: nicht Teil des MVP.

## Sites-Vertrag und aktueller Status

`.openai/hosting.json` enthält derzeit nur:

```json
{
  "d1": null,
  "r2": null
}
```

Die `project_id` fehlt absichtlich. Sie ist opak und darf ausschließlich von einer später ausdrücklich autorisierten Sites-Provisionierung übernommen werden.

Aktueller Status:

- kein Sites project
- kein Sites source repository
- kein Push an ein Sites Remote
- keine gespeicherte Sites version
- kein Deployment und keine Access-Änderung

Die öffentliche Sites-Dokumentation veröffentlicht kein vollständiges Starter-Manifest oder Tar-Layout. Der Connector akzeptiert OpenNext- oder Vinext-Entrypoints, verlangt für eine gespeicherte Version jedoch einen exakt zum gepushten Commit passenden Build. Deshalb wird kein Artifact-Layout geraten und `vinext deploy` nicht verwendet. Ein späterer Hosting-Schritt muss den dann aktuellen Sites-Vertrag erneut prüfen, eine Version zunächst nur speichern und ein Production Deployment separat autorisieren.

## Nicht-Ziele des MVP

- Streamlit Runtime, Session State oder `legacy/v1`
- D1, R2, Uploads, Accounts oder durable Profiles
- Weather/Event APIs, OAuth, Gmail oder Calendar API
- Background Workers, private networks oder externe Datenbanken
- Third-party Analytics
- echte Mehrsprachigkeit
- AI als Recommender oder Safety-Autorität
