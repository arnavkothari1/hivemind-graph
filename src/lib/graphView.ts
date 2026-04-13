import type { ExplorerDataset, GraphEdgeDatum, GraphNodeDatum } from "../types/graph";

export interface GraphViewModel {
  nodes: GraphNodeDatum[];
  edges: GraphEdgeDatum[];
}

export function buildGraphView(
  dataset: ExplorerDataset,
  expandedNodeIds: string[],
): GraphViewModel {
  const expansionSet = new Set(expandedNodeIds);
  const extraNodes: GraphNodeDatum[] = [];
  const extraEdges: GraphEdgeDatum[] = [];

  for (const expansion of dataset.expansions) {
    if (!expansionSet.has(expansion.triggerNodeId)) {
      continue;
    }

    extraNodes.push(...expansion.nodes);
    extraEdges.push(...expansion.edges);
  }

  return {
    nodes: [...dataset.nodes, ...extraNodes],
    edges: [...dataset.edges, ...extraEdges],
  };
}
