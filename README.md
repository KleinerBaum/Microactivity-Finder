# Miris Mikroabenteuer

Eine ruhige, mobile-first Webapp für erwachsene Eltern und Erziehungsberechtigte mit Kindern von 2 bis 6 Jahren.

> **Ein kleiner gemeinsamer Moment. Passend zu eurem Jetzt.**

Aus einem kurzen Kontext entstehen deterministisch bis zu drei altersgerechte, redaktionell freigegebene Aktivitätsideen. Der kuratierte Kern benötigt weder einen OpenAI API key noch einen externen Service. Die Oberfläche und alle Inhalte des MVP sind Deutsch (`de-DE`).

## Status

- Lokale Neuimplementierung im Zielrepository `KleinerBaum/Microactivity-Finder`.
- Die GitHub-Integration meldete das Repository zu Beginn als öffentlich; die Sichtbarkeit wurde in diesem Auftrag nicht verändert.
- Vinext-Projekt mit lokalem Sites-kompatiblem Build-Pfad, aber **nicht deployed**.
- Es existiert **kein Sites project, kein Sites source repository und keine gespeicherte oder veröffentlichte Sites version**.
- `.openai/hosting.json` enthält deshalb keine erfundene `project_id`; D1 und R2 sind deaktiviert.
- Der öffentliche Streamlit-Vorgänger ist nur eine read-only Quelle am fixierten Commit `c56c8deb4ff152e606f62923403c6cd38082f6ab`.

## Produktgrenzen

- Zielgruppe sind Erwachsene, nicht Kinder als Account-, Eingabe- oder Marketingzielgruppe.
- Der MVP unterstützt ausschließlich die groben Altersbänder 2–3 und 4–6 Jahre.
- Hard Gates für Alter, Zeit, Setting, Accessibility, Ausschlüsse, Editorial Status und Safety werden nie gelockert.
- Wenn keine sichere Idee passt, zeigt die App `NO_SAFE_MATCH` statt auf ungefilterte Inhalte zurückzufallen.
- Keine Accounts, Uploads, D1/R2, OAuth, Live-Events, Weather API oder Third-party Analytics im MVP.
- AI adaptation ist optional, server-only und in dieser Version ausschließlich für lokale Development-/Test-Previews verfügbar. Sie darf kuratierte Safety-Daten nicht ändern.

## Voraussetzungen

- Node.js `24.18.0` oder neuer innerhalb einer unterstützten LTS-Linie
- npm mit Lockfile-Unterstützung

## Lokales Setup

```bash
npm ci
```

Optional eine lokale Environment-Datei anlegen:

```powershell
Copy-Item .env.example .env.local
```

```bash
npm run dev
```

Vinext gibt die lokale URL im Terminal aus. Der kuratierte Kern läuft mit den sicheren Defaults aus `.env.example` ohne API key und ohne externe Requests.

Production Build lokal prüfen:

```bash
npm run build
npm run start
```

`npm run start` ist nur ein lokaler Production-Smoke-Test. Es veröffentlicht nichts.

## Environment variables

| Variable | Default | Zweck |
|---|---|---|
| `DEFAULT_LOCALE` | `de-DE` | Einzige unterstützte MVP-Locale |
| `DEFAULT_TIMEZONE` | `Europe/Berlin` | Default für lokale Zeit- und ICS-Ausgabe |
| `ENABLE_AI_ADAPTATION` | `false` | Schaltet den experimentellen AI-Pfad nur in `development`/`test` frei; Production bleibt code-seitig geschlossen |
| `ENABLE_WEATHER` | `false` | Reserviert; Weather ist im MVP deaktiviert |
| `ENABLE_LIVE_EVENTS` | `false` | Reserviert; Live-Events sind im MVP deaktiviert |
| `OPENAI_API_KEY` | leer | Server-only; nur für ausdrücklich aktivierte AI adaptation |
| `OPENAI_MODEL_ACTIVITY` | `gpt-5.6-terra` | Konfigurierbares Model; vor Aktivierung erneut gegen aktuelle Docs prüfen |
| `OPENAI_REQUEST_TIMEOUT_MS` | `15000` | Timeout für den optionalen Model Request |

