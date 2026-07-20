# Content governance

## Autoritative Quelle

Der MVP übernimmt redaktionelle Konzepte ausschließlich read-only aus:

| Feld | Wert |
|---|---|
| Repository | `KleinerBaum/Miris-Mikroabenteuer-Guide-2026` |
| Commit | `c56c8deb4ff152e606f62923403c6cd38082f6ab` |
| Canonical Source | `src/mikroabenteuer/data_seed.py` |
| Canonical Kandidaten | 39 `MicroAdventure`-Records in Source-Reihenfolge |

Der Quell-Commit bleibt fixiert. Kein Source Branch, offener PR oder späterer Upstream-Stand wird stillschweigend eingemischt.

Sechs `ActivityLibraryItem`-Einträge verwenden ein inkompatibles Modell und bleiben separat deferred:

```text
indoor-shadow-theater
park-nature-bingo
kitchen-senses-lab
mini-bike-loop
rainy-window-art
market-math-hunt
```

Sie werden erst nach einem eigenen Editorial Review und einer expliziten Schema-Migration Teil eines späteren Katalogs.

## Provenance Contract

Jeder canonical Activity Record trägt:

```json
{
  "kind": "curated",
  "sourceRepo": "KleinerBaum/Miris-Mikroabenteuer-Guide-2026",
  "sourceCommit": "c56c8deb4ff152e606f62923403c6cd38082f6ab",
  "sourceId": "<original-slug>",
  "editorialStatus": "pending"
}
```

`reviewedAt` wird nur bei einer tatsächlichen Editorial Entscheidung gesetzt. Der Migration Report dokumentiert Source Blob Hashes, Counts, Status je Record, Issues, Inferences und lossy Felder. Provenance ist ein Herkunftsnachweis, keine automatische Lizenzfreigabe; Nutzungsrechte müssen durch den Repository Owner geklärt sein.

## Editorial Status

| Status | Bedeutung | Runtime |
|---|---|---|
| `pending` | migriert, aber fachlich/Safety nicht vollständig freigegeben | nie empfehlen |
| `approved` | Schema, Sprache, Safety, Accessibility und Provenance geprüft | darf durch Hard Gates laufen |
| `rejected` | nicht vertretbar, unvollständig oder außerhalb des MVP | nie empfehlen |

Nur `approved` ist eligible. UI, Recommendation, Export und Tests dürfen diesen Filter nicht umgehen.

## Workflow

1. **Extract:** Records aus dem fixierten Commit in Source-Reihenfolge erfassen; Source-Slug unverändert als `sourceId` erhalten.
2. **Normalize:** In den versionierten Zod Contract überführen. Dezimaljahre konservativ auf volle Monate aufrunden; alle Inferences dokumentieren.
3. **Schema check:** Required Fields, Canonical IDs, vier Varianten, Steps und Parent Prompts validieren.
4. **Safety review:** Alter, Supervision, Hazards, je Hazard konkrete Mitigation und Stop Conditions für Hauptpfad und Varianten prüfen.
5. **Editorial review:** Erwachsenenorientierte, klare deutsche Sprache; keine Leistungs-, Schuld-, Diagnose- oder Therapieclaims.
6. **Accessibility review:** Stroller/Step-free/Low-sensory-Angaben nur setzen, wenn sie fachlich begründbar sind; Unknowns nicht als positiv darstellen.
7. **Decision:** Benannter Reviewer setzt `approved` oder `rejected` und `reviewedAt`; offene Records bleiben `pending`.
8. **Automated gates:** Content Audit, Contract Tests, `NO_SAFE_MATCH`-Regression und Provenance Counts müssen bestehen.
9. **Reviewable diff:** Content-Änderungen bleiben getrennt von Framework-, AI- oder Deployment-Änderungen.

## Schreibregeln

- Copy richtet sich an Erwachsene; ein Kind wird nie zur Dateneingabe oder alleinigen Nutzung aufgefordert.
- Nur `de-DE` im MVP. Übersetzungen erfordern einen vollständigen Locale-, Safety- und Test-Pass.
- Keine Namen aus dem Vorgänger; insbesondere `Carla` wird neutral als Kind/erwachsene Begleitperson formuliert.
- Keine personenbezogenen Beispiele, privaten Adressen oder genauen Standorte.
- Keine Child Photos oder EXIF-Metadaten. `20251219_155329.jpg` darf weder kopiert noch als Designreferenz verwendet werden.
- Düsseldorf/Volksgarten ist höchstens ein versioniertes Content Pack, niemals globaler Ranking-Bonus.
- Ein sichtbares Kriterium muss ein Hard Gate, Soft Score oder erklärten Reason Code verändern; andernfalls gehört es nicht in die UI.
- AI darf keine neue canonical Activity erstellen oder bestehenden Content automatisch auf `approved` setzen.

## Safety- und Qualitätscheckliste

Ein Record kann nur freigegeben werden, wenn alle Punkte erfüllt sind:

- grobes MVP-Altersband und konkrete Monatsgrenzen stimmen überein
- Dauer und Preparation sind realistisch
- Setting, Materials, Cost und Energy sind nachvollziehbar
- jeder Hazard ist strukturiert und besitzt eine konkrete Mitigation
- Stop Conditions sind beobachtbar und handlungsorientiert
- Supervision passt zu jedem Schritt und jeder Variante
- alle vier Varianten bleiben innerhalb derselben Safety-Grenzen
- Parent Prompts sind kurz, respektvoll und nicht manipulativ
- keine medizinischen, diagnostischen oder garantierten Development Claims
- Provenance ist vollständig; alle Inferences stehen im Migration Report

## Change Control und Rollback

- Schema-Änderungen erhöhen `schemaVersion` und benötigen Migration plus Contract Tests.
- Eine inhaltliche Änderung behält `sourceId` und dokumentiert den Editorial Grund im Diff/Report.
- Safety-Verschärfungen sind sofort zulässig; Lockerungen benötigen erneuten vollständigen Review.
- Bei einem Safety-Befund wechselt der Record unmittelbar auf `pending` oder `rejected` und ist damit nicht mehr recommendable.
- Rollback erfolgt über den letzten geprüften Git Commit; Katalog, Tests und Source Provenance bleiben gemeinsam versioniert.

## Spätere externe Inhalte

Weather und Events sind keine canonical Activities. Spätere Event-Ergebnisse brauchen Official Source URL, Publisher, Retrieval Time, Event Time, Location Label, Cost/Accessibility Status und Verification Notice. Sie werden nach dem Outbound Result erneut deterministisch gegen Alter, Zeit, Budget, Radius, Setting und Safety gefiltert und nie ungeprüft in den kuratierten Katalog geschrieben.
