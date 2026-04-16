export type GraphNodeKind = "event" | "holding" | "watcher";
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
  cascadeSummary: string[];
  impactScore?: string;
  categories?: string[];
  insight?: string;
}

export interface HoldingDetail {
  id: string;
  title: string;
  company?: string;
  summary: string;
  significance: string;
  dependencyPercent: string;
  switchingCost: string;
  pathExplanation: string;
  estimatedMove?: string;
  exposureLabel?: string;
  exposurePercent?: string;
  accentColor?: string;
  severityRank: number;
  severityScore: number;
  pathIds: string[];
}

export interface EdgeDetail {
  id: string;
  fromId: string;
  toId: string;
  fromLabel: string;
  toLabel: string;
  dependencyPercent: string;
  switchingCost: string;
  significance: string;
  pathExplanation: string;
  title?: string;
  estimatedWindow?: string;
  componentsOrServices?: string[];
}

export interface RelatedNodeDetail {
  id: string;
  title: string;
  typeLabel: string;
  summary: string;
  connectedIds: string[];
}

export type GraphFocusType = "event" | "holding" | "path" | "related_node";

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
  relatedNodeDetails: Record<string, RelatedNodeDetail>;
  expansions: GraphExpansion[];
}
