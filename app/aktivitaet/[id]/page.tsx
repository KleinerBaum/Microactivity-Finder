import { Suspense } from "react";
import { ActivityExperience } from "@/src/components/activity-experience";
import { sanitizeRecommendationQueryRecord } from "@/src/domain";

type ActivityPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ActivityPage({ params, searchParams }: ActivityPageProps) {
  const [{ id }, queryValues] = await Promise.all([params, searchParams]);
  const query = sanitizeRecommendationQueryRecord(queryValues);
  return (
    <main id="main-content" className="narrow-page page-section" tabIndex={-1}>
      <Suspense fallback={<p role="status">Aktivität wird vorbereitet …</p>}>
        <ActivityExperience activityId={id} contextQuery={query.toString()} />
      </Suspense>
    </main>
  );
}
