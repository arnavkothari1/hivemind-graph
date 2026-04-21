import * as d3 from "d3";
import type { GraphNode, GraphEdge } from "./types";

// ─── Node sizing ──────────────────────────────────────────────────────────────

/** Spec:
 *  event source  → 36px
 *  portfolio     → 20 + (weight × 40)   e.g. NVDA 35% → 34px, INTC 10% → 24px
 *  non-portfolio → 14px
 */
export function nodeRadius(node: GraphNode): number {
  if (node.isEventSource) return 36;
  if (node.portfolio) {
    const base       = Math.round(20 + (node.weight ?? 0) * 40);
    // Hop 2 = -4px, Hop 3 = -8px (radiates depth from event source)
    const hopPenalty = node.hop === 2 ? 4 : node.hop === 3 ? 8 : 0;
    return Math.max(14, base - hopPenalty);
  }
  return 14;
}

// ─── Node colors ──────────────────────────────────────────────────────────────

export function nodeStrokeColor(node: GraphNode): string {
  if (node.isEventSource)   return "#FF4444";
  if (node.isCascadeTarget) return "#FF4444";
  if (node.portfolio)       return "#00E5CC";
  return "#3A3F47";
}

export function nodeFillColor(node: GraphNode): string {
  if (node.isEventSource) return "transparent";
  if (node.isCascadeTarget) {
    const a = 0.15 + (node.cascadeSignalStrength ?? 0.5) * 0.55;
    return hexToRgba("#FF4444", Math.min(a, 0.7));
  }
  if (node.portfolio) {
    const a = 0.12 + (node.weight ?? 0.1) * 0.4;
    return hexToRgba("#00E5CC", Math.min(a, 0.5));
  }
  return "#2A2F38";
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
}

// ─── Edge colors ──────────────────────────────────────────────────────────────

/** Cascade edge color by type + significance:
 *  SUPPLIED_BY critical   → #FF4444
 *  SUPPLIED_BY important  → #F59E0B
 *  PARTNER_JV             → #00E5CC
 *  Other cascade          → #F59E0B
 *  Non-cascade            → #2A2F38
 */
export function edgeCascadeColor(edge: GraphEdge): string {
  if (!edge.isCascadePath) return "#2A2F38";
  if (edge.type === "PARTNER_JV") return "#00E5CC";
  if (edge.significance === "critical")  return "#FF4444";
  if (edge.significance === "important") return "#F59E0B";
  return "#F59E0B";
}

export function edgeBaseOpacity(edge: GraphEdge, cascadeActive: boolean): number {
  if (edge.isCascadePath) return 0.85;
  return cascadeActive ? 0.12 : 0.55;
}

// ─── Simulation factory ───────────────────────────────────────────────────────

export interface SimulationConfig {
  width: number;
  height: number;
  chargeStrength?: number;
  linkDistance?: number;
}

export function createSimulation(
  nodes: GraphNode[],
  edges: GraphEdge[],
  config: SimulationConfig
): d3.Simulation<GraphNode, GraphEdge> {
  const {
    width,
    height,
    chargeStrength = -500,
    linkDistance  = 130,
  } = config;

  return d3
    .forceSimulation<GraphNode>(nodes)
    .force(
      "link",
      d3
        .forceLink<GraphNode, GraphEdge>(edges)
        .id((d) => d.id)
        .distance((link) => {
          if ((link as GraphEdge).isCascadePath) return linkDistance * 0.85;
          return linkDistance;
        })
        .strength((link) => {
          const e = link as GraphEdge;
          if (e.significance === "critical")  return 0.9;
          if (e.significance === "important") return 0.65;
          return 0.35;
        })
    )
    .force("charge", d3.forceManyBody().strength(chargeStrength))
    .force("center",  d3.forceCenter(width / 2, height / 2).strength(0.04))
    .force(
      "collision",
      d3.forceCollide<GraphNode>()
        .radius((d) => nodeRadius(d as GraphNode) + 12)
        .strength(0.85)
    )
    .alphaDecay(0.022)
    .velocityDecay(0.38);
}

// ─── Arrowhead marker id ──────────────────────────────────────────────────────

export type ArrowKind = "cascade-red" | "cascade-amber" | "cascade-cyan" | "normal";

export function arrowIdForEdge(edge: GraphEdge): string {
  if (!edge.isCascadePath) return "arrow-normal";
  if (edge.type === "PARTNER_JV") return "arrow-cascade-cyan";
  if (edge.significance === "critical") return "arrow-cascade-red";
  return "arrow-cascade-amber";
}

// ─── Fit-view helper ──────────────────────────────────────────────────────────

export function computeFitTransform(
  nodes: GraphNode[],
  width: number,
  height: number,
  padding = 80
): d3.ZoomTransform {
  if (!nodes.length) return d3.zoomIdentity;

  const xs = nodes.map((n) => n.x ?? 0);
  const ys = nodes.map((n) => n.y ?? 0);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const gw = maxX - minX || 1;
  const gh = maxY - minY || 1;

  const scale = Math.min(
    (width  - padding * 2) / gw,
    (height - padding * 2) / gh,
    2.5
  );

  const tx = (width  - gw * scale) / 2 - minX * scale;
  const ty = (height - gh * scale) / 2 - minY * scale;

  return d3.zoomIdentity.translate(tx, ty).scale(scale);
}
