import { ActivityLibrary } from "@/src/components/activity-library";

export const metadata = { title: "Bibliothek" };

export default function LibraryPage() {
  return (
    <main id="main-content" className="page-section" tabIndex={-1}>
      <p className="eyebrow">Geprüfte Sammlung</p>
      <h1>Mikroabenteuer-Bibliothek</h1>
      <p className="lede">
        Suche in den redaktionell freigegebenen Ideen. Weitere Filter kannst du
        bei Bedarf öffnen.
      </p>
      <ActivityLibrary />
    </main>
  );
}
