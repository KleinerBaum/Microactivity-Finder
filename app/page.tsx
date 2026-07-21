import Link from "next/link";
import { SavedActivities } from "@/src/components/saved-activities";
import { HomeQuickStart } from "@/src/components/home-quick-start";

export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <section className="hero page-section" aria-labelledby="home-title">
        <div className="hero__content">
          <p className="eyebrow">Für Eltern &amp; Bezugspersonen · 2–6 Jahre</p>
          <h1 id="home-title">Ein kleiner gemeinsamer Moment. Passend zu eurem Jetzt.</h1>
          <p className="hero__intro">
            Wählt kurz aus, was heute passt – und erhaltet bis zu drei
            redaktionell geprüfte Ideen. Ohne Konto und ohne Namen.
          </p>
          <div className="button-row">
            <Link className="button button--primary" href="/entdecken">
              Idee für jetzt <span aria-hidden="true">→</span>
            </Link>
            <Link className="button button--secondary" href="/bibliothek">
              Bibliothek entdecken
            </Link>
          </div>
          <p className="hero__microcopy">
            Drinnen, draußen oder mitten im Stadtgrün – der Alltag reicht als Startpunkt.
          </p>
        </div>

        <div className="hero__visual" aria-label="Vom Stadtalltag ins kleine Naturabenteuer">
          <div className="hero__image" aria-hidden="true">
            <span className="route-line route-line--one" />
            <span className="route-line route-line--two" />
            <span className="route-pin route-pin--start" />
            <span className="route-pin route-pin--finish" />
          </div>
          <HomeQuickStart />
        </div>
      </section>

      <section className="trust-strip" aria-label="Unsere Zusagen">
        <div className="trust-strip__inner">
          <p><span aria-hidden="true">◇</span><strong>Ohne Profil</strong></p>
          <p><span aria-hidden="true">⌁</span><strong>Kuratiert</strong></p>
          <p><span aria-hidden="true">▣</span><strong>Sicherheit sichtbar</strong></p>
        </div>
      </section>

      <section className="page-section trust-section" aria-labelledby="trust-title">
        <div className="section-heading">
          <p className="eyebrow">Nah genug für heute</p>
          <h2 id="trust-title">Das kleine Abenteuer beginnt nicht erst am Waldrand.</h2>
          <p className="lede">
            Ein Innenhof, ein Stadtpark oder eine ruhige Ecke zu Hause können
            reichen. Entscheidend ist, was zu eurer Zeit und Energie passt.
          </p>
        </div>
        <div className="trust-grid">
          <article className="info-card">
            <span className="info-card__number" aria-hidden="true">01</span>
            <h3>Direkt erreichbar</h3>
            <p>Ideen für drinnen, draußen und die grünen Zwischenräume eurer Stadt.</p>
          </article>
          <article className="info-card">
            <span className="info-card__number" aria-hidden="true">02</span>
            <h3>Passend statt perfekt</h3>
            <p>Alter, Zeit, Ort und eure Energie führen zu einer überschaubaren Auswahl.</p>
          </article>
          <article className="info-card">
            <span className="info-card__number" aria-hidden="true">03</span>
            <h3>Ruhig begleitet</h3>
            <p>Aufsicht, Hinweise und Stoppsignale bleiben vor und während jeder Idee sichtbar.</p>
          </article>
        </div>
      </section>

      <SavedActivities />
    </main>
  );
}
