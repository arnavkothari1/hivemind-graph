export type GraphNodeKind = "event" | "holding" | "sector" | "watcher";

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

export interface ExplorerDataset {
  event: EventBrief;
  nodes: GraphNodeDatum[];
  edges: GraphEdgeDatum[];
}
