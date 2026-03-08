"use client";

import { useCallback, useEffect, useState } from "react";

import { api } from "@/lib/api/client";

export type ScheduleItem = {
  round: number;
  name: string;
  location: string;
  date: string;
  canWatch: boolean;
};

export type UseScheduleOptions = {
  immediate?: boolean;
};

export function useSchedule(options: UseScheduleOptions = {}) {
  const { immediate = true } = options;

  const [isLoading, setIsLoading] = useState(immediate);
  const [onLoaded, setOnLoaded] = useState(false);
  const [onError, setOnError] = useState<string | null>(null);
  const [data, setData] = useState<ScheduleItem[]>([]);

  const load = useCallback(async () => {
    try {
      setIsLoading(true);
      setOnError(null);

      const response = await api.get<ScheduleItem[]>("/schedule/2026");

      setData(response.data);
      setOnLoaded(true);

      return response.data;
    } catch (error) {
      setOnLoaded(false);
      setOnError("Failed to load schedule.");
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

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
