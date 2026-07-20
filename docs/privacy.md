# Privacy

## Grundsatz

Miris Mikroabenteuer ist für Erwachsene konzipiert und folgt Data Minimization. Der deterministische MVP benötigt keine Identität und kein serverseitiges Profil. Stand dieser Dokumentation ist die App nicht deployed; es findet daher keine Production-Erhebung durch diese Implementierung statt.

Diese Datei beschreibt den verbindlichen Produktvertrag, ersetzt aber keine rechtliche Prüfung vor einer späteren Veröffentlichung.

## Datenmatrix

| Datenkategorie | Collection | Purpose | Storage | Retention | Deletion |
|---|---|---|---|---|---|
| Recommendation Context: Altersband, Zeit, Setting, Child/Caregiver Energy, optionale Constraints | nur nach Auswahl durch den Erwachsenen | Hard Gates, Ranking und Reason Codes | ephemerer Browser-/Session-State | bis Reset, Reload oder Session-Ende | Context zurücksetzen oder Tab schließen |
| Local Activity State: Favorite IDs und zuletzt geöffnete Activity IDs, maximal 100 je Liste | nach „Merken“ beziehungsweise Öffnen einer Activity | Ideen lokal wiederfinden und lokale Recency abbilden | Browser `localStorage` unter `miris-mikroabenteuer:local-state:v1` | bis zur Löschung durch den Nutzer | In-app „Lokale Daten löschen“ oder Browser-Sitedaten löschen |
| Completion Feedback: `good`, `partial`, `not_today` und optionale feste Reason Chips | optional, sobald der Abschluss-Flow genutzt wird | unmittelbare UI-Rückmeldung | nur ephemerer Component-/Session-State; keine persistente Übertragung | bis Reset, Navigation oder Session-Ende | Reset, Navigation oder Tab schließen |
| ICS-Daten: Activity Title, Start/Ende und Beschreibung | nur beim Export | Kalenderdatei erzeugen | clientseitiger Download; keine App-Kopie | vom Zielgerät/-kalender bestimmt | Datei oder importierten Kalendereintrag lokal löschen |
| AI Route DTO: Activity ID, grobes Altersband, Zeit, Energy, Setting und canonical Ausschluss-IDs; Provider DTO zusätzlich mit kuratiertem Activity Content, aber ohne Ausschluss-IDs | nur nach expliziter Aktion im lokalen Preview und aktiviertem Feature | serverseitige Hard-Gate-Prüfung und erlaubte sprachliche/variantenspezifische Anpassung | serverseitig nur in transit; keine App-Datenbank; Provider Request mit unterstützter No-storage-Option | keine App-Retention; mögliche Provider-Sicherheits-/Betriebsaufbewahrung vor Aktivierung vertraglich prüfen | keine App-Kopie; Provider-Rechte richten sich nach dem dann geltenden Vertrag |
| Runtime-/Security-Logs | keine Application Analytics; minimale technische Fehlerdaten nur falls erforderlich | Betrieb und Abuse/Security | spätere Sites Runtime | vor Deployment festlegen und dokumentieren; keine sensiblen Payloads | nach Plattform-/Workspace-Prozess |
| Environment Secrets | nicht durch Nutzer erhoben | optionaler serverseitiger Servicezugriff | `.env.local` oder spätere Sites Runtime-Konfiguration | bis Rotation/Entfernung | lokal löschen bzw. in Sites Settings entfernen und rotieren |

## Nicht erhobene Daten

Der MVP fragt nicht nach und speichert nicht:

- Namen von Kind oder erwachsener Person
- exact Birthdate
- Foto, Video, Audio oder biometrische Daten
- Gesundheits-, Diagnose-, Therapie- oder Special-needs-Profile
- precise address, PLZ, exact location oder Location History
- Schule, Kita, Verein oder offene Child Profiles
- Freitexttagebuch
- Kontakte, Email oder Account Identity
- Advertising IDs oder Third-party Analytics IDs

Das identifizierbare Kinderfoto aus dem Quellrepository und seine EXIF-Metadaten werden weder kopiert noch verarbeitet.

## Browser Storage

Favorite IDs und zuletzt geöffnete Activity IDs werden nur auf dem aktuellen Gerät gespeichert und nicht mit einem Account synchronisiert. Die App bietet dafür „Lokale Daten löschen“; zusätzlich entfernt das Löschen der Browser-Sitedaten alle lokalen Werte. Completion Feedback wird nicht in `localStorage` geschrieben.

Keine sensiblen Daten gehören in URL Query Strings, Browser Storage, Error Reports oder Test Fixtures.

## AI Boundary

AI adaptation ist standardmäßig deaktiviert, in dieser Version auf lokale Development-/Test-Previews beschränkt und nie Voraussetzung für Recommendation oder Activity mode.

Vor einem Request gelten alle Bedingungen:

1. Der Erwachsene löst die Anpassung ausdrücklich aus.
2. `NODE_ENV=development|test`, `ENABLE_AI_ADAPTATION=true` und ein serverseitiger API key sind vorhanden.
3. Der Server rekonstruiert den canonical Recommendation Context und bestätigt alle Hard Gates für die Activity erneut.
4. Ein allowlisted DTO entfernt Namen, PLZ, exact location, Birthdate und unrelated criteria.
5. Input-/Output-Moderation, Timeout, serverinterner Request Fingerprint, Structured Output sowie PII-/Domain-Postvalidation sind aktiv.
6. Der Request verwendet die aktuell unterstützte No-storage-Konfiguration.
7. Die validierte Antwort wird nicht als Profil oder History gespeichert.

Clientseitige Personalisierung darf erst nach der serverseitigen Validierung erfolgen. Prompts, Model Responses und unbearbeitete Provider-Fehler dürfen nicht geloggt oder an den Browser weitergegeben werden.

Der vorhandene Rate-/Concurrency-Guard ist bounded und process-local. Er ist
kein verteilter Production-Schutz und setzt sich bei Cold Starts zurück. Die
Runtime sperrt AI deshalb in Production auch bei gesetztem Feature Flag. Eine
spätere Freischaltung benötigt einen hosting-spezifischen durable Limiter und
erneuten Privacy-/Security-Review.

## Deaktivierte Integrationen

Weather, Live Events, Accounts, D1/R2, Uploads, Google Calendar/Gmail und OAuth sind nicht Teil des MVP. Die Environment Flags bleiben `false`. Eine spätere Aktivierung benötigt eine eigene Purpose-/Consent-Entscheidung, aktualisierte Datenmatrix, Retention, Export/Löschung sowie Security- und Sites-Compatibility-Review.

## Hosting-Caveat

Die App ist nicht deployed. Vor einem späteren Sites Deployment müssen Owner/Controller, Rechtsgrundlage, Kontaktweg, Platform Logging, Retention, Löschprozess, Audience und fehlende Data/Inference Residency geprüft und in einer nutzerseitigen Privacy Notice veröffentlicht werden.
