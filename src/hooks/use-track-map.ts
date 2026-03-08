"use client";

import { useCallback, useEffect, useState } from "react";

import { api } from "@/lib/api/client";
import type { SessionType } from "@/hooks/use-session-results";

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

export type TrackBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export type TrackMapResponse = {
  year: number;
  round: number;
  sessionType: SessionType;
  eventName: string;
  location: string;
  rotation: number;
  source?: "cache" | "fastf1";
  fastestLap: {
    driver: string;
    lapTime: string;
  };
  track: TrackPoint[];
  corners: TrackCorner[];
  bounds: TrackBounds;
};

export type UseTrackMapOptions = {
  year: number;
  round: number;
  type: SessionType;
  immediate?: boolean;
};

export type UseTrackMapResult = {
  isLoading: boolean;
  onLoaded: boolean;
  onError: string | null;
  data: TrackMapResponse | null;
  load: (
    overrides?: Partial<Pick<UseTrackMapOptions, "year" | "round" | "type">>,
  ) => Promise<TrackMapResponse>;
};

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) {
      return message;
    }
  }

  return "Failed to load track map.";
}

export function useTrackMap(
  options: UseTrackMapOptions,
): UseTrackMapResult {
  const { year, round, type, immediate = true } = options;

  const [isLoading, setIsLoading] = useState(immediate);
  const [onLoaded, setOnLoaded] = useState(false);
  const [onError, setOnError] = useState<string | null>(null);
  const [data, setData] = useState<TrackMapResponse | null>(null);

  const load = useCallback<UseTrackMapResult["load"]>(
    async (overrides = {}) => {
      const requestYear = overrides.year ?? year;
      const requestRound = overrides.round ?? round;
      const requestType = overrides.type ?? type;

      try {
        setIsLoading(true);
        setOnError(null);

        const response = await api.get<TrackMapResponse>(
          `/track/${requestYear}/${requestRound}/${requestType}`,
        );

        setData(response.data);
        setOnLoaded(true);

        return response.data;
      } catch (error) {
        setOnLoaded(false);
        setOnError(getErrorMessage(error));
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [year, round, type],
  );

  useEffect(() => {
    if (!immediate) {
      setIsLoading(false);
      return;
    }

    load().catch(() => undefined);
  }, [immediate, load]);

  return {
    isLoading,
    onLoaded,
    onError,
    data,
    load,
  };
}
