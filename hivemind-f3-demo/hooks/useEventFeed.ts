"use client";

import { useState, useEffect, useCallback } from "react";
import type { FeedCard } from "@/lib/types";
import { fetchFeed } from "@/lib/api";
import { MOCK_FEED } from "@/lib/mockData";

interface UseEventFeedResult {
  cards: FeedCard[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useEventFeed(portfolio = 1): UseEventFeedResult {
  const [cards, setCards]     = useState<FeedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    // Short-circuit to mock data if env flag is set (useful for CI / offline demos)
    if (process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true") {
      setCards(MOCK_FEED);
      setLoading(false);
      return;
    }

    try {
      const data = await fetchFeed(portfolio);
      setCards(Array.isArray(data) ? data : MOCK_FEED);
    } catch (err) {
      console.warn("[useEventFeed] API unavailable, using mock data:", err);
      setCards(MOCK_FEED);
    } finally {
      setLoading(false);
    }
  }, [portfolio]);

  useEffect(() => {
    load();
  }, [load]);

  return { cards, loading, error, refresh: load };
}
