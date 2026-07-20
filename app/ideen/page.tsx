import { Suspense } from "react";
import { RecommendationResults } from "@/src/components/recommendation-results";

export const metadata = { title: "Eure Ideen" };

export default function IdeasPage() {
  return (
    <main id="main-content" className="page-section" tabIndex={-1}>
      <Suspense fallback={<p role="status">Auswahl wird geprüft …</p>}>
        <RecommendationResults />
      </Suspense>
    </main>
  );
}
