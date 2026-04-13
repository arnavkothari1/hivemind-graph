import type { ExplorerDataset, ExplorerMode, GraphEdgeDatum, GraphNodeDatum } from "../types/graph";

export interface GraphRenderState {
  nodes: GraphNodeDatum[];
  edges: GraphEdgeDatum[];
}

export function getGraphRenderState(
  dataset: ExplorerDataset,
  mode: ExplorerMode,
  expandedNodeIds: string[],
): GraphRenderState {
  const visibleNodeMap = new Map(dataset.nodes.map((node) => [node.id, node]));
  const visibleEdgeMap = new Map(dataset.edges.map((edge) => [edge.id, edge]));

  const expansionTriggers =
    mode === "explore"
      ? Array.from(new Set(["event-export-controls", ...expandedNodeIds]))
      : expandedNodeIds;

  dataset.expansions
    .filter((expansion) => expansionTriggers.includes(expansion.triggerNodeId))
    .forEach((expansion) => {
      expansion.nodes.forEach((node) => visibleNodeMap.set(node.id, node));
      expansion.edges.forEach((edge) => visibleEdgeMap.set(edge.id, edge));
    });

  return {
    nodes: Array.from(visibleNodeMap.values()),
    edges: Array.from(visibleEdgeMap.values()),
  };
}
