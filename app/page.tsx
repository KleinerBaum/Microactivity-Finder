import Link from "next/link";
import { ContextForm } from "@/src/components/context-form";
import { SavedActivities } from "@/src/components/saved-activities";
import {
  APPROVED_ACTIVITIES,
  CURATED_AVAILABLE_MINUTES,
  THEME_LABELS,
} from "@/src/domain";

export default function HomePage() {
  const libraryPreview = APPROVED_ACTIVITIES.slice(0, 3);
  const minimumCuratedMinutes = CURATED_AVAILABLE_MINUTES[0] ?? 45;

  return (
    <main id="main-content" tabIndex={-1}>
      <section className="hero page-section" aria-labelledby="home-title">
        <div className="hero__content">
          <p className="eyebrow">Mikroaktivitäten für echte Familientage</p>
          <h1 id="home-title">
            Weniger planen.
            <span>Mehr zusammen erleben.</span>
          </h1>
          <p className="hero__intro">
            Kleine gemeinsame Ideen für Eltern und andere erwachsene
            Bezugspersonen mit Kindern von 2 bis 6 Jahren – passend zu Zeit,
            Budget, Ort und eurer Energie im Moment.
          </p>
          <div className="button-row">
            <a className="button button--primary" href="#finder">
              Idee für jetzt finden
            </a>
            <Link className="button button--secondary" href="/bibliothek">
              Geprüfte Bibliothek
            </Link>
          </div>
          <ul className="hero-facts" aria-label="Die wichtigsten Eigenschaften">
            <li><strong>ab {minimumCuratedMinutes} Min.</strong><span>geprüfte Ideen</span></li>
            <li><strong>0 Profile</strong><span>keine Namen nötig</span></li>
            <li><strong>2 Wege</strong><span>kuratiert oder Web-Impuls</span></li>
          </ul>
        </div>

        <aside className="hero-collage" aria-label="So sieht ein Mikroabenteuer aus">
          <div className="sun-disc" aria-hidden="true" />
          <article className="moment-card moment-card--main">
            <span className="moment-card__number">01</span>
            <p className="moment-card__kicker">Heute passt</p>
            <h2>Wolkenkino</h2>
            <p>Ein ruhiger Blick nach oben. Eine Form. Eine gemeinsame Geschichte.</p>
            <ul>
              <li>35 Min.</li>
              <li>kostenlos</li>
              <li>draußen</li>
            </ul>
          </article>
          <article className="moment-card moment-card--note">
            <span aria-hidden="true">✦</span>
            <strong>Kein perfekter Ausflug.</strong>
            <p>Nur ein guter gemeinsamer Moment.</p>
          </article>
          <div className="trail-line" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
        </aside>
      </section>

      <section className="intro-section page-section" aria-labelledby="intro-title">
        <div className="intro-section__statement">
          <p className="eyebrow">Was sind Microactivities?</p>
          <h2 id="intro-title">
            Kleine Ideen, die in den Tag passen – nicht noch ein Punkt auf der
            To-do-Liste.
          </h2>
          <p>
            Eine Mikroaktivität beginnt dort, wo ihr gerade seid. Sie braucht
            wenig Vorbereitung, verfolgt kein Leistungsziel und darf jederzeit
            kleiner werden. Entscheidend ist nicht das Ergebnis, sondern eure
            geteilte Aufmerksamkeit.
          </p>
        </div>
        <div className="intro-principles">
          <article>
            <span className="section-number">01</span>
            <h3>Klein im Aufwand</h3>
            <p>
              Derzeit ab {minimumCuratedMinutes} Minuten, ohne Material und mit
              überschaubarem Start.
            </p>
          </article>
          <article>
            <span className="section-number">02</span>
            <h3>Passend zum Jetzt</h3>
            <p>Alter, Ort, Budget und beide Energielevel bestimmen die Auswahl.</p>
          </article>
          <article>
            <span className="section-number">03</span>
            <h3>Sicher im Rahmen</h3>
            <p>Aufsicht, Gefahren, Schutz und Stoppsignale bleiben immer sichtbar.</p>
          </article>
        </div>
      </section>

      <section className="path-section page-section" aria-labelledby="path-title">
        <div>
          <p className="eyebrow">Ein Einstieg, zwei verlässliche Wege</p>
          <h2 id="path-title">Du wählst, wie viel Technik ihr heute braucht.</h2>
        </div>
        <div className="path-grid">
          <article className="path-card path-card--curated">
            <span className="path-card__tag">Sofort & offline</span>
            <h3>Geprüfte Ideen</h3>
            <p>
              Der deterministische Kern filtert die Bibliothek ohne externe
              Anfrage. Gleiche Angaben ergeben nachvollziehbare Treffer.
            </p>
          </article>
          <article className="path-card path-card--web">
            <span className="path-card__tag">Optional & webbasiert</span>
            <h3>Frische Web-Impulse</h3>
            <p>
              Erst nach deiner Zustimmung recherchiert OpenAI in ausgewählten
              Quellen. Die Sicherheitsdaten bleiben redaktionell fest.
            </p>
          </article>
        </div>
      </section>

      <section id="finder" className="finder-section page-section" aria-labelledby="finder-title">
        <header className="finder-section__header">
          <div>
            <p className="eyebrow">Ideenfinder</p>
            <h2 id="finder-title">Was passt zu eurem Moment?</h2>
          </div>
          <p>
            Vier kleine Etappen. Danach siehst du sofort bis zu drei geprüfte
            Ideen und kannst auf Wunsch eine Webrecherche starten.
          </p>
        </header>
        <ContextForm />
      </section>

      <section className="library-preview page-section" aria-labelledby="library-preview-title">
        <header className="library-preview__header">
          <div>
            <p className="eyebrow">Nicht von KI generiert</p>
            <h2 id="library-preview-title">Die geprüfte Bibliothek</h2>
          </div>
          <Link className="text-link-arrow" href="/bibliothek">
            Alle Ideen ansehen <span aria-hidden="true">→</span>
          </Link>
        </header>
        <div className="library-preview__rail">
          {libraryPreview.map((activity, index) => (
            <article className="preview-card" key={activity.id}>
              <div className="preview-card__visual" aria-hidden="true">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <i />
              </div>
              <p className="preview-card__theme">{THEME_LABELS[activity.themes[0]!]}</p>
              <h3>{activity.title}</h3>
              <p>{activity.teaser}</p>
              <Link href={`/aktivitaet/${encodeURIComponent(activity.id)}`}>
                Detail ansehen <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <SavedActivities />
    </main>
  );
}
