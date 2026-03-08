import { SessionResultsView } from "@/components/session-results/session-results-view";

type SessionResultsPageProps = {
  params: Promise<{
    round: string;
  }>;
};

export default async function SessionResultsPage({
  params,
}: SessionResultsPageProps) {
  const { round } = await params;
  const parsedRound = Number.parseInt(round, 10);

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <SessionResultsView
          year={2026}
          round={Number.isNaN(parsedRound) ? 0 : parsedRound}
        />
      </div>
    </main>
  );
}
