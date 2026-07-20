import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" className="empty-state page-section" tabIndex={-1}>
      <p className="eyebrow">Nicht verfügbar</p>
      <h1>Diese Seite ist nicht da.</h1>
      <p>Vielleicht findest du in der Bibliothek eine passende geprüfte Idee.</p>
      <Link className="button button--primary" href="/bibliothek">
        Zur Bibliothek
      </Link>
    </main>
  );
}