Reale Werte gehören ausschließlich in ignorierte lokale Dateien oder später in die Sites Runtime-Konfiguration. Niemals Secrets in Prompts, Client-Bundles, Logs, Fixtures oder `.openai/hosting.json` eintragen.

## Scripts

| Command | Funktion |
|---|---|
| `npm run dev` | Vinext Development Server |
| `npm run build` | Vinext Production Build |
| `npm run start` | lokalen Production Build starten |
| `npm run lint` | ESLint ohne Warnings |
| `npm run typecheck` | TypeScript ohne Emit |
| `npm test` | schnelle Vitest-Suite ohne Contract Tests |
| `npm run test:contract` | Domain-, Content- und Safety-Verträge |
| `npm run test:e2e` | Playwright inklusive Responsive/Accessibility |
| `npm run check:compat` | Vinext Compatibility Scanner |
| `npm run check` | Lint, Typecheck, Unit, Contract und Vinext Compatibility |
| `npm run audit:content` | redaktionellen Content-Audit ausführen |

Vollständiger Handoff-Check:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run test:contract
npm run test:e2e
npm run build
npm run check
```

## Architektur in Kürze

- Vinext App Router, React und TypeScript bilden die Web-Runtime.
- Zod-Schemas und canonical constants sind die einzige Quelle für Domain Contracts.
- Der kuratierte Katalog ist ein versioniertes statisches Artefakt mit Provenance und Editorial Status.
- Recommendation ist eine pure, deterministische Funktion; identischer Context plus Seed ergibt dieselbe Reihenfolge.
- Session Context und Completion Feedback bleiben ephemer. Favorites und zuletzt geöffnete Activity IDs bleiben lokal im Browser. ICS wird clientseitig erzeugt.
- Secrets, Moderation und optionale Model Calls bleiben serverseitig.

Der aktuelle AI-Limiter ist bewusst bounded, aber nur process-local. Er schützt
lokale Previews, ist in einer horizontal skalierten Production Runtime jedoch
kein globales Budget. Deshalb erzwingt die Runtime zusätzlich
`NODE_ENV=development|test`; in Production bleibt AI auch mit Feature Flag und
API key deaktiviert. Eine spätere Freischaltung braucht einen
hosting-spezifischen durable Rate-Limit- und Concurrency-Review.

Der Kern ist „offline-first“ im Sinn von **keiner notwendigen externen API-Verbindung**. Eine garantierte Nutzung ohne initial geladene App-Assets ist nicht zugesagt; dafür wäre ein separat getesteter Service Worker/PWA-Cache erforderlich.

## Content-Quelle

Die 39 `MicroAdventure`-Datensätze stammen ausschließlich aus:

- Repository: `KleinerBaum/Miris-Mikroabenteuer-Guide-2026`
- Commit: `c56c8deb4ff152e606f62923403c6cd38082f6ab`
- Ursprüngliche ID: jeweiliger Source-Slug

Nur Datensätze mit `editorialStatus: "approved"` dürfen empfohlen werden. Sechs inkompatible `ActivityLibraryItem`-Einträge bleiben getrennt und werden nicht stillschweigend in den MVP-Katalog gemischt. Das identifizierbare Kinderfoto aus dem Quellrepository und seine EXIF-Daten werden weder kopiert noch als Referenz verwendet.

## Weiterführende Dokumentation

- [Architecture](docs/architecture.md)
- [Privacy](docs/privacy.md)
- [Safety](docs/safety.md)
- [Content governance](docs/content-governance.md)
- [Verified baseline](docs/baseline.md)
- [ADR: Sites/Vinext](docs/decisions/0001-sites-vinext.md)
