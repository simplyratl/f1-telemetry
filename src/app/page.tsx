import { ScheduleSection } from "@/components/schedule/schedule-section";

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ScheduleSection />
      </div>
    </main>
  );
}
