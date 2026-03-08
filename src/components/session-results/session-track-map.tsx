"use client";

import { useMemo } from "react";

export type TrackPoint = {
  x: number;
  y: number;
};

export type TrackCorner = {
  number: number;
  letter: string;
  label: string;
  angle: number;
  track: TrackPoint;
  labelPosition: TrackPoint;
};

export type SessionTrackMapData = {
  year: number;
  round: number;
  sessionType: string;
  eventName: string;
  location: string;
  source?: string;
  fastestLap?: {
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

type SessionTrackMapProps = {
  data: SessionTrackMapData;
  className?: string;
};

const SVG_WIDTH = 900;
const SVG_HEIGHT = 600;
const PADDING = 72;
const CORNER_RADIUS = 16;

function cn(...values: Array<string | undefined | false | null>) {
  return values.filter(Boolean).join(" ");
}

function formatLapTime(value?: string) {
  if (!value || value === "NaT") {
    return "—";
  }

  return value.replace("0 days ", "");
}

function createScaler(bounds: SessionTrackMapData["bounds"]) {
  const width = Math.max(bounds.maxX - bounds.minX, 1);
  const height = Math.max(bounds.maxY - bounds.minY, 1);

  const drawableWidth = SVG_WIDTH - PADDING * 2;
  const drawableHeight = SVG_HEIGHT - PADDING * 2;
  const scale = Math.min(drawableWidth / width, drawableHeight / height);

  const scaledWidth = width * scale;
  const scaledHeight = height * scale;

  const offsetX = (SVG_WIDTH - scaledWidth) / 2;
  const offsetY = (SVG_HEIGHT - scaledHeight) / 2;

  return (point: TrackPoint) => {
    const normalizedX = (point.x - bounds.minX) * scale;
    const normalizedY = (point.y - bounds.minY) * scale;

    return {
      x: offsetX + normalizedX,
      y: SVG_HEIGHT - (offsetY + normalizedY),
    };
  };
}

export function SessionTrackMap({
  data,
  className,
}: SessionTrackMapProps) {
  const transformed = useMemo(() => {
    const scalePoint = createScaler(data.bounds);

    const trackPath = data.track
      .map((point, index) => {
        const scaled = scalePoint(point);
        return `${index === 0 ? "M" : "L"} ${scaled.x.toFixed(2)} ${scaled.y.toFixed(2)}`;
      })
      .join(" ");

    const corners = data.corners.map((corner) => ({
      ...corner,
      scaledTrack: scalePoint(corner.track),
      scaledLabel: scalePoint(corner.labelPosition),
    }));

    return {
      trackPath,
      corners,
    };
  }, [data]);

  const hasTrack = data.track.length > 1;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border/70 bg-card text-card-foreground",
        className,
      )}
    >
      <div className="flex flex-col gap-2 border-b border-border/70 px-6 py-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">Track map</h2>
          <p className="text-sm text-muted-foreground">
            {data.eventName || data.location || "Session track"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="rounded-md border border-border/70 px-2 py-1">
            {data.sessionType}
          </span>
          <span className="rounded-md border border-border/70 px-2 py-1">
            Source: {data.source ?? "backend"}
          </span>
          {data.fastestLap?.driver ? (
            <span className="rounded-md border border-border/70 px-2 py-1">
              Fastest lap: {data.fastestLap.driver} •{" "}
              {formatLapTime(data.fastestLap.lapTime)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {hasTrack ? (
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Track map for ${data.eventName || data.location}`}
          >
            <rect
              x="0"
              y="0"
              width={SVG_WIDTH}
              height={SVG_HEIGHT}
              fill="transparent"
            />

            <path
              d={transformed.trackPath}
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth="14"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.35"
            />

            <path
              d={transformed.trackPath}
              fill="none"
              stroke="hsl(var(--foreground))"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {transformed.corners.map((corner) => (
              <g key={`${corner.number}-${corner.letter}-${corner.label}`}>
                <line
                  x1={corner.scaledTrack.x}
                  y1={corner.scaledTrack.y}
                  x2={corner.scaledLabel.x}
                  y2={corner.scaledLabel.y}
                  stroke="hsl(var(--muted-foreground))"
                  strokeWidth="2"
                  opacity="0.7"
                />
                <circle
                  cx={corner.scaledLabel.x}
                  cy={corner.scaledLabel.y}
                  r={CORNER_RADIUS}
                  fill="hsl(var(--foreground))"
                />
                <text
                  x={corner.scaledLabel.x}
                  y={corner.scaledLabel.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="hsl(var(--background))"
                  fontSize="12"
                  fontWeight="700"
                >
                  {corner.label}
                </text>
              </g>
            ))}
          </svg>
        ) : (
          <div className="flex min-h-56 items-center justify-center rounded-lg border border-dashed border-border/70 text-sm text-muted-foreground">
            Track map data is not available for this session.
          </div>
        )}
      </div>
    </div>
  );
}

export default SessionTrackMap;
