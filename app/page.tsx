import Link from "next/link";
import { ContextForm } from "@/src/components/context-form";
import { SavedActivities } from "@/src/components/saved-activities";
import {
  APPROVED_ACTIVITIES,
  SETTING_LABELS,
  THEME_LABELS,
  type Activity,
} from "@/src/domain";

const SITUATION_EXAMPLES = [
  {
    activityId: "wolkenkino",
    eyebrow: "Wenn wenig Energie übrig ist",
    heading: "Einfach nach oben schauen.",
  },
  {
    activityId: "geraeusche-bingo",
    eyebrow: "Wenn draußen alles Geräusche macht",
    heading: "Hören wird zum Abenteuer.",
  },
  {
    activityId: "park-geschichten-bank",
    eyebrow: "Wenn ihr eine gemeinsame Geschichte braucht",
    heading: "Eine Bank wird zur Bühne.",
  },
] as const;

function totalMinutes(activity: Activity) {
  return activity.prepMinutes + activity.durationMinutes;
}

function costLabel(activity: Activity) {
  return activity.estimatedCostEur === 0
    ? "kostenlos"
    : `${activity.estimatedCostEur.toLocaleString("de-DE")} €`;
}

export default function HomePage() {
  const approvedById = new Map(
    APPROVED_ACTIVITIES.map((activity) => [activity.id, activity]),
  );
  const featuredActivity = approvedById.get("wolkenkino");
  const libraryPreview = APPROVED_ACTIVITIES.slice(0, 3);

  return (
    <main id="main-content" tabIndex={-1}>
      <section className="hero page-section" aria-labelledby="home-title">
        <div className="hero__content">
          <p className="eyebrow">Mikroabenteuer für echte Familientage</p>
          <h1 id="home-title">
            Weniger planen.
            <span>Mehr zusammen erleben.</span>
          </h1>
          <p className="hero__intro">
            Geprüfte Ideen für Eltern und andere erwachsene Bezugspersonen mit
            Kindern von 2 bis 6 Jahren – passend zu Zeit, Budget, Ort und eurer
            Energie im Moment.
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
            <li>
              <strong>{APPROVED_ACTIVITIES.length} Ideen</strong>
              <span>redaktionell freigegeben</span>
            </li>
            <li>
              <strong>0 Profile</strong>
              <span>keine Namen nötig</span>
            </li>
            <li>
              <strong>Offline-Kern</strong>
              <span>ohne OpenAI-Key</span>
            </li>
          </ul>
        </div>

        <aside className="hero-collage" aria-label="Ein geprüftes Mikroabenteuer als Beispiel">
          <div className="sun-disc" aria-hidden="true" />
          {featuredActivity ? (
            <article className="moment-card moment-card--main">
              <span className="moment-card__number">01</span>
              <p className="moment-card__kicker">Heute passt</p>
              <h2>{featuredActivity.title}</h2>
              <p>{featuredActivity.teaser}</p>
              <ul>
                <li>{totalMinutes(featuredActivity)} Min.</li>
                <li>{costLabel(featuredActivity)}</li>
                <li>{SETTING_LABELS[featuredActivity.setting]}</li>
              </ul>
            </article>
          ) : null}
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

      <section className="situations-section page-section" aria-labelledby="situations-title">
        <header className="section-heading section-heading--split">
          <div>
            <p className="eyebrow">Mitten aus dem Alltag</p>
            <h2 id="situations-title">
              Für die Momente, in denen ein großer Ausflug zu viel wäre.
            </h2>
          </div>
          <p>
            Mikroabenteuer brauchen kein besonderes Ziel. Ein ruhiger Blick,
            ein Geräusch oder eine Bank können reichen, damit aus draußen
            gemeinsam verbrachte Zeit wird.
          </p>
        </header>

        <div className="situations-grid">
          {SITUATION_EXAMPLES.map((example, index) => {
            const activity = approvedById.get(example.activityId);
            if (!activity) return null;

            return (
              <article className="situation-card" key={activity.id}>
                <span className="situation-card__index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="situation-card__eyebrow">{example.eyebrow}</p>
                <h3>{example.heading}</h3>
                <p className="situation-card__teaser">{activity.teaser}</p>
                <ul className="situation-card__meta" aria-label="Rahmendaten">
                  <li>{totalMinutes(activity)} Min.</li>
                  <li>{costLabel(activity)}</li>
                  <li>{SETTING_LABELS[activity.setting]}</li>
                </ul>
                <Link
                  className="situation-card__link"
                  href={`/aktivitaet/${encodeURIComponent(activity.id)}`}
                  aria-label={`„${activity.title}“ ansehen`}
                >
                  {activity.title} <span aria-hidden="true">→</span>
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <section className="intro-section steps-section page-section" aria-labelledby="steps-title">
        <div className="intro-section__statement">
          <div>
            <p className="eyebrow">So funktioniert der Finder</p>
            <h2 id="steps-title">Sechs Angaben. Drei sichere Schritte.</h2>
          </div>
          <p>
            Eine Mikroaktivität beginnt dort, wo ihr gerade seid. Sie braucht
            wenig Vorbereitung, verfolgt kein Leistungsziel und darf jederzeit
            kleiner werden.
          </p>
        </div>
        <div className="intro-principles">
          <article>
            <span className="section-number">01</span>
            <h3>Sechs Angaben wählen</h3>
            <p>Altersband, Zeit, Ort, Budget und beide Energielevel grob auswählen.</p>
          </article>
          <article>
            <span className="section-number">02</span>
            <h3>Sicher filtern</h3>
            <p>Nur freigegebene Ideen passieren alle harten Safety- und Editorial-Gates.</p>
          </article>
          <article>
            <span className="section-number">03</span>
            <h3>Gemeinsam starten</h3>
            <p>Aufsicht, Schutzmaßnahmen und Stoppsignale prüfen und sichtbar behalten.</p>
          </article>
        </div>
      </section>

      <section
        id="finder"
        className="finder-section page-section"
        aria-labelledby="finder-title"
        tabIndex={-1}
      >
        <header className="finder-section__header">
          <div>
            <p className="eyebrow">Ideenfinder</p>
            <h2 id="finder-title">Was passt zu eurem Moment?</h2>
          </div>
          <p>
            Sechs kurze Auswahlen. Danach siehst du sofort bis zu drei geprüfte
            Ideen – ohne Freitext, Profil oder externe Anfrage.
          </p>
        </header>
        <ContextForm />
      </section>

      <section className="trust-section trust-section--editorial page-section" aria-labelledby="trust-title">
        <header className="trust-section__header">
          <div>
            <p className="eyebrow">Vertrauen ist Teil des Produkts</p>
            <h2 id="trust-title">Wenig Daten. Klare Grenzen. Sichtbare Sicherheit.</h2>
          </div>
          <p>
            Die Auswahl richtet sich an Erwachsene. Du entscheidest vor Ort,
            ob eine Idee heute zum Kind, zur Umgebung und zur Situation passt.
          </p>
        </header>

        <div className="trust-grid">
          <article className="trust-card">
            <span className="trust-card__mark" aria-hidden="true">01</span>
            <h3>Kuratierter Offline-Kern</h3>
            <p>
              Der Ideenfinder funktioniert deterministisch und ohne
              OpenAI-Credential. Gleiche Angaben bleiben nachvollziehbar.
            </p>
          </article>
          <article className="trust-card">
            <span className="trust-card__mark" aria-hidden="true">02</span>
            <h3>Datensparsam von Anfang an</h3>
            <p>
              Keine Accounts, Namen, exakten Ortsdaten oder Third-party
              Analytics. Gemerkte IDs bleiben ausschließlich im Browser.
            </p>
          </article>
          <article className="trust-card">
            <span className="trust-card__mark" aria-hidden="true">03</span>
            <h3>Safety bleibt unverändert</h3>
            <p>
              Alter, Aufsicht, Gefahren, Schutzmaßnahmen, Ausschlüsse und
              Stoppsignale werden niemals automatisch gelockert.
            </p>
          </article>
        </div>

        <div className="trust-links">
          <Link className="button button--secondary" href="/sicherheit">
            Sicherheitsprinzipien
          </Link>
          <Link className="button button--secondary" href="/datenschutz">
            Datenschutz im Überblick
          </Link>
        </div>
        <p className="trust-section__note">
          Die optionale Web-Inspiration erscheint erst nach der kuratierten
          Auswahl, startet nur mit deiner Zustimmung und bleibt ohne
          konfigurierte Server-Credentials deaktiviert.
        </p>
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
            <article className="preview-card" data-theme={activity.themes[0]} key={activity.id}>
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
