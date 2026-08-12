# OpenAI Sites: 522-Eskalation – 10. August 2026

**Status:** bereit zur Weitergabe an OpenAI Sites Support
**Durchgeführt:** rein lesende Diagnose; keine Einstellungen, Secrets, Zugriffsregeln, Deployments oder Quelltexte verändert.

## Kurzfassung

Zwei getrennte private Sites liefern wiederholt `HTTP/2 522` nach rund 21 Sekunden.
Die Fehler treten inzwischen auch bei nicht authentifizierten direkten Aufrufen auf. Die
betroffenen Ray IDs erscheinen nicht in den Worker-Logs; zeitnahe andere `GET /`-Anfragen
werden dagegen mit `outcome: ok` protokolliert und enthalten keine Worker-Ausnahme. Das
spricht für ein Sites-/Edge-/Dispatch-Problem vor oder außerhalb der App-Ausführung.

## Betroffene Sites und aktuelle Reproduktion

| Site | Projekt | Aktuell gespeicherte Version | Quelle | Direkte Reproduktion (UTC) |
| --- | --- | --- | --- | --- |
| Microactivity Finder | `appgprj_6a5f463e50188191b94e8ad0ee03335f` | 2 | `8408e1f1acf4f159117b3c73a30526a432b09b81` | `2026-08-10T09:21:41Z`, `HTTP/2 522`, Ray `a28dee0b792d0cbb-DUS`, 20.61 s |
| Mikroabenteuer | `appgprj_6a6a859f8e648191b722f80656df3e1a` | 2 | `e15fd66eff2adbc433207be4fb59cd193850efe7` | `2026-08-10T09:21:41Z`, `HTTP/2 522`, Ray `a28dee0b7f74161a-DUS`, 20.63 s |

Die URLs sind die jeweiligen standardmäßigen `*.chatgpt.site`-URLs; die UI-Screenshots
zeigen keine benutzerdefinierte Domain. Beide Projekte werden von Sites als `active`
gemeldet und sind nicht deaktiviert.

## Bereits gemeldete Fehler und Worker-Korrelation

- Gemeldete Ray IDs: `a28daf47c854c7fd` (Microactivity Finder) und
  `a28daf2759b0f962` (Mikroabenteuer).
- Für keine der beiden gemeldeten IDs und für keine der neu reproduzierten IDs gibt es einen
  passenden Worker-Logeintrag oder eine Worker-Ausnahme.
- Im selben Beobachtungszeitraum wurden andere `GET /`-Anfragen für beide Sites mit
  `outcome: ok` protokolliert, zuletzt um `2026-08-10T09:19:52Z`.

Die fehlenden Einträge belegen nicht allein die Fehlerursache, schließen aber eine konkrete
App-Ausnahme für diese Requests aus.

## Konfigurations- und Sicherheitsbefund

- Die beiden Release-Manifeste sind exakt an die genannten Projekt-IDs gebunden; D1 und R2
  sind jeweils nicht gebunden.
- Microactivity Finder hat keine produktiven Laufzeitvariablen. Mikroabenteuer hat die
  erwartete Runtime-Konfiguration; der API-Schlüssel bleibt als Secret maskiert und wird
  hier weder ausgelesen noch dokumentiert.
- Der optionale KI-Pfad behandelt fehlende bzw. nicht erreichbare Konfiguration kontrolliert;
  er ist keine plausible Erklärung für ein allgemeines 522 vor Worker-Ausführung.

## Zu klärender Access-Widerspruch

Die beiden beigefügten UI-Screenshots zeigen für beide Projekte **„Nur für dich sichtbar“**.
Die read-only Sites-API meldete am `2026-08-10T09:21:47Z` für beide Projekte dagegen
`access_mode: public`, weiterhin mit genau einem Owner, null Gruppen und null externen
Besuchern. Dieser Widerspruch wurde **nicht** durch eine Änderung aufgelöst und sollte von
Sites geprüft werden: Bitte die tatsächlich wirksame Access-Policy und deren Auslieferung
an den Edge bestätigen.

## Bitte an OpenAI Sites Support

> **Subject:** Reproducible 522 for two private Sites; no matching Worker events and access-policy read mismatch
>
> Two Sites projects return `HTTP/2 522` concurrently after about 20.6 seconds. The latest
> reproduction was at `2026-08-10T09:21:41Z`: `a28dee0b792d0cbb-DUS` for Microactivity
> Finder and `a28dee0b7f74161a-DUS` for Mikroabenteuer. Earlier user-visible failures were
> `a28daf47c854c7fd` and `a28daf2759b0f962`.
>
> None of those Ray IDs has a matching Worker invocation or application exception, while
> nearby `GET /` requests show `outcome: ok`. Please correlate the IDs with the Sites edge,
> origin/dispatch, and authenticated-access handoff. Please also confirm the effective access
> policy: the Sites UI shows "only visible to you", while the read-only Sites API currently
> returns `public` with one owner and no groups or external visitors.
>
> No deployment, runtime variable, secret, source, or access-policy change was made during
> this diagnosis.

## Anlagen und Datenschutz

- `codex-clipboard-1a3e33de-4475-4e8d-8d93-001048a54176.png` – Mikroabenteuer: Settings,
  owner-only UI and masked API-key field.
- `codex-clipboard-232111ad-c9ca-4fc6-a146-a84699a150f6.png` – Microactivity Finder:
  Settings und owner-only UI.

Die Originalbilder werden nicht in das Repository kopiert. Vor dem Upload an Support nur
die bereits maskierten Screenshots verwenden; keine Cookies, HAR-Dateien mit Credentials
oder Secret-Werte beifügen.

## Abschlusskriterium

Die Störung gilt erst als behoben, wenn beide URLs in einer Owner-Sitzung wieder reguläre
Anwendungsantworten statt 522 liefern und Sites die effektive Access-Policy konsistent in
UI, API und Edge ausweist.
