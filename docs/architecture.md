# Architecture

## Entscheidung

Der MVP ist eine eigenständige ChatGPT-Sites-kompatible Webapp auf Basis des Vinext App Router. Er ist kein Streamlit-Port und kein Apps SDK/MCP-Plugin.

Die im Repository fixierte Toolchain ist:

| Baustein | Version | Rolle |
|---|---:|---|
| Node.js | `>=24.18.0` | lokale Build-Runtime |
| Vinext | `1.0.0-beta.2` | App Router und Sites-kompatibler Build-Pfad |
| React / React DOM | `19.2.8` | UI und Rendering |
| Vite | `8.1.5` | Bundler unter Vinext |
| TypeScript | `6.0.3` | strict Domain- und UI-Typen |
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
Browser -> /api/inspire -> finite context + eligible blueprint IDs -> OpenAI web_search
                      <- structured wording + sources <-
                      <- immutable editorial age, steps and safety reattached <-
```

### Browser

Der häufigste Flow benötigt keine Texteingabe: grobes Altersband, Zeit, Setting,
Budget, Kinderenergie, Caregiver Energy, optionale Themes und wenige feste
Constraints. Die UI zeigt bis zu drei erklärte Empfehlungen, Activity mode,
vier Plan-B-Varianten, sichtbare Safety, lokales Feedback und ICS.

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

Der kuratierte Kern benötigt keine Server Action. Nur Secrets, Moderation und
der ausdrücklich ausgelöste Webpfad laufen serverseitig.

`/api/inspire` akzeptiert ausschließlich einen Same-origin-JSON-Request bis
4 KiB. Sein striktes Zod-DTO enthält nur endliche grobe Auswahlwerte; Freitext
und zusätzliche Felder werden abgewiesen. Die Runtime baut daraus den canonical
Recommendation Context und hard-gatet neun separate, redaktionell geprüfte
Blueprints. Erst wenn mindestens drei passen, erhält OpenAI die groben Werte
sowie IDs, Titel, Teaser, Themes und Schritte der erlaubten Vorlagen.

Die Responses API nutzt `web_search` mit erlaubter Domainliste,
`tool_choice: required`, maximal drei Tool Calls, `store: false` und
strukturierte Ausgabe. Das Model darf exakt drei IDs, Titel, Kurztexte und
Quellen zurückgeben. Quellen müssen aus dem tatsächlichen Web-Tool-Aufruf
stammen und auf einer erlaubten HTTPS-Domain liegen. Output-Moderation,
PII-/Domain-Validatoren und das öffentliche Result-Schema wirken vor der
Antwort. Alter, Dauer, Setting, Kosten, Materialien, Schritte, Parent Prompts,
Aufsicht, Hazards, Mitigations und Stop Conditions werden ausschließlich aus
den Blueprints serverseitig wieder angehängt.

Rate Limits, Concurrency, In-flight-Deduplizierung und Response Cache sind
bounded, aber process-local und resetten bei Cold Starts. Das ist ein
Abuse-/Kostenschutz pro Runtime-Instanz, kein globales Production-Budget über
mehrere Worker. Die ältere Detailseiten-Adaptation bleibt davon getrennt und
in Production deaktiviert.

## Local- und Offline-Verhalten

Der Kernpfad ist network-independent, sobald App-Assets und Katalog verfügbar sind:

- lokale Filterung und deterministisches Ranking
- Activity mode und alle vier Varianten
- Safety und Parent Prompts
- Favorites und zuletzt geöffnete Activity IDs im Browser
- Completion Feedback nur im aktuellen UI-/Session-State
- clientseitiger ICS-Download

`ENABLE_AI_ADAPTATION`, `ENABLE_WEATHER` und `ENABLE_LIVE_EVENTS` sind
standardmäßig `false`. Web-Inspiration erfolgt nur nach einem eigenen Button
und nur mit serverseitigem Key. Tests weisen für den gesamten kuratierten Flow
null API- oder externe Requests nach.

„Offline-first“ ist kein Versprechen eines installierbaren PWA- oder Service-Worker-Caches. Ohne separat implementierten und getesteten Cache benötigt der Browser für den initialen Seiten- und Asset-Load weiterhin die lokale oder gehostete App.

## Storage

- Session Context: nur In-memory und zurücksetzbar.
- Favorites/recent Activity IDs: ausschließlich Browser Storage, maximal 100 IDs je Liste.
- Completion Feedback: ephemer; keine persistente Speicherung im aktuellen MVP.
- ICS: lokal erzeugter Download; keine serverseitige Kopie.
- Web-Inspiration: erfolgreicher Output höchstens zehn Minuten in einem
  flüchtigen, begrenzten In-process-Cache; keine Datenbank oder Bibliothek.
- Abuse Guard: gekürzter Hash eines technischen Caller Buckets höchstens im
  zehnminütigen In-process-Zeitfenster.
- D1/R2: `null`, nicht Teil des MVP.
- Accounts/Profile: nicht Teil des MVP.

## Sites-Vertrag

`.openai/hosting.json` enthält die von Sites gelieferte opake `project_id`:

```json
{
  "project_id": "<opaque Sites project id>",
  "d1": null,
  "r2": null
}
```

IDs, Repository-Credentials, Version IDs und Deployment IDs werden unverändert
aus Sites-Antworten übernommen und nie hergeleitet. D1 und R2 bleiben
deaktiviert.

Eine Release-Version wird erst nach vollständiger lokaler Validierung
gespeichert. Der Quellstand wird als eigener Commit an das gebundene
Sites-Repository gepusht; `commit_sha` bezeichnet exakt diesen Stand. Danach
wird die Version gespeichert und ausschließlich über den privaten,
owner-only-geprüften Deployment-Pfad veröffentlicht. Secrets liegen nur in der
Sites Runtime-Konfiguration und nie in Git oder `.openai/hosting.json`.

## Nicht-Ziele des MVP

- Streamlit Runtime, Session State oder `legacy/v1`
- D1, R2, Uploads, Accounts oder durable Profiles
- Weather/Event APIs, OAuth, Gmail oder Calendar API
- Background Workers, private networks oder externe Datenbanken
- Third-party Analytics
- echte Mehrsprachigkeit
- AI als Recommender oder Safety-Autorität
