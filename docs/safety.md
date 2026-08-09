# Safety

## Ziel und Grenze

Die App unterstützt erwachsene Eltern und Erziehungsberechtigte bei gemeinsamen Aktivitäten mit Kindern von 2 bis 6 Jahren. Sie ist nicht kindgerichtet und ersetzt keine individuelle medizinische, entwicklungsbezogene, pädagogische oder lokale Gefahrenbeurteilung.

Der Erwachsene prüft vor Ort Wetter, Umgebung, Materialzustand, Allergien, Fähigkeiten und Tagesform des Kindes. Bei Unsicherheit wird die Aktivität nicht begonnen oder sofort beendet.

## Canonical Safety Contract

Jede runtime-eligible Activity benötigt:

- `ageMinMonths` und `ageMaxMonths`
- `safety.level`: `low`, `medium` oder `elevated`
- genau eine Supervision: `within_hearing`, `within_reach` oder `continuous_active`
- strukturierte Hazards
- mindestens eine konkrete Mitigation für jeden Hazard
- klare Stop Conditions
- `editorialStatus: "approved"`

Canonical Hazard IDs umfassen:

```text
choking, water, traffic, height, animals, allergens, weather_exposure,
tools, fire, chemicals, falls_slips, sharp_objects,
hygiene_biohazard, sensory_overload
```

Die Code-Konstanten und Zod-Schemas sind die technische Source of Truth. Content mit unbekannten Safety IDs ist ungültig.

## Supervision

| Level | Erwartung |
|---|---|
| `within_hearing` | Der Erwachsene bleibt aufmerksam in Hörweite und kann unmittelbar reagieren. |
| `within_reach` | Der Erwachsene bleibt so nah, dass er ohne Verzögerung eingreifen kann. |
| `continuous_active` | Durchgehende aktive Aufsicht ohne Ablenkung; Blick und Aufmerksamkeit bleiben bei Kind und Hazard. |

`medium` und `elevated` zeigen vor „Starten“ und im Activity mode einen deutlich sichtbaren Hinweis auf aktive Erwachsenenaufsicht. Safety ist nie nur durch Farbe codiert und nie hinter einem Accordion verborgen.

## Recommendation Policy

Safety wirkt vor Ranking als Hard Gate. Der Recommender darf niemals:

- Altersgrenzen lockern
- eine Activity mit `pending` oder `rejected` empfehlen
- ausgeschlossene Hazards, Materials oder Allergens ignorieren
- Accessibility- oder Setting-Konflikte überstimmen
- bei null Treffern den ungefilterten Katalog wiederherstellen

Bei null sicheren Treffern lautet das Ergebnis `NO_SAFE_MATCH`. Angeboten werden darf höchstens die bewusste Änderung einer nicht-sicherheitskritischen Präferenz, zum Beispiel Theme oder verfügbare Dauer. Hazard-, Alters- und Supervision-Anforderungen sind nicht verhandelbar.

## Darstellung und Activity mode

Vor dem Start sind mindestens sichtbar:

- Altersband und Setting
- benötigte Supervision
- Hazards und konkrete Mitigations
- Stop Conditions
- erforderliche Materials und bekannte Allergy-Hinweise

Im Activity mode bleiben Supervision und Stop Conditions erreichbar und bei erhöhtem Risiko persistent sichtbar. Varianten mit unveränderten Constraints sind explizit als `safety_invariant` markiert. Die Varianten `indoor` und `noMaterials` erhalten eigene Constraint-Overrides und werden vor Aktivierung erneut gegen die aktuellen Hard Gates geprüft; bei Konflikt bleiben sie ausgeschaltet. Keine Variante darf eine neue ungeprüfte Gefahr einführen.

## AI Boundary

Das Model ist weder Hard-Gate- noch Safety-Autorität. Die optionale Websuche
darf nach explizitem Opt-in nur drei bereits geeignete redaktionelle Blueprints
und direkt verwendete Quellen auswählen. Titel und Kurztext werden immer aus
der redaktionellen Vorlage übernommen. Die separate lokale Detailseiten-
Adaptation darf nur eine bereits freigegebene Variante einer Activity wählen.

Unveränderlich sind:

- Alter und Dauer-Gates
- `safety.level`
- Supervision
- Hazards
- Mitigations
- Stop Conditions

Ebenfalls unverändert bleiben Materialien, Schritte und Parent Prompts. Jede
Web-Antwort wird strukturell validiert, moderiert und anschließend ausschließlich
mit Protected Fields aus dem redaktionellen Blueprint vervollständigt. Jede
nicht-kanonische Wortwahl, ungültige ID, fehlende direkt verwendete Quelle oder
technische Fehler liefern kein generiertes Ergebnis.

## Stop- und Incident-Verhalten

Die Aktivität wird sofort beendet bei einer definierten Stop Condition, sichtbarer Überforderung, Schmerz, Atem-/Allergy-Symptomen, gefährlicher Wetteränderung, unkontrollierbarem Traffic/Water/Animal Hazard oder wenn die notwendige Aufsicht nicht möglich ist.

In akuten Situationen gelten lokale Emergency Services und fachliche Hilfe; die App bietet keine Notfallberatung. Der MVP sendet keine Incident Reports. Ein späterer datensparsamer Report dürfte höchstens Timestamp, festen Reason Code und Plan Hash enthalten, nie Namen, Freitext oder genaue Position.

## Editorial Safety Review

Vor `approved` prüft ein benannter erwachsener Reviewer mindestens:

1. konservative Altersgrenzen in Monaten
2. passende Supervision für jeden Schritt und jede Variante
3. vollständige Hazards, Mitigations und Stop Conditions
4. Choking/Water/Traffic/Height/Allergen/Tool-/Weather-Risiken
5. Sensory Load und Accessibility
6. klare, nicht beschönigende deutsche Copy
7. keine Diagnose-, Therapie- oder Entwicklungsversprechen

Details und Statuswechsel stehen in [Content governance](content-governance.md).
