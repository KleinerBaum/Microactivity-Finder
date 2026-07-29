export const metadata = { title: "Sicherheit" };

export default function SafetyPage() {
  return (
    <main id="main-content" className="reading-page page-section" tabIndex={-1}>
      <p className="eyebrow">Gemeinsam aufmerksam</p>
      <h1>Sicherheit bei Mikroabenteuern</h1>
      <p className="lede">
        Die Ideen richten sich an Erwachsene, die Kinder begleiten. Sie ersetzen
        keine individuelle medizinische oder entwicklungsbezogene Beratung.
      </p>

      <section aria-labelledby="safety-before">
        <h2 id="safety-before">Vor dem Start</h2>
        <p>
          Prüfe Material, Umgebung und Wetter selbst. Entscheide als begleitende
          erwachsene Person, ob die Idee heute für das Kind und die Situation passt.
        </p>
      </section>

      <section aria-labelledby="safety-during">
        <h2 id="safety-during">Während der Aktivität</h2>
        <p>
          Die jeweils erforderliche Aufsicht, konkrete Schutzmaßnahmen und
          Stoppsignale bleiben im Aktivitätsmodus sichtbar. Beende die Aktivität,
          sobald ein Stoppsignal eintritt oder du dich unsicher fühlst.
        </p>
      </section>

      <section aria-labelledby="safety-curated">
        <h2 id="safety-curated">Kuratierte Grundlage</h2>
        <p>
          Nur redaktionell freigegebene Aktivitäten werden vorgeschlagen. Alter,
          Zeit, Ausschlüsse und strukturierte Gefahren werden nicht automatisch gelockert.
        </p>
      </section>

      <section aria-labelledby="safety-web">
        <h2 id="safety-web">Web-Inspiration mit festen Grenzen</h2>
        <p>
          Auch bei der optionalen Websuche prüft die App zuerst alle harten
          Grenzen. Das Sprachmodell darf nur drei geeignete redaktionelle
          Vorlagen auswählen sowie Titel, Kurztext und Quellen ergänzen. Alter,
          Dauer, Materialien, Schritte, Aufsicht, Gefahren, Schutzmaßnahmen und
          Stoppsignale kommen unverändert aus der geprüften Vorlage.
        </p>
      </section>
    </main>
  );
}
