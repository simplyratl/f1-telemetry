"use client";

import { ScheduleList } from "@/components/schedule/schedule-list";

export function ScheduleSection() {
  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
          2026 Calendar
        </p>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Formula 1 race schedule
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Current season events rendered in a separate schedule component.
          </p>
        </div>
      </div>

      <ScheduleList />
    </section>
  );
}
