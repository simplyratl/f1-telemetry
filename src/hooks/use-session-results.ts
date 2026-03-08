"use client";

import { useCallback, useEffect, useState } from "react";

import { api } from "@/lib/api/client";

export type SessionType = "P" | "Q" | "R";

export type SessionResultItem = {
  driver_number: string;
  position: number;
  laps: number;
  time: string;
  code: string;
  name: string;
  team: string;
};

export type SessionWeatherItem = {
  time: string;
  airTemperature: number;
  trackTemperature: number;
  humidity: number;
  pressure: number;
  rainfall: boolean;
  windDirection: number;
  windSpeed: number;
};

export type SessionResultsResponse = {
  results: SessionResultItem[];
  total_laps: number;
  weather: SessionWeatherItem[];
};

export type UseSessionResultsOptions = {
  year: number;
  round: number;
  type: SessionType;
  immediate?: boolean;
};

export type UseSessionResultsResult = {
  isLoading: boolean;
  onLoaded: boolean;
  onError: string | null;
  data: SessionResultsResponse | null;
  load: (
    overrides?: Partial<
      Pick<UseSessionResultsOptions, "year" | "round" | "type">
    >,
  ) => Promise<SessionResultsResponse>;
};

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) {
      return message;
    }
  }

  return "Failed to load session results.";
}

export function useSessionResults(
  options: UseSessionResultsOptions,
): UseSessionResultsResult {
  const { year, round, type, immediate = true } = options;

  const [isLoading, setIsLoading] = useState(immediate);
  const [onLoaded, setOnLoaded] = useState(false);
  const [onError, setOnError] = useState<string | null>(null);
  const [data, setData] = useState<SessionResultsResponse | null>(null);

  const load = useCallback<UseSessionResultsResult["load"]>(
    async (overrides = {}) => {
      const requestYear = overrides.year ?? year;
      const requestRound = overrides.round ?? round;
      const requestType = overrides.type ?? type;

      try {
        setIsLoading(true);
        setOnError(null);

        const response = await api.get<SessionResultsResponse>(
          `/sessions/${requestYear}/${requestRound}/${requestType}`,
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
