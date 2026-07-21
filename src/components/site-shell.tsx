import type { ReactNode } from "react";
import Link from "next/link";
import { HydrationStatus } from "./hydration-status";
import { LocalDataControls } from "./local-data-controls";

export function SiteShell({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <HydrationStatus />
      <a className="skip-link" href="#main-content">
        Zum Hauptinhalt
      </a>
      <header className="site-header">
        <div className="site-header__inner">
          <Link className="wordmark" href="/" aria-label="Miris Mikroabenteuer – Startseite">
            <span className="wordmark__main">Miris</span>
            <span className="wordmark__sub">Mikroabenteuer</span>
          </Link>
          <nav aria-label="Hauptnavigation">
            <ul className="nav-list">
              <li>
                <Link href="/entdecken">Entdecken</Link>
              </li>
              <li>
                <Link href="/bibliothek">Bibliothek</Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      {children}
      <footer className="site-footer">
        <div className="site-footer__inner">
          <div>
            <p className="site-footer__title">Für Erwachsene. Für gemeinsame Momente.</p>
            <p className="small-copy">Deutschsprachiger MVP für Aktivitäten mit Kindern von 2 bis 6 Jahren.</p>
          </div>
          <nav aria-label="Weitere Informationen">
            <ul className="footer-links">
              <li><Link href="/sicherheit">Sicherheit</Link></li>
              <li><Link href="/datenschutz">Datenschutz</Link></li>
            </ul>
          </nav>
          <LocalDataControls />
        </div>
      </footer>
    </>
  );
}
