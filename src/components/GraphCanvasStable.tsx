import { useMemo } from "react";
import * as d3 from "d3";
import type { GraphViewModel } from "../lib/graphView";
import type { ExplorerMode, GraphEdgeDatum, GraphFocus, GraphNodeDatum } from "../types/graph";

interface GraphCanvasStableProps {
  data: GraphViewModel;
  mode: ExplorerMode;
  activeFocus: GraphFocus | null;
  hoverFocus: GraphFocus | null;
  onNodeHover: (nodeId: string | null) => void;
  onEdgeHover: (edgeId: string | null) => void;
  onNodeClick: (nodeId: string) => void;
  onEdgeClick: (edgeId: string) => void;
}

const CANVAS_WIDTH = 1120;
const CANVAS_HEIGHT = 560;
const LAYOUT_OFFSET_X = 34;
const LAYOUT_OFFSET_Y = 28;
const EVENT_RADIUS = 104;
const HOLDING_WIDTH = 188;
const HOLDING_HEIGHT = 94;
const CONTEXT_WIDTH = 126;
const CONTEXT_HEIGHT = 52;
const EVENT_NODE_ID = "event-export-controls";
const TRANSITION = "opacity 240ms ease-out, stroke-width 240ms ease-out, transform 240ms ease-out";

const labelLines = (node: GraphNodeDatum) =>
  node.kind === "event" ? ["Export", "Controls"] : node.label.split(" ");

const holdingNote = (id: string) => {
  switch (id) {
    case "holding-vector":
      return "Components delayed";
    case "holding-atlas":
      return "Procurement repricing";
    default:
      return "Revenue licensing risk";
  }
};

const nodeLeftX = (node: GraphNodeDatum) => {
  if (node.kind === "event") return node.x - EVENT_RADIUS + 18;
  if (node.kind === "holding") return node.x - HOLDING_WIDTH / 2 + 4;
  return node.x - CONTEXT_WIDTH / 2 + 4;
};

const nodeRightX = (node: GraphNodeDatum) => {
  if (node.kind === "event") return node.x + EVENT_RADIUS - 18;
  if (node.kind === "holding") return node.x + HOLDING_WIDTH / 2 - 8;
  return node.x + CONTEXT_WIDTH / 2 - 4;
};

const edgeAnchors = (edge: GraphEdgeDatum, nodesById: Map<string, GraphNodeDatum>) => {
  const source = nodesById.get(edge.source);
  const target = nodesById.get(edge.target);
  if (!source || !target) return null;

  const startX = source.x <= target.x ? nodeRightX(source) : nodeLeftX(source);
  const endX = source.x <= target.x ? nodeLeftX(target) : nodeRightX(target);
  return { startX, startY: source.y, endX, endY: target.y };
};

const edgePath = (edge: GraphEdgeDatum, nodesById: Map<string, GraphNodeDatum>) => {
  const anchors = edgeAnchors(edge, nodesById);
  if (!anchors) return "";

  const { startX, startY, endX, endY } = anchors;
  const midX = (startX + endX) / 2;
  const bend = endY < startY ? -42 : 42;
  const line = d3.path();
  line.moveTo(startX, startY);
  line.bezierCurveTo(midX - 26, startY + bend, midX + 38, endY - bend / 2, endX, endY);
  return line.toString();
};

const edgeLabelPosition = (edge: GraphEdgeDatum, nodesById: Map<string, GraphNodeDatum>) => {
  const anchors = edgeAnchors(edge, nodesById);
  if (!anchors) return { x: 0, y: 0 };

  const { startX, startY, endX, endY } = anchors;
  return {
    x: (startX + endX) / 2,
    y: (startY + endY) / 2 + (endY < startY ? -20 : 20),
  };
};

const edgeTouches = (edge: GraphEdgeDatum, focus: GraphFocus) =>
  focus.type === "edge" ? edge.id === focus.id : edge.source === focus.id || edge.target === focus.id;

