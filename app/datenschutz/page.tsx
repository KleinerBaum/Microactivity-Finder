export const metadata = { title: "Datenschutz" };

export default function PrivacyPage() {
  return (
    <main id="main-content" className="reading-page page-section" tabIndex={-1}>
      <p className="eyebrow">Transparent und datensparsam</p>
      <h1>Datenschutz im Überblick</h1>
      <p className="lede">
        Der kuratierte Kern funktioniert ohne Konto, Namen oder genaue Standortdaten.
      </p>

      <section aria-labelledby="privacy-collected">
        <h2 id="privacy-collected">Was lokal gespeichert werden kann</h2>
        <p>
          Wenn du „Lokal merken“ auswählst, speichert dein Browser ausschließlich
          technische Aktivitäts-IDs und zuletzt geöffnete Ideen auf diesem Gerät.
          Diese Daten kannst du jederzeit über „Lokale Daten löschen“ entfernen.
        </p>
      </section>

      <section aria-labelledby="privacy-not-collected">
        <h2 id="privacy-not-collected">Was wir nicht benötigen</h2>
        <ul>
          <li>keine Namen oder genauen Geburtstage</li>
          <li>keine Fotos, Videos oder Audiodateien</li>
          <li>keine Gesundheitsprofile oder offenen Kindprofile</li>
          <li>keine genaue Adresse oder dauerhafte Standortverläufe</li>
          <li>keine Drittanbieter-Analytics</li>
        </ul>
      </section>

      <section aria-labelledby="privacy-calendar">
        <h2 id="privacy-calendar">Kalenderdatei</h2>
        <p>
          Eine ICS-Datei wird direkt in deinem Browser erzeugt. Der gewählte
          Zeitpunkt wird nicht dauerhaft gespeichert.
        </p>
      </section>

      <section aria-labelledby="privacy-ai">
        <h2 id="privacy-ai">Optionale Web-Inspiration</h2>
        <p>
          Sie startet erst nach deiner ausdrücklichen Bestätigung. OpenAI erhält
          das grobe Altersband, einen Zeit- und Budgetwert, die Einstellung
          „drinnen“, „draußen“ oder „egal“, beide Energielevel, gewählte Tags
          und ausschließlich bereits sicherheitsgeprüfte redaktionelle
          Vorlagen. Es werden keine Namen, PLZ, Adressen, Koordinaten oder
          Freitexte übertragen.
        </p>
        <p>
          Die Websuche ist auf ausgewählte Familien-, Bildungs-, Natur- und
          Gesundheitsquellen begrenzt. Quellen werden am Ergebnis verlinkt.
          OpenAI-Antworten werden mit <code>store: false</code> angefordert.
          Erfolgreiche Ergebnisse können zur Begrenzung von Kosten und Anfragen
          höchstens zehn Minuten im flüchtigen Arbeitsspeicher des Servers
          wiederverwendet werden; sie landen nicht in einer Bibliothek,
          Datenbank oder einem persönlichen Verlauf.
        </p>
        <p>
          Für Missbrauchsschutz wird eine technische Anruferkennung sofort in
          einen gekürzten Einwegwert umgewandelt und nur innerhalb des
          flüchtigen Zeitfensters für Rate Limits verwendet.
        </p>
      </section>
    </main>
  );
}
