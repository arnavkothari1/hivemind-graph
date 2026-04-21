"use client";

import { useState, useCallback, useRef } from "react";
import type { CascadeResponse, GraphNode, GraphEdge } from "@/lib/types";
import { fetchCascade } from "@/lib/api";

interface GraphDataState {
  nodes: GraphNode[];
  edges: GraphEdge[];
  cascade: CascadeResponse | null;
  loading: boolean;
  error: string | null;
}

interface UseGraphDataResult extends GraphDataState {
  loadCascade: (entityId: string) => Promise<void>;
  setGraphData: (nodes: GraphNode[], edges: GraphEdge[]) => void;
  reset: () => void;
}

const EMPTY: GraphDataState = {
  nodes: [],
  edges: [],
  cascade: null,
  loading: false,
  error: null,
};

export function useGraphData(): UseGraphDataResult {
  const [state, setState] = useState<GraphDataState>(EMPTY);
  const cacheRef = useRef<Map<string, CascadeResponse>>(new Map());

  const loadCascade = useCallback(async (entityId: string) => {
    if (cacheRef.current.has(entityId)) {
      setState((s) => ({ ...s, cascade: cacheRef.current.get(entityId)! }));
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetchCascade(entityId);
      cacheRef.current.set(entityId, data);
      setState((s) => ({ ...s, cascade: data, loading: false }));
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: String(err) }));
    }
  }, []);

  const setGraphData = useCallback((nodes: GraphNode[], edges: GraphEdge[]) => {
    setState((s) => ({ ...s, nodes, edges }));
  }, []);

  const reset = useCallback(() => setState(EMPTY), []);

  return { ...state, loadCascade, setGraphData, reset };
}
