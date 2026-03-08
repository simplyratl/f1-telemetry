"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { api } from "@/lib/api/client";
import {
  type SessionResultsResponse,
  type SessionType,
  useSessionResults,
} from "@/hooks/use-session-results";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

type SessionResultsViewProps = {
  year: number;
  round: number;
};

type TrackPoint = {
  x: number;
  y: number;
};

type TrackCorner = {
  number: number;
  letter: string;
  label: string;
  angle: number;
  track: TrackPoint;
  labelPosition: TrackPoint;
};

type TrackMapResponse = {
  year: number;
  round: number;
  sessionType: SessionType;
  eventName: string;
  location: string;
  source: string;
  fastestLap: {
    driver: string;
    lapTime: string;
  };
  track: TrackPoint[];
  corners: TrackCorner[];
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
};

const SESSION_LABELS: Record<SessionType, string> = {
  P: "Practice",
  Q: "Qualifying",
  R: "Race",
};

function formatGap(value: string) {
  if (!value || value === "NaT") {
    return "—";
  }

  return value.replace("0 days ", "");
}

function formatWeatherValue(value: number | boolean, suffix = "") {
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return `${value}${suffix}`;
}

function formatLapTime(value: string) {
  if (!value || value === "NaT") {
    return "—";
  }

  return value.replace("0 days ", "");
}

function buildTrackPath(
  points: TrackPoint[],
  bounds: TrackMapResponse["bounds"],
  width: number,
  height: number,
  padding: number,
) {
  if (!points.length) {
    return "";
  }

  const xRange = Math.max(bounds.maxX - bounds.minX, 1);
  const yRange = Math.max(bounds.maxY - bounds.minY, 1);
  const scale = Math.min(
    (width - padding * 2) / xRange,
    (height - padding * 2) / yRange,
  );

  const offsetX = (width - xRange * scale) / 2;
  const offsetY = (height - yRange * scale) / 2;

  const toSvgPoint = (point: TrackPoint) => ({
    x: (point.x - bounds.minX) * scale + offsetX,
    y: height - ((point.y - bounds.minY) * scale + offsetY),
  });

  return points
    .map((point, index) => {
      const svgPoint = toSvgPoint(point);
      return `${index === 0 ? "M" : "L"} ${svgPoint.x.toFixed(2)} ${svgPoint.y.toFixed(2)}`;
    })
    .join(" ");
}

