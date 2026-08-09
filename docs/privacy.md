# Privacy

## Grundsatz

Miris Mikroabenteuer ist für Erwachsene konzipiert und folgt Data Minimization.
Der deterministische Kern benötigt keine Identität und kein serverseitiges
Profil. Diese Datei beschreibt den verbindlichen Produktvertrag, ersetzt aber
keine rechtliche Prüfung.

## Datenmatrix

| Datenkategorie | Collection | Purpose | Storage | Retention | Deletion |
|---|---|---|---|---|---|
| Recommendation Context: Altersband, Zeit, Setting, Child/Caregiver Energy, optionale Constraints | nur nach Auswahl durch den Erwachsenen | Hard Gates, Ranking und Reason Codes | ephemerer Browser-/Session-State | bis Reset, Reload oder Session-Ende | Context zurücksetzen oder Tab schließen |
| Local Activity State: Favorite IDs und zuletzt geöffnete Activity IDs, maximal 100 je Liste | nach „Merken“ beziehungsweise Öffnen einer Activity | Ideen lokal wiederfinden und lokale Recency abbilden | Browser `localStorage` unter `miris-mikroabenteuer:local-state:v1` | bis zur Löschung durch den Nutzer | In-app „Lokale Daten löschen“ oder Browser-Sitedaten löschen |
| Completion Feedback: `good`, `partial`, `not_today` und optionale feste Reason Chips | optional, sobald der Abschluss-Flow genutzt wird | unmittelbare UI-Rückmeldung | nur ephemerer Component-/Session-State; keine persistente Übertragung | bis Reset, Navigation oder Session-Ende | Reset, Navigation oder Tab schließen |
| ICS-Daten: Activity Title, Start/Ende und Beschreibung | nur beim Export | Kalenderdatei erzeugen | clientseitiger Download; keine App-Kopie | vom Zielgerät/-kalender bestimmt | Datei oder importierten Kalendereintrag lokal löschen |
| Web-Inspiration DTO: grobes Altersband, Zeit, Setting, Child/Caregiver Energy, Budget, feste Theme-/Constraint-IDs; Provider DTO zusätzlich mit zulässigen redaktionellen Blueprint-IDs, Titeln, Teasern, Themes und Schritten | nur nach explizitem Klick und mit serverseitigem Key | drei quellenbasierte Blickwinkel innerhalb bereits geprüfter Grenzen | Request in transit; erfolgreicher Output höchstens zehn Minuten im begrenzten In-process-Cache; OpenAI Request mit `store: false` | App-Cache maximal zehn Minuten oder bis Cold Start; keine Bibliothek, Datenbank oder History | automatisch durch TTL/Cold Start; keine persönliche App-Kopie |
| AI Route DTO: Activity ID, grobes Altersband, Zeit, Energy, Setting und canonical Ausschluss-IDs; Provider DTO zusätzlich mit kuratiertem Activity Content, aber ohne Ausschluss-IDs | nur nach expliziter Aktion im lokalen Preview und aktiviertem Feature | serverseitige Hard-Gate-Prüfung und erlaubte sprachliche/variantenspezifische Anpassung | serverseitig nur in transit; keine App-Datenbank; Provider Request mit unterstützter No-storage-Option | keine App-Retention; mögliche Provider-Sicherheits-/Betriebsaufbewahrung vor Aktivierung vertraglich prüfen | keine App-Kopie; Provider-Rechte richten sich nach dem dann geltenden Vertrag |
| Abuse-Bucket: gekürzter SHA-256-Wert aus einer technischen Anruferkennung | bei Aufruf einer AI-Route | Rate- und Concurrency-Limit | nur flüchtiger In-process-Speicher | maximal zehn Minuten oder bis Cold Start | automatisch durch Zeitfenster/Cold Start |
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

Web-Inspiration und AI adaptation sind nie Voraussetzung für Recommendation,
Bibliothek oder Activity mode. Der kuratierte Kern erzeugt keine externe
Anfrage.

Vor einer Web-Inspiration gelten alle Bedingungen:

1. Der Erwachsene löst die Websuche ausdrücklich aus.
2. `ENABLE_WEB_INSPIRATION=true`, ein serverseitiger API key und ein geprüfter
   owner-only Sites-Ingress sind vorhanden. Ohne diese explizite Aktivierung
   bleibt der Endpunkt funktionslos.
3. Das Request-Schema akzeptiert ausschließlich grobe finite Auswahlwerte und
   keine Namen, PLZ, exact location, Birthdate oder Freitexte.
4. Der Server prüft alle Hard Gates gegen redaktionell freigegebene Blueprints,
   bevor OpenAI aufgerufen wird.
5. Die Websuche ist auf ausgewählte deutschsprachige Familien-, Bildungs-,
   Natur- und Gesundheitsdomains begrenzt.
6. Strukturierte Ausgabe, tatsächlich verwendete, eintragsbezogene Tool-Quellen,
   Moderation sowie PII- und Domain-Postvalidation sind verpflichtend.
7. Der Request verwendet `store: false`; die App speichert kein Profil und
   keinen Verlauf.

Das Model kann nur eine bestehende Blueprint-ID und direkt verwendete Quellen
auswählen. Titel und Kurztext werden ausschließlich aus der redaktionellen
Vorlage übernommen; sämtliche Protected Fields bleiben unverändert.

Die separate AI adaptation ist standardmäßig deaktiviert, auf lokale
Development-/Test-Previews beschränkt und nie Voraussetzung für Recommendation
oder Activity mode.

Vor einem Request gelten alle Bedingungen:

1. Der Erwachsene löst die Anpassung ausdrücklich aus.
2. `NODE_ENV=development|test`, `ENABLE_AI_ADAPTATION=true` und ein serverseitiger API key sind vorhanden.
3. Der Server rekonstruiert den canonical Recommendation Context und bestätigt alle Hard Gates für die Activity erneut.
4. Ein allowlisted DTO entfernt Namen, PLZ, exact location, Birthdate und unrelated criteria.
5. Input-/Output-Moderation, Timeout, serverinterner Request Fingerprint, Structured Output sowie PII-/Domain-Postvalidation sind aktiv.
6. Der Request verwendet die aktuell unterstützte No-storage-Konfiguration.
7. Die validierte Antwort wird nicht als Profil oder History gespeichert.

Clientseitige Personalisierung darf erst nach der serverseitigen Validierung erfolgen. Prompts, Model Responses und unbearbeitete Provider-Fehler dürfen nicht geloggt oder an den Browser weitergegeben werden.

Der Web-Rate-/Concurrency-Guard zählt auch Cache-Hits, ist aber bounded und
process-local. Er ist kein verteilter globaler Kostenschutz und setzt sich bei
Cold Starts zurück. Die Detailseiten-Adaptation bleibt in Production gesperrt.

## Deaktivierte Integrationen

Weather, Live Events, Accounts, D1/R2, Uploads, Google Calendar/Gmail und OAuth sind nicht Teil des MVP. Die Environment Flags bleiben `false`. Eine spätere Aktivierung benötigt eine eigene Purpose-/Consent-Entscheidung, aktualisierte Datenmatrix, Retention, Export/Löschung sowie Security- und Sites-Compatibility-Review.

## Hosting-Caveat

Vor einer Nutzung außerhalb des privaten Workspace müssen Owner/Controller,
Rechtsgrundlage, Kontaktweg, Platform Logging, Retention, Löschprozess und
Data/Inference Residency rechtlich geprüft und in einer vollständigen
Privacy Notice veröffentlicht werden.
