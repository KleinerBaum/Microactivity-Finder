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
        <h2 id="privacy-ai">Optionale AI-Anpassung</h2>
        <p>
          Diese Funktion ist standardmäßig ausgeschaltet und in dieser Version
          nur für lokale Development-/Test-Previews verfügbar. Dort wird sie erst
          nach deiner ausdrücklichen Bestätigung aufgerufen. Unser Server prüft
          dabei auch ausgewählte Ausschluss-IDs; diese werden nicht an OpenAI
          weitergegeben. OpenAI erhält nur kuratierten Aktivitätsinhalt, grobes
          Altersband, Zeit, Energie und Ortseinstellung – keine Namen, PLZ oder
          genaue Position. Die Antwort wird nicht als Profil oder Verlauf in
          dieser App gespeichert.
        </p>
      </section>
    </main>
  );
}