const nodeRelated = (nodeId: string, edges: GraphEdgeDatum[], focus: GraphFocus) => {
  if (focus.type === "edge") {
    const edge = edges.find((entry) => entry.id === focus.id);
    return Boolean(edge && (edge.source === nodeId || edge.target === nodeId));
  }

  return (
    nodeId === focus.id ||
    edges.some(
      (edge) =>
        (edge.source === focus.id && edge.target === nodeId) ||
        (edge.target === focus.id && edge.source === nodeId),
    )
  );
};

export function GraphCanvasStable({
  data,
  mode,
  activeFocus,
  hoverFocus,
  onNodeHover,
  onEdgeHover,
  onNodeClick,
  onEdgeClick,
}: GraphCanvasStableProps) {
  const nodesById = useMemo(
    () => new Map(data.nodes.map((node) => [node.id, node])),
    [data.nodes],
  );
  const displayFocus = activeFocus ?? hoverFocus;

  const edgeModels = useMemo(
    () =>
      data.edges.map((edge) => ({
        edge,
        path: edgePath(edge, nodesById),
        label: edgeLabelPosition(edge, nodesById),
      })),
    [data.edges, nodesById],
  );

  const edgeOpacity = (edge: GraphEdgeDatum) => {
    if (!displayFocus) return mode === "explore" ? (edge.cascade ? 0.56 : 0.28) : edge.cascade ? 1 : 0.1;
    if (displayFocus.type === "edge") return edge.id === displayFocus.id ? 1 : 0.04;
    if (displayFocus.type === "holding") {
      if (edgeTouches(edge, displayFocus)) return edge.cascade ? 1 : 0.82;
      return edge.source === EVENT_NODE_ID ? 0.08 : 0.04;
    }
    return edgeTouches(edge, displayFocus) ? (edge.cascade ? 1 : 0.84) : 0.05;
  };

  const edgeWidth = (edge: GraphEdgeDatum) => {
    if (!displayFocus) return edge.cascade ? 3.6 : 1.5;
    if (displayFocus.type === "edge" && edge.id === displayFocus.id) return 5;
    if (edgeTouches(edge, displayFocus)) return edge.cascade ? 4.4 : 2.6;
    return edge.cascade ? 2.1 : 1.1;
  };

  const nodeOpacity = (node: GraphNodeDatum) => {
    if (!displayFocus) return mode === "explore" ? (node.kind === "sector" || node.kind === "watcher" ? 0.76 : 1) : node.kind === "sector" || node.kind === "watcher" ? 0.42 : 1;
    if (displayFocus.type === "edge") return nodeRelated(node.id, data.edges, displayFocus) ? 1 : 0.16;
    if (displayFocus.type === "holding") {
      if (node.id === EVENT_NODE_ID || node.id === displayFocus.id) return 1;
      if (nodeRelated(node.id, data.edges, displayFocus)) return node.kind === "sector" || node.kind === "watcher" ? 0.84 : 1;
      return node.kind === "holding" ? 0.2 : 0.12;
    }
    if (node.id === displayFocus.id) return 1;
    if (nodeRelated(node.id, data.edges, displayFocus)) return node.kind === "sector" || node.kind === "watcher" ? 0.84 : 1;
    return node.kind === "holding" ? 0.18 : 0.12;
  };

  const nodeScale = (node: GraphNodeDatum) => {
    if (!displayFocus) return 1;
    if (displayFocus.type === "edge") return nodeRelated(node.id, data.edges, displayFocus) ? 1.02 : 0.985;
    if (node.id === displayFocus.id) return node.kind === "event" ? 1.03 : 1.02;
    return nodeRelated(node.id, data.edges, displayFocus) ? 1.01 : 0.985;
  };

  return (
    <div data-testid="graph-canvas" className="relative overflow-hidden rounded-[28px] border border-[#221e14] bg-[#070806] shadow-panel">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(109,211,255,0.06),transparent_20%),radial-gradient(circle_at_bottom_right,rgba(242,153,74,0.06),transparent_22%)]" />
      <div className="absolute left-6 top-6 z-20 flex items-center gap-3">
        <div className="rounded-full border border-[#5b4a25] bg-[#17130b] px-4 py-2 text-[11px] uppercase tracking-[0.24em] text-[#bca56f]">Entry state</div>
        <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-white/40">Fixed positions</div>
      </div>
      <svg viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`} className="relative z-10 h-[560px] w-full" aria-label="Event-triggered graph explorer">
        <defs>
          <filter id="event-glow"><feGaussianBlur stdDeviation="11" /></filter>
          <marker id="edge-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#cabb71" opacity="0.95" />
          </marker>
          <linearGradient id="cascade-gradient">
            <stop offset="0%" stopColor="#f19142" />
            <stop offset="48%" stopColor="#d5b96f" />
            <stop offset="100%" stopColor="#9ad876" />
          </linearGradient>
          <linearGradient id="holding-gradient">
            <stop offset="0%" stopColor="#d9f29a" />
            <stop offset="100%" stopColor="#a9d66a" />
          </linearGradient>
        </defs>
        <rect width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#070806" />
        <ellipse cx="134" cy="286" rx="112" ry="194" fill="rgba(84, 97, 90, 0.06)" />
        <ellipse cx="422" cy="286" rx="214" ry="194" fill="rgba(175, 113, 45, 0.08)" />
        <ellipse cx="826" cy="290" rx="238" ry="194" fill="rgba(96, 126, 70, 0.075)" />
        <g transform={`translate(${LAYOUT_OFFSET_X},${LAYOUT_OFFSET_Y})`}>
          <text x="34" y="74" fill="#70786d" fontSize="11" fontWeight="600" letterSpacing="0.18em">CONTEXT</text>
          <text x="336" y="74" fill="#d0ac72" fontSize="11" fontWeight="700" letterSpacing="0.18em">TRIGGER</text>
          <text x="742" y="74" fill="#b7cb81" fontSize="11" fontWeight="700" letterSpacing="0.18em">AFFECTED HOLDINGS</text>

          {edgeModels.filter(({ edge }) => edgeOpacity(edge) > 0.18).map(({ edge, path }) => (
            <path key={`${edge.id}-shadow`} d={path} fill="none" stroke="rgba(224, 188, 110, 0.18)" strokeWidth={edge.cascade ? 10 : 6} strokeLinecap="round" opacity={edgeOpacity(edge) * 0.72} style={{ transition: TRANSITION }} />
          ))}

          {edgeModels.map(({ edge, path, label }) => {
            const labelOpacity = Math.max(edgeOpacity(edge), displayFocus?.type === "edge" && displayFocus.id === edge.id ? 1 : 0.14);
            return (
              <g key={edge.id}>
                <path d={path} fill="none" stroke={edge.cascade ? "url(#cascade-gradient)" : "#3f5147"} strokeWidth={edgeWidth(edge)} strokeLinecap="round" strokeDasharray={edge.cascade ? "0" : "5 10"} markerEnd={edgeOpacity(edge) > 0.18 ? "url(#edge-arrow)" : undefined} opacity={edgeOpacity(edge)} style={{ transition: TRANSITION }} />
                <path data-testid={`edge-${edge.id}`} d={path} fill="none" stroke="transparent" strokeWidth="22" onMouseEnter={() => onEdgeHover(edge.id)} onMouseLeave={() => onEdgeHover(null)} onClick={() => onEdgeClick(edge.id)} style={{ cursor: "pointer" }} />
                <g transform={`translate(${label.x},${label.y})`} opacity={labelOpacity} style={{ transition: TRANSITION }}>
                  <rect x="-54" y="-13" width="108" height="24" rx="12" fill="rgba(9, 10, 8, 0.92)" stroke={edge.cascade ? "rgba(205, 171, 97, 0.36)" : "rgba(86, 106, 123, 0.18)"} strokeWidth="1" />
                  <text textAnchor="middle" dy="4" fill={edge.cascade ? "#f2eedf" : "#5f778d"} fontSize={edge.cascade ? "11.5" : "11"} fontWeight={edge.cascade ? "700" : "500"} letterSpacing={edge.cascade ? "0.01em" : "0"}>{edge.label}</text>
                </g>
              </g>
            );
          })}

          {data.nodes.map((node) => {
            const isHoldingActive = activeFocus?.type === "holding" && activeFocus.id === node.id;
            const isEventActive = activeFocus?.type === "event" && activeFocus.id === node.id;
            return (
              <g
                key={node.id}
                data-testid={`node-${node.id}`}
                transform={`translate(${node.x},${node.y}) scale(${nodeScale(node)})`}
                opacity={nodeOpacity(node)}
                onMouseEnter={() => onNodeHover(node.id)}
                onMouseLeave={() => onNodeHover(null)}
                onClick={() => {
                  if (node.kind === "event" || node.kind === "holding") onNodeClick(node.id);
                }}
                style={{ cursor: node.kind === "event" || node.kind === "holding" ? "pointer" : "default", transition: TRANSITION }}
              >
                {node.kind === "event" ? (
                  <>
                    <circle r={EVENT_RADIUS + 14} fill="rgba(242, 153, 74, 0.14)" filter="url(#event-glow)" />
                    <circle r={EVENT_RADIUS} fill="#ef8f3c" stroke="#ffe1c0" strokeWidth={isEventActive ? 3.4 : 2.6} />
                    <text textAnchor="middle" fill="#f5efe3" fontFamily="Georgia, 'Times New Roman', serif" fontSize="23" fontWeight="700">
                      {labelLines(node).map((line, index) => <tspan key={line} x="0" dy={index === 0 ? "-0.44em" : "0.96em"}>{line}</tspan>)}
                    </text>
                    <text textAnchor="middle" dy="46" fill="#7c6245" fontSize="11" fontWeight="600" letterSpacing="0.08em">POLICY EVENT</text>
                  </>
                ) : node.kind === "holding" ? (
                  <>
                    <rect x={-HOLDING_WIDTH / 2} y={-HOLDING_HEIGHT / 2} width={HOLDING_WIDTH} height={HOLDING_HEIGHT} rx="26" fill="rgba(164, 223, 114, 0.09)" stroke="rgba(220, 239, 186, 0.22)" strokeWidth={isHoldingActive ? 2.8 : 1} />
                    <rect x={-HOLDING_WIDTH / 2} y={-HOLDING_HEIGHT / 2} width={HOLDING_WIDTH} height={HOLDING_HEIGHT} rx="26" fill="url(#holding-gradient)" stroke="#edf7ca" strokeWidth={isHoldingActive ? 2.6 : 1.6} />
                    <text textAnchor="middle" y="-6" fill="#19230f" fontSize="14" fontWeight="700">
                      {labelLines(node).map((line, index) => <tspan key={line} x="0" dy={index === 0 ? "0" : "1.05em"}>{line}</tspan>)}
                    </text>
                    <text textAnchor="middle" y="18" fill="#445737" fontSize="10" fontWeight="600" letterSpacing="0.08em">EXPOSED HOLDING</text>
                    <text textAnchor="middle" y="36" fill="#445737" fontSize="11.5" fontWeight="600">{holdingNote(node.id)}</text>
                  </>
                ) : (
                  <>
                    <rect x={-CONTEXT_WIDTH / 2} y={-CONTEXT_HEIGHT / 2} width={CONTEXT_WIDTH} height={CONTEXT_HEIGHT} rx="18" fill="rgba(17, 24, 21, 0.55)" stroke="rgba(68, 80, 74, 0.28)" strokeWidth="1" />
                    <text textAnchor="middle" y="-4" fill="#c8cdc6" fontSize="12" fontWeight="700">
                      {labelLines(node).map((line, index) => <tspan key={line} x="0" dy={index === 0 ? "0" : "1em"}>{line}</tspan>)}
                    </text>
                    <text textAnchor="middle" y="16" fill="#6f7a72" fontSize="10" fontWeight="600" letterSpacing="0.08em">GHOSTED CONTEXT</text>
                  </>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