function TrackMapCard({
  year,
  round,
  type,
}: {
  year: number;
  round: number;
  type: SessionType;
}) {
  const [trackMap, setTrackMap] = useState<TrackMapResponse | null>(null);
  const [isTrackLoading, setIsTrackLoading] = useState(true);
  const [trackError, setTrackError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const hasValidParams =
      Number.isFinite(year) && Number.isFinite(round) && year > 0 && round > 0;

    if (!hasValidParams) {
      setTrackMap(null);
      setTrackError(null);
      setIsTrackLoading(false);

      return () => {
        isMounted = false;
      };
    }

    const loadTrack = async () => {
      try {
        setIsTrackLoading(true);
        setTrackError(null);

        const response = await api.get<TrackMapResponse>(
          `/track/${year}/${round}/${type}`,
        );

        if (!isMounted) {
          return;
        }

        setTrackMap(response.data);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message =
          typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof (error as { message?: unknown }).message === "string"
            ? (error as { message: string }).message
            : "Failed to load track map.";

        setTrackError(message);
      } finally {
        if (isMounted) {
          setIsTrackLoading(false);
        }
      }
    };

    loadTrack().catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, [round, type, year]);

  if (isTrackLoading) {
    return (
      <Card className="border-border/70">
        <CardHeader>
          <CardTitle>Track map</CardTitle>
          <CardDescription>Loading circuit layout</CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[420px] w-full rounded-xl" />
        </CardContent>
      </Card>
    );
  }

  if (trackError || !trackMap || !trackMap.track.length) {
    return (
      <Card className="border-border/70">
        <CardHeader>
          <CardTitle>Track map</CardTitle>
          <CardDescription>
            The backend did not return track data for this session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {trackError ?? "No track map available."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const width = 900;
  const height = 420;
  const padding = 32;
  const xRange = Math.max(trackMap.bounds.maxX - trackMap.bounds.minX, 1);
  const yRange = Math.max(trackMap.bounds.maxY - trackMap.bounds.minY, 1);
  const scale = Math.min(
    (width - padding * 2) / xRange,
    (height - padding * 2) / yRange,
  );
  const offsetX = (width - xRange * scale) / 2;
  const offsetY = (height - yRange * scale) / 2;

  const toSvgPoint = (point: TrackPoint) => ({
    x: (point.x - trackMap.bounds.minX) * scale + offsetX,
    y: height - ((point.y - trackMap.bounds.minY) * scale + offsetY),
  });

  const trackPath = buildTrackPath(
    trackMap.track,
    trackMap.bounds,
    width,
    height,
    padding,
  );

  return (
    <Card className="border-border/70">
      <CardHeader>
        <CardTitle>Track map</CardTitle>
        <CardDescription>
          Fastest lap layout with numbered corners from the backend cache
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">
            {trackMap.location || trackMap.eventName}
          </Badge>
          <Badge variant="outline">{SESSION_LABELS[type]}</Badge>
          <Badge variant="outline">Source: {trackMap.source}</Badge>
          <Badge variant="outline">
            Fastest lap: {trackMap.fastestLap.driver || "—"} •{" "}
            {formatLapTime(trackMap.fastestLap.lapTime)}
          </Badge>
        </div>

        <div className="overflow-hidden rounded-xl border border-border/70 bg-muted/20">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full"
            role="img"
            aria-label={`${trackMap.location || trackMap.eventName} track map`}
          >
            <path
              d={trackPath}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-primary"
            />

            {trackMap.corners.map((corner) => {
              const trackPoint = toSvgPoint(corner.track);
              const labelPoint = toSvgPoint(corner.labelPosition);

              return (
                <g key={`${corner.number}-${corner.letter || "corner"}`}>
                  <line
                    x1={trackPoint.x}
                    y1={trackPoint.y}
                    x2={labelPoint.x}
                    y2={labelPoint.y}
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-muted-foreground"
                  />
                  <circle
                    cx={labelPoint.x}
                    cy={labelPoint.y}
                    r="14"
                    className="fill-muted-foreground"
                  />
                  <text
                    x={labelPoint.x}
                    y={labelPoint.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-background text-[11px] font-semibold"
                  >
                    {corner.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </CardContent>
    </Card>
  );
}

function SessionTableSkeleton() {
  return (
    <Card className="border-border/70">
      <CardHeader className="space-y-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-72" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-10 w-full" />
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}

function EmptyState({ type }: { type: SessionType }) {
  return (
    <Card className="border-border/70">
      <CardHeader>
        <CardTitle>No {SESSION_LABELS[type].toLowerCase()} data</CardTitle>
        <CardDescription>
          There are no results available for this session yet.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}

function ErrorState({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <Card className="border-destructive/40 bg-destructive/5">
      <CardHeader>
        <CardTitle>Unable to load session results</CardTitle>
        <CardDescription>
          The backend request failed for this session.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-destructive">{error}</p>
        <div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retry
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

function ResultsTable({
  year,
  round,
  type,
  data,
}: {
  year: number;
  round: number;
  type: SessionType;
  data: SessionResultsResponse;
}) {
  const topThree = data.results.slice(0, 3);
  const latestWeather = data.weather[data.weather.length - 1];

  return (
    <div className="space-y-6">
      <TrackMapCard year={year} round={round} type={type} />

      <div className="grid gap-4 lg:grid-cols-4">
        <Card className="border-border/70 lg:col-span-3">
          <CardHeader>
            <CardTitle>{SESSION_LABELS[type]} results</CardTitle>
            <CardDescription>
              {type === "R"
                ? "Showing classified driver results for the race session."
                : `Showing classified driver results for the ${SESSION_LABELS[
                    type
                  ].toLowerCase()} session.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableCaption>
                {type === "R"
                  ? `Total laps: ${data.total_laps}`
                  : `${data.results.length} classified drivers`}
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Pos</TableHead>
                  <TableHead className="w-20">Code</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead className="text-right">Laps</TableHead>
                  <TableHead className="text-right">
                    {type === "R" ? "Gap / Time" : "Time"}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.results.map((driver) => (
                  <TableRow key={`${driver.driver_number}-${driver.position}`}>
                    <TableCell className="font-medium">
                      {driver.position}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{driver.code}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{driver.name}</span>
                        <span className="text-xs text-muted-foreground">
                          #{driver.driver_number}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{driver.team}</TableCell>
                    <TableCell className="text-right">{driver.laps}</TableCell>
                    <TableCell className="text-right">
                      {formatGap(driver.time)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-border/70">
            <CardHeader>
              <CardTitle>Podium</CardTitle>
              <CardDescription>Top 3 classified drivers</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {topThree.length ? (
                topThree.map((driver) => (
                  <div
                    key={`${driver.driver_number}-${driver.position}-podium`}
                    className="rounded-lg border border-border/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <Badge>{driver.position}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {driver.code}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1">
                      <p className="font-medium">{driver.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {driver.team}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No classified drivers available.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70">
            <CardHeader>
              <CardTitle>Weather snapshot</CardTitle>
              <CardDescription>
                Based on the latest weather sample
              </CardDescription>
            </CardHeader>
            <CardContent>
              {latestWeather ? (
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg border border-border/70 p-3">
                    <p className="text-muted-foreground">Air</p>
                    <p className="font-medium">
                      {formatWeatherValue(latestWeather.airTemperature, "°C")}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/70 p-3">
                    <p className="text-muted-foreground">Track</p>
                    <p className="font-medium">
                      {formatWeatherValue(latestWeather.trackTemperature, "°C")}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/70 p-3">
                    <p className="text-muted-foreground">Humidity</p>
                    <p className="font-medium">
                      {formatWeatherValue(latestWeather.humidity, "%")}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/70 p-3">
                    <p className="text-muted-foreground">Wind</p>
                    <p className="font-medium">
                      {formatWeatherValue(latestWeather.windSpeed, " m/s")}
                    </p>
                  </div>
                  <div className="col-span-2 rounded-lg border border-border/70 p-3">
                    <p className="text-muted-foreground">Rainfall</p>
                    <p className="font-medium">
                      {formatWeatherValue(latestWeather.rainfall)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No weather data available for this session.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function SessionResultsView({ year, round }: SessionResultsViewProps) {
  const [activeType, setActiveType] = useState<SessionType>("R");
  const [cache, setCache] = useState<
    Partial<Record<SessionType, SessionResultsResponse>>
  >({});

  const { data, isLoading, onError, onLoaded, load } = useSessionResults({
    year,
    round,
    type: activeType,
  });

  const currentData = useMemo(() => {
    return data ?? cache[activeType] ?? null;
  }, [activeType, cache, data]);

  const handleTabChange = (value: string) => {
    const nextType = value as SessionType;
    setActiveType(nextType);

    if (cache[nextType]) {
      return;
    }

    load({ type: nextType })
      .then((response) => {
        setCache((prev) => ({
          ...prev,
          [nextType]: response,
        }));
      })
      .catch(() => undefined);
  };

  const handleRetry = () => {
    load({ type: activeType })
      .then((response) => {
        setCache((prev) => ({
          ...prev,
          [activeType]: response,
        }));
      })
      .catch(() => undefined);
  };

  return (
    <section className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Back to schedule
        </Link>

        <div className="space-y-1">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Session Results
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Round {round} • {year}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Switch between practice, qualifying, and race to load the latest
            session results from the backend.
          </p>
        </div>
      </div>

      <Tabs
        value={activeType}
        onValueChange={handleTabChange}
        className="space-y-6"
      >
        <TabsList>
          <TabsTrigger value="P">Practice</TabsTrigger>
          <TabsTrigger value="Q">Qualifying</TabsTrigger>
          <TabsTrigger value="R">Race</TabsTrigger>
        </TabsList>

        <TabsContent value={activeType}>
          {isLoading && !currentData ? (
            <SessionTableSkeleton />
          ) : onError && !currentData ? (
            <ErrorState error={onError} onRetry={handleRetry} />
          ) : currentData && currentData.results.length > 0 ? (
            <ResultsTable
              year={year}
              round={round}
              type={activeType}
              data={currentData}
            />
          ) : onLoaded ? (
            <EmptyState type={activeType} />
          ) : (
            <SessionTableSkeleton />
          )}
        </TabsContent>
      </Tabs>
    </section>
  );
}
