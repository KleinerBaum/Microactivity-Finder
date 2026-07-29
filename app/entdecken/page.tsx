import { ContextForm } from "@/src/components/context-form";

export const metadata = { title: "Idee finden" };

type DiscoverPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DiscoverPage({ searchParams }: DiscoverPageProps) {
  const queryValues = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(queryValues)) {
    if (Array.isArray(value)) value.forEach((entry) => query.append(key, entry));
    else if (value !== undefined) query.set(key, value);
  }

  return (
    <main id="main-content" className="narrow-page page-section" tabIndex={-1}>
      <p className="eyebrow">Idee für jetzt</p>
      <h1>Was passt gerade zu euch?</h1>
      <p className="lede">
        Sechs kurze Auswahlen. Namen oder genaue Ortsdaten brauchen wir nicht.
      </p>
      <ContextForm initialQuery={query.toString()} />
    </main>
  );
}
