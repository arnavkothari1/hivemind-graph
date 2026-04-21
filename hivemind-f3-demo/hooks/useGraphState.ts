"use client";

import { useState, useCallback } from "react";
import type { GraphViewState, GraphInitPayload } from "@/lib/types";
import { defaultGraphViewState } from "@/lib/types";

interface UseGraphStateResult {
  state: GraphViewState;
  enterEventMode:  (payload: GraphInitPayload) => void;
  exitEventMode:   () => void;
  selectNode:      (nodeId: string | null) => void;
  hoverNode:       (nodeId: string | null) => void;
  toggleCascade:   () => void;
  setZoom:         (level: number) => void;
}

export function useGraphState(): UseGraphStateResult {
  const [state, setState] = useState<GraphViewState>(defaultGraphViewState);

  const enterEventMode = useCallback((payload: GraphInitPayload) => {
    setState({
      mode: "event_cascade",
      payload,
      selectedNodeId: payload.center_entity_id,
      hoveredNodeId: null,
      cascadeFilterActive: true,
      zoomLevel: 1,
    });
  }, []);

  const exitEventMode = useCallback(() => {
    setState(defaultGraphViewState);
  }, []);

  const selectNode = useCallback((nodeId: string | null) => {
    setState((s) => ({ ...s, selectedNodeId: nodeId }));
  }, []);

  const hoverNode = useCallback((nodeId: string | null) => {
    setState((s) => ({ ...s, hoveredNodeId: nodeId }));
  }, []);

  const toggleCascade = useCallback(() => {
    setState((s) => ({ ...s, cascadeFilterActive: !s.cascadeFilterActive }));
  }, []);

  const setZoom = useCallback((level: number) => {
    setState((s) => ({ ...s, zoomLevel: level }));
  }, []);

  return { state, enterEventMode, exitEventMode, selectNode, hoverNode, toggleCascade, setZoom };
}
