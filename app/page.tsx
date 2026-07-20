import Link from "next/link";
import { SavedActivities } from "@/src/components/saved-activities";

export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <section className="hero page-section" aria-labelledby="home-title">
        <div className="hero__content">
          <p className="eyebrow">Für Eltern und andere erwachsene Bezugspersonen</p>
          <h1 id="home-title">Ein kleiner gemeinsamer Moment. Passend zu eurem Jetzt.</h1>
          <p className="hero__intro">
            Wähle kurz aus, was heute möglich ist. Du bekommst bis zu drei
            redaktionell geprüfte Ideen für Kinder von 2 bis 6 Jahren – ohne
            Anmeldung und ohne Namen einzugeben.
          </p>
          <div className="button-row">
            <Link className="button button--primary" href="/entdecken">
              Idee für jetzt
            </Link>
            <Link className="button button--secondary" href="/bibliothek">
              Bibliothek entdecken
            </Link>
          </div>
        </div>
        <aside className="promise-card" aria-label="Was euch erwartet">
          <p className="promise-card__label">In weniger als 30 Sekunden</p>
          <ul className="plain-list">
            <li>Alter, Zeit und Energie auswählen</li>
            <li>geprüfte Vorschläge nachvollziehen</li>
            <li>direkt gemeinsam starten</li>
          </ul>
        </aside>
      </section>

      <section className="page-section trust-section" aria-labelledby="trust-title">
        <div>
          <p className="eyebrow">Ruhig und verlässlich</p>
          <h2 id="trust-title">Das Wichtigste bleibt bei euch.</h2>
        </div>
        <div className="trust-grid">
          <article className="info-card">
            <h3>Ohne Profil</h3>
            <p>Keine Namen, Geburtstage, Fotos oder genaue Standortdaten.</p>
          </article>
          <article className="info-card">
            <h3>Ohne Netzwerk im Kern</h3>
            <p>Auswahl, Ablauf, Plan B und Sicherheit funktionieren kuratiert.</p>
          </article>
          <article className="info-card">
            <h3>Sicherheit sichtbar</h3>
            <p>Aufsicht, Hinweise und Stoppsignale stehen vor und während der Aktivität bereit.</p>
          </article>
        </div>
      </section>

      <SavedActivities />
    </main>
  );
}
