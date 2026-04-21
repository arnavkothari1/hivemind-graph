"use client";

/**
 * CascadeHighlighter — a logic-only component (renders null) that applies
 * cascade visual state onto cloned node/edge arrays.
 *
 * Usage: call `applyCascadeState(nodes, edges, payload)` before passing data
 * to the D3 simulation. This keeps all cascade-coloring logic in one place.
 */

import type { GraphNode, GraphEdge, GraphInitPayload } from "@/lib/types";

export function applyCascadeState(
  nodes: GraphNode[],
  edges: GraphEdge[],
  payload: GraphInitPayload | null
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  if (!payload) {
    // Strip any leftover cascade state
    return {
      nodes: nodes.map((n) => ({
        ...n,
        isEventSource: false,
        isCascadeTarget: false,
        cascadeSignalStrength: undefined,
      })),
      edges: edges.map((e) => ({
        ...e,
        isCascadePath: false,
        cascadeSignalStrength: undefined,
      })),
    };
  }

  const hitMap = new Map<string, number>(
    payload.cascade_paths.map((h) => [h.entity_id, h.signal_strength])
  );
  const hopMap = new Map<string, number>(
    payload.cascade_paths.map((h) => [h.entity_id, h.hop])
  );
  const pathEdgeSet = new Set<string>(
    payload.cascade_paths.flatMap((h) => {
      const pairs: string[] = [];
      for (let i = 0; i < h.path.length - 1; i++) {
        pairs.push(`${h.path[i]}->${h.path[i + 1]}`);
        pairs.push(`${h.path[i + 1]}->${h.path[i]}`); // bidirectional lookup
      }
      return pairs;
    })
  );

  const enrichedNodes = nodes.map((n) => ({
    ...n,
    isEventSource:         n.id === payload.center_entity_id,
    isCascadeTarget:       hitMap.has(n.id),
    cascadeSignalStrength: hitMap.get(n.id),
    hop:                   hopMap.get(n.id),
  }));

  const enrichedEdges = edges.map((e) => {
    const srcId = typeof e.source === "string" ? e.source : (e.source as GraphNode).id;
    const tgtId = typeof e.target === "string" ? e.target : (e.target as GraphNode).id;
    const key1 = `${srcId}->${tgtId}`;
    const key2 = `${tgtId}->${srcId}`;
    const isPath = pathEdgeSet.has(key1) || pathEdgeSet.has(key2);
    const signalStrength = isPath
      ? (hitMap.get(srcId) ?? hitMap.get(tgtId))
      : undefined;

    return {
      ...e,
      isCascadePath:        isPath,
      cascadeSignalStrength: signalStrength,
    };
  });

  return { nodes: enrichedNodes, edges: enrichedEdges };
}

// React component form (renders nothing — convenience wrapper)
export function CascadeHighlighter() {
  return null;
}
