// ─── Graph primitives ────────────────────────────────────────────────────────

export interface GraphNode {
  id: string;
  label: string;
  name?: string;
  type?: string;
  sector?: string;
  industry?: string;
  portfolio?: boolean;
  weight?: number;
  article_entity?: boolean;
  // Visual state (set by app, not API)
  isEventSource?: boolean;
  isCascadeTarget?: boolean;
  cascadeSignalStrength?: number;
  hop?: number;                    // cascade hop distance (1 = direct supplier)
  // D3 simulation state
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
  vx?: number;
  vy?: number;
  index?: number;
}

export interface GraphEdge {
  source: string | GraphNode;
  target: string | GraphNode;
  type: "SUPPLIED_BY" | "SUPPLIES_TO" | "COMPETES_WITH" | "PARTNER_JV" | "SUBSIDIARY_OF";
  significance: "critical" | "important" | "notable";
  switching_cost?: "prohibitive" | "high" | "moderate" | "low";
  single_source?: boolean;
  revenue_dependency_pct?: {
    source_to_target?: { min: number; max: number } | null;
    target_to_source?: { min: number; max: number } | null;
  };
  components_or_services?: string;
  affected_segments?: string[];
  // Visual state
  isCascadePath?: boolean;
  cascadeSignalStrength?: number;
  index?: number;
}

// ─── Cascade ─────────────────────────────────────────────────────────────────

export interface CascadeHit {
  entity_id: string;
  hop: number;
  signal_strength: number;
  impact_type: "supply_disruption" | "revenue_loss";
  path: string[];
  edge_detail?: EdgeDetail[];       // first edge on the cascade path
  common_name?: string;
  display_name?: string;
}

export interface CascadeResponse {
  source_entity: string;
  supply_disruption: CascadeHit[];
  revenue_loss?: CascadeHit[];
}

// ─── Portfolio / feed ─────────────────────────────────────────────────────────

export interface EdgeDetail {
  from: string;
  to: string;
  relationship_type: string;
  significance: string;
  components_or_services?: string;
  switching_cost?: string;
  single_source?: boolean;
  revenue_dependency_pct?: {
    source_to_target?: { min: number; max: number } | null;
    target_to_source?: { min: number; max: number } | null;
  };
}

export interface PortfolioHolding {
  ticker: string;
  name: string;
  signal_strength: number;
  hop: number;
  edge_detail: EdgeDetail[];
}

export interface FeedCard {
  article_id: number;
  title: string;
  source: string;
  published_at: string;
  url: string;
  signal_type: string;
  signal_direction: "POSITIVE" | "NEGATIVE" | "NEUTRAL";
  signal_magnitude: "minor" | "moderate" | "major" | "critical";
  evidence?: string;
  feed_score: number;
  severity: string;
  holdings_affected: PortfolioHolding[];
  holdings_affected_count: number;
  cascade_summary: {
    sources: string[];
    total_affected: number;
    portfolio_hits: PortfolioHolding[];
  };
  subgraph: {
    nodes: GraphNode[];
    edges: GraphEdge[];
    node_count: number;
    edge_count: number;
  };
}

// ─── Graph init payload (Feature 3) ──────────────────────────────────────────

export interface GraphInitPayload {
  mode: "event_cascade";
  center_entity_id: string;
  center_entity_name: string;
  highlighted_entity_ids: string[];
  cascade_paths: CascadeHit[];
  subgraph: { nodes: GraphNode[]; edges: GraphEdge[] };
  event_context: {
    headline: string;
    signal_type: string;
    signal_direction: string;
    signal_magnitude: string;
    timestamp: string;
    source: string;
    holdings_affected_count: number;
  };
}

// ─── Graph explorer view state ────────────────────────────────────────────────

export type GraphMode = "free" | "event_cascade";

export interface GraphViewState {
  mode: GraphMode;
  payload: GraphInitPayload | null;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  cascadeFilterActive: boolean;
  zoomLevel: number;
}

export const defaultGraphViewState: GraphViewState = {
  mode: "free",
  payload: null,
  selectedNodeId: null,
  hoveredNodeId: null,
  cascadeFilterActive: false,
  zoomLevel: 1,
};

// ─── Entity profile ───────────────────────────────────────────────────────────

export interface EntityProfile {
  entity_id: string;
  name: string;
  common_name?: string;
  type?: string;
  sector?: string;
  industry?: string;
  description?: string;
  market_cap?: number;
  headquarters?: string;
}
