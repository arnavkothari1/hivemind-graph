export type GraphNodeKind = "event" | "holding" | "sector" | "watcher";
export type ExplorerMode = "cascade" | "explore";

export interface GraphNodeDatum {
  id: string;
  label: string;
  kind: GraphNodeKind;
  x: number;
  y: number;
  description: string;
  emphasis?: "primary" | "secondary";
}

export interface GraphEdgeDatum {
  id: string;
  source: string;
  target: string;
  label: string;
  strength: "high" | "medium" | "low";
  cascade: boolean;
}

export interface EventBrief {
  title: string;
  severity: string;
  timestamp: string;
  summary: string;
  narrative: string[];
}

export interface HoldingDetail {
  id: string;
  title: string;
  summary: string;
  significance: string;
  dependencyPercent: string;
  switchingCost: string;
  pathExplanation: string;
}

export interface EdgeDetail {
  id: string;
  dependencyPercent: string;
  switchingCost: string;
  significance: string;
  pathExplanation: string;
}

export type GraphFocusType = "event" | "holding" | "edge";

export interface GraphFocus {
  type: GraphFocusType;
  id: string;
}

export interface GraphExpansion {
  triggerNodeId: string;
  nodes: GraphNodeDatum[];
  edges: GraphEdgeDatum[];
}

export interface ExplorerDataset {
  event: EventBrief;
  nodes: GraphNodeDatum[];
  edges: GraphEdgeDatum[];
  holdingDetails: Record<string, HoldingDetail>;
  edgeDetails: Record<string, EdgeDetail>;
  expansions: GraphExpansion[];
}
