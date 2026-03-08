"use client";

import Link from "next/link";
import { useMemo } from "react";

import { useSchedule, type ScheduleItem } from "@/hooks/use-schedule";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function formatRaceDate(date: string) {
  const parsedDate = new Date(date.replace(" ", "T"));

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
}

function getRoundLabel(round: number) {
  return round === 0 ? "Testing" : `Round ${round}`;
}

function getRoundVariant(
  round: number,
): "default" | "secondary" | "outline" | "destructive" | "ghost" | "link" {
  return round === 0 ? "secondary" : "default";
}

function ScheduleListSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={index} className="border-border/70">
          <CardHeader className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ScheduleCard({ event }: { event: ScheduleItem }) {
  const eventDate = new Date(event.date.replace(" ", "T"));
  const isPast = !Number.isNaN(eventDate.getTime()) && eventDate < new Date();
  const canOpenSessions = event.round > 0;

  const cardClasses = cn(
    "border-border/70 transition-colors",
    canOpenSessions && "hover:border-primary/40",
    !canOpenSessions && "opacity-50",
    isPast && "opacity-80",
  );

  const cardContent = (
    <Card className={cardClasses}>
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Badge variant={getRoundVariant(event.round)}>
            {getRoundLabel(event.round)}
          </Badge>
          <Badge variant="outline">{formatRaceDate(event.date)}</Badge>
        </div>
        <div>
          <CardTitle className="text-lg">{event.name}</CardTitle>
          <CardDescription>{event.location}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          {event.round === 0
            ? "Pre-season track session"
            : `Formula 1 championship event in ${event.location}`}
        </p>
      </CardContent>
    </Card>
  );

  if (!canOpenSessions) {
    return cardContent;
  }

  return (
    <Link
      href={`/sessions/${event.round}`}
      className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {cardContent}
    </Link>
  );
}

export function ScheduleList() {
  const { data, isLoading, onError, onLoaded } = useSchedule();

  const sortedData = useMemo(() => {
    return [...data].sort(
      (a, b) =>
        new Date(a.date.replace(" ", "T")).getTime() -
        new Date(b.date.replace(" ", "T")).getTime(),
    );
  }, [data]);

  if (isLoading) {
    return <ScheduleListSkeleton />;
  }

  if (onError) {
    return (
      <Card className="border-destructive/40 bg-destructive/5">
        <CardHeader>
          <CardTitle>Unable to load schedule</CardTitle>
          <CardDescription>
            There was a problem fetching the current race calendar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">{onError}</p>
        </CardContent>
      </Card>
    );
  }

  if (onLoaded && !sortedData.length) {
    return (
      <Card className="border-border/70">
        <CardHeader>
          <CardTitle>No schedule available</CardTitle>
          <CardDescription>
            No events were returned for the current calendar.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {sortedData.map((event, index) => (
        <ScheduleCard
          key={`${event.round}-${event.name}-${event.date}-${index}`}
          event={event}
        />
      ))}
    </div>
  );
}
