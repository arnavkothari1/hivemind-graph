import { useMemo } from "react";
import type { GraphViewModel } from "../lib/graphView";
import type { EventBrief, ExplorerMode, GraphEdgeDatum, GraphFocus, GraphNodeDatum, HoldingDetail } from "../types/graph";

interface GraphCanvasStableProps {
  data: GraphViewModel;
  event: EventBrief;
  holdingDetails: Record<string, HoldingDetail>;
  mode: ExplorerMode;
  activeFocus: GraphFocus | null;
  hoverFocus: GraphFocus | null;
  overflowCount: number;
  onNodeHover: (nodeId: string | null) => void;
  onEdgeHover: (edgeId: string | null) => void;
  onNodeClick: (nodeId: string) => void;
  onEdgeClick: (edgeId: string) => void;
  onBackgroundClick: () => void;
}

const CANVAS_WIDTH = 1120;
const CANVAS_HEIGHT = 592;
const EVENT_NODE_ID = "event-tsmc-shutdown";
const TRANSITION = "opacity 240ms ease-out, stroke-width 240ms ease-out, transform 240ms ease-out";
const HOLDING_WIDTH = 208;
const HOLDING_HEIGHT = 154;
const EVENT_CARD = { x: 24, y: 42, width: 1072, height: 214 };
const WATCHER_WIDTH = 124;
const WATCHER_HEIGHT = 40;

const edgeColor = (edge: GraphEdgeDatum, holdings: Record<string, HoldingDetail>) =>
  edge.target.startsWith("holding-")
    ? holdings[edge.target]?.accentColor ?? "#a26d4b"
    : "#4c544d";

const edgePath = (edge: GraphEdgeDatum, nodesById: Map<string, GraphNodeDatum>) => {
  const source = nodesById.get(edge.source);
  const target = nodesById.get(edge.target);
  if (!source || !target) {
    return "";
  }

  if (source.kind === "event" && target.kind === "holding") {
    const startX = target.x;
    const startY = EVENT_CARD.y + EVENT_CARD.height;
    const endX = target.x;
    const endY = target.y - HOLDING_HEIGHT / 2 + 4;
    const controlY = (startY + endY) / 2 + 36;
    return `M ${startX} ${startY} C ${startX} ${controlY}, ${endX} ${controlY}, ${endX} ${endY}`;
  }

  if (source.kind === "holding" && target.kind === "watcher") {
    const startX = source.x;
    const startY = source.y + HOLDING_HEIGHT / 2 - 4;
    const endX = target.x;
    const endY = target.y;
    const controlY = (startY + endY) / 2 + 16;
    return `M ${startX} ${startY} C ${startX} ${controlY}, ${endX} ${controlY}, ${endX} ${endY}`;
  }

  if (source.kind === "watcher" && target.kind === "event") {
    return `M ${source.x + 14} ${source.y} L ${EVENT_CARD.x + 10} ${EVENT_CARD.y + 110}`;
  }

  if (source.kind === "event" && target.kind === "watcher") {
    return `M ${EVENT_CARD.x + EVENT_CARD.width - 14} ${EVENT_CARD.y + 118} L ${target.x - 20} ${target.y}`;
  }

  return "";
};

const edgeLabelPosition = (edge: GraphEdgeDatum, nodesById: Map<string, GraphNodeDatum>) => {
  const source = nodesById.get(edge.source);
  const target = nodesById.get(edge.target);
  if (!source || !target) {
    return { x: 0, y: 0 };
  }

  if (source.kind === "event" && target.kind === "holding") {
    return { x: target.x, y: 346 };
  }

  if (source.kind === "holding" && target.kind === "watcher") {
    return { x: target.x, y: target.y - 28 };
  }

  if (source.kind === "watcher") {
    return { x: 148, y: 176 };
  }

  return { x: 972, y: 188 };
};

const edgeTouches = (edge: GraphEdgeDatum, focus: GraphFocus) =>
  focus.type === "path" ? edge.id === focus.id : edge.source === focus.id || edge.target === focus.id;

const nodeRelated = (nodeId: string, edges: GraphEdgeDatum[], focus: GraphFocus) => {
  if (focus.type === "path") {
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
  event,
  holdingDetails,
  mode,
  activeFocus,
  hoverFocus,
  overflowCount,
  onNodeHover,
  onEdgeHover,
  onNodeClick,
  onEdgeClick,
  onBackgroundClick,
}: GraphCanvasStableProps) {
  const nodesById = useMemo(
    () => new Map(data.nodes.map((node) => [node.id, node])),
    [data.nodes],
  );
  const displayFocus = activeFocus ?? hoverFocus;
  const exploreMode = mode === "explore";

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
    if (!displayFocus) return exploreMode ? (edge.cascade ? 0.34 : 0.36) : edge.cascade ? 0.62 : 0.06;
    if (displayFocus.type === "path") return edge.id === displayFocus.id ? 1 : exploreMode ? 0.14 : 0.04;
    if (displayFocus.type === "holding") {
      if (edgeTouches(edge, displayFocus)) return edge.cascade ? 0.98 : 0.78;
      return exploreMode ? 0.18 : edge.cascade ? 0.08 : 0.03;
    }
    if (displayFocus.type === "related_node") {
      return edgeTouches(edge, displayFocus) ? 0.94 : exploreMode ? 0.16 : 0.04;
    }
    if (exploreMode) {
      return edgeTouches(edge, displayFocus) ? (edge.cascade ? 0.54 : 0.42) : edge.cascade ? 0.22 : 0.18;
    }

    return edgeTouches(edge, displayFocus) ? (edge.cascade ? 1 : 0.36) : edge.cascade ? 0.18 : 0.04;
  };

  const edgeWidth = (edge: GraphEdgeDatum) => {
    if (!displayFocus) return edge.cascade ? 3.9 : 1.6;
    if (displayFocus.type === "path" && edge.id === displayFocus.id) return 5.2;
    if (displayFocus.type === "event" && exploreMode) {
      return edgeTouches(edge, displayFocus) ? (edge.cascade ? 2.8 : 1.8) : 1.4;
    }
    if (edgeTouches(edge, displayFocus)) return edge.cascade ? 4.5 : 2.6;
    return edge.cascade ? 2.1 : 1.1;
  };

  const nodeOpacity = (node: GraphNodeDatum) => {
    if (!displayFocus) return exploreMode ? (node.kind === "watcher" ? 0.78 : node.kind === "event" ? 0.78 : 0.94) : node.kind === "watcher" ? 0 : node.kind === "event" ? 1 : 0.96;
    if (displayFocus.type === "path") return nodeRelated(node.id, data.edges, displayFocus) ? 1 : node.kind === "event" || node.kind === "holding" ? 0.22 : 0.08;
    if (displayFocus.type === "holding") {
      if (node.id === EVENT_NODE_ID || node.id === displayFocus.id) return 1;
      if (nodeRelated(node.id, data.edges, displayFocus)) return node.kind === "watcher" ? 0.72 : 1;
      return exploreMode ? (node.kind === "watcher" ? 0.18 : 0.38) : node.kind === "holding" ? 0.16 : 0.06;
    }
    if (displayFocus.type === "related_node") {
      if (node.id === displayFocus.id) return 1;
      if (nodeRelated(node.id, data.edges, displayFocus)) return 0.92;
      return node.kind === "holding" ? 0.42 : 0.16;
    }
    if (exploreMode) {
      if (node.id === displayFocus.id) return 1;
      if (nodeRelated(node.id, data.edges, displayFocus)) return node.kind === "watcher" ? 0.8 : 0.88;
      return node.kind === "watcher" ? 0.5 : 0.58;
    }
    return node.id === displayFocus.id ? 1 : nodeRelated(node.id, data.edges, displayFocus) ? 0.92 : node.kind === "holding" ? 0.18 : 0.06;
  };

  const nodeScale = (node: GraphNodeDatum) => {
    if (!displayFocus) return 1;
    if (displayFocus.type === "path") return nodeRelated(node.id, data.edges, displayFocus) ? 1.02 : 0.985;
    if (node.id === displayFocus.id) return node.kind === "event" ? 1.01 : 1.02;
    return nodeRelated(node.id, data.edges, displayFocus) ? 1.01 : 0.985;
  };

  return (
    <div data-testid="graph-canvas" className={`relative overflow-hidden rounded-[28px] border shadow-panel ${exploreMode ? "border-[#193224] bg-[#08100c]" : "border-[#26180f] bg-[#090a0d]"}`}>
      <div className={`absolute inset-0 ${exploreMode ? "bg-[linear-gradient(180deg,rgba(127,208,109,0.06),transparent_36%),radial-gradient(circle_at_top_right,rgba(84,160,98,0.14),transparent_32%)]" : "bg-[linear-gradient(180deg,rgba(255,255,255,0.01),transparent_30%),radial-gradient(circle_at_top_center,rgba(234,88,12,0.12),transparent_38%)]"}`} />
      <svg viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`} className="relative z-10 h-[592px] w-full" aria-label="Event-triggered graph explorer" onClick={onBackgroundClick}>
        <defs>
          <filter id="event-glow"><feGaussianBlur stdDeviation="11" /></filter>
          <linearGradient id="event-card-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(63,29,20,0.95)" />
            <stop offset="100%" stopColor="rgba(24,18,20,0.96)" />
          </linearGradient>
          <linearGradient id="explore-event-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(25,45,31,0.96)" />
            <stop offset="100%" stopColor="rgba(16,24,19,0.96)" />
          </linearGradient>
        </defs>
        <rect width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill={exploreMode ? "#08100c" : "#090a0d"} />
        <g>
          <text x="26" y="34" fill={exploreMode ? "#7fd06d" : "#f07b34"} fontSize="12" fontWeight="600" letterSpacing="0.26em">
            {exploreMode ? "EXPLORE CONTEXT" : "TRIGGER EVENT"}
          </text>
          <text x="190" y="34" fill="#6e6661" fontSize="12" fontWeight="500" letterSpacing="0.08em">
            {exploreMode ? "- Related network revealed" : "- Severity Critical"}
          </text>
        </g>

        <g opacity={displayFocus?.type === "holding" || displayFocus?.type === "path" ? 0.92 : exploreMode ? 0.82 : 1} style={{ transition: TRANSITION }} onClick={(event) => { event.stopPropagation(); onNodeClick(EVENT_NODE_ID); }} onMouseEnter={() => onNodeHover(EVENT_NODE_ID)} onMouseLeave={() => onNodeHover(null)}>
          <rect x={EVENT_CARD.x} y={EVENT_CARD.y} width={EVENT_CARD.width} height={EVENT_CARD.height} rx="20" fill={exploreMode ? "url(#explore-event-gradient)" : "url(#event-card-gradient)"} stroke={exploreMode ? "rgba(127,208,109,0.22)" : "rgba(234,88,12,0.28)"} />
          <rect x={EVENT_CARD.x} y={EVENT_CARD.y} width={EVENT_CARD.width} height={EVENT_CARD.height} rx="20" fill="none" stroke={exploreMode ? "rgba(127,208,109,0.12)" : "rgba(234,88,12,0.14)"} filter="url(#event-glow)" />
          <text x="52" y="96" fill="#f3eee8" fontSize="26" fontWeight="700">{event.title}</text>
          <text x="52" y="128" fill="#988f87" fontSize="14">{event.summary.slice(0, 73)}</text>
          <text x="52" y="152" fill="#988f87" fontSize="14">{event.summary.slice(73)}</text>
          <text x="936" y="90" fill="#6e6661" fontSize="12" letterSpacing="0.1em">Impact Score</text>
          <text x="974" y="124" fill={exploreMode ? "#7fd06d" : "#f07b34"} fontSize="26" fontWeight="700">{event.impactScore?.split("/")[0]}</text>
          <text x="1014" y="124" fill="#8d857f" fontSize="15">/{event.impactScore?.split("/")[1]}</text>

          <g transform="translate(52 180)">
            {(event.categories ?? []).map((chip, index) => (
              <g key={chip} transform={`translate(${index * 146},0)`}>
                <rect width={index === 0 ? 128 : 120} height="28" rx="6" fill={index === 0 ? (exploreMode ? "rgba(127,208,109,0.12)" : "rgba(234,88,12,0.12)") : "rgba(255,255,255,0.04)"} stroke={index === 0 ? (exploreMode ? "rgba(127,208,109,0.18)" : "rgba(234,88,12,0.18)") : "rgba(255,255,255,0.06)"} />
                <text x="12" y="18" fill={index === 0 ? (exploreMode ? "#7fd06d" : "#f07b34") : "#6e6661"} fontSize="11" fontWeight="600" letterSpacing="0.16em">{chip}</text>
              </g>
            ))}
          </g>
        </g>

        <g>
          <text x="26" y="330" fill="#67615d" fontSize="12" fontWeight="600" letterSpacing="0.2em">AFFECTED HOLDINGS</text>
          {overflowCount > 0 ? (
            <text x="202" y="330" fill="#67615d" fontSize="12" fontWeight="500" letterSpacing="0.08em">+{overflowCount} in overflow</text>
          ) : null}
        </g>

          {edgeModels.filter(({ edge }) => edgeOpacity(edge) > 0.18).map(({ edge, path }) => (
            <path key={`${edge.id}-shadow`} d={path} fill="none" stroke={edge.cascade ? "rgba(234,88,12,0.16)" : "rgba(115,164,129,0.12)"} strokeWidth={edge.cascade ? 6 : 4} strokeLinecap="round" opacity={edgeOpacity(edge) * 0.7} style={{ transition: TRANSITION }} />
          ))}

          {edgeModels.map(({ edge, path, label }) => {
            const labelOpacity = Math.max(edgeOpacity(edge), displayFocus?.type === "path" && displayFocus.id === edge.id ? 1 : 0.08);
            return (
              <g key={edge.id}>
                <path d={path} fill="none" stroke={edgeColor(edge, holdingDetails)} strokeWidth={edgeWidth(edge)} strokeLinecap="round" strokeDasharray={edge.cascade ? "12 8" : "6 8"} opacity={edgeOpacity(edge)} style={{ transition: TRANSITION }} />
                <path data-testid={`edge-${edge.id}`} d={path} fill="none" stroke="transparent" strokeWidth="22" onMouseEnter={() => onEdgeHover(edge.id)} onMouseLeave={() => onEdgeHover(null)} onClick={(event) => { event.stopPropagation(); onEdgeClick(edge.id); }} style={{ cursor: "pointer" }} />
                <g transform={`translate(${label.x},${label.y})`} opacity={labelOpacity} style={{ transition: TRANSITION }}>
                  <rect x="-62" y="-13" width="124" height="24" rx="12" fill="rgba(15,16,19,0.94)" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                  <text textAnchor="middle" dy="4" fill="#82776f" fontSize="10.5" fontWeight="600" letterSpacing="0.1em">{edge.label.toUpperCase()}</text>
                </g>
              </g>
            );
          })}

          {data.nodes.map((node) => {
            if (node.kind === "event" || node.kind === "watcher") {
              return null;
            }

            const meta = holdingDetails[node.id];
            const isHoldingActive = activeFocus?.type === "holding" && activeFocus.id === node.id;
            const isRelated = displayFocus ? nodeRelated(node.id, data.edges, displayFocus) : false;
            const accent = meta?.accentColor ?? "#d6aa35";
            const exposureWidth = ((Number.parseInt(meta?.exposurePercent ?? "0", 10) || 0) / 100) * (HOLDING_WIDTH - 56);
            return (
              <g
                key={node.id}
                data-testid={`node-${node.id}`}
                transform={`translate(${node.x},${node.y}) scale(${nodeScale(node)})`}
                opacity={nodeOpacity(node)}
                onMouseEnter={() => onNodeHover(node.id)}
                onMouseLeave={() => onNodeHover(null)}
                onClick={(event) => { event.stopPropagation(); onNodeClick(node.id); }}
                style={{ cursor: "pointer", transition: TRANSITION }}
              >
                <>
                  <rect x={-HOLDING_WIDTH / 2} y={-HOLDING_HEIGHT / 2} width={HOLDING_WIDTH} height={HOLDING_HEIGHT} rx="14" fill="rgba(20,22,27,0.96)" stroke={isHoldingActive || (displayFocus?.type === "path" && isRelated) ? accent : "rgba(255,255,255,0.08)"} strokeWidth={isHoldingActive || (displayFocus?.type === "path" && isRelated) ? 1.6 : 1} />
                  <rect x={-HOLDING_WIDTH / 2} y={-HOLDING_HEIGHT / 2} width={HOLDING_WIDTH} height={HOLDING_HEIGHT} rx="14" fill="none" stroke={accent} strokeOpacity={isHoldingActive || (displayFocus?.type === "path" && isRelated) ? 0.22 : 0.06} filter="url(#event-glow)" />
                  <rect x={-HOLDING_WIDTH / 2 + 18} y={-HOLDING_HEIGHT / 2 + 18} width="36" height="36" rx="8" fill={`${accent}22`} />
                  <text x={-HOLDING_WIDTH / 2 + 36} y={-HOLDING_HEIGHT / 2 + 42} textAnchor="middle" fill={accent} fontSize="17" fontWeight="700">{meta?.title?.slice(0, 1)}</text>
                  <text x={-HOLDING_WIDTH / 2 + 66} y={-HOLDING_HEIGHT / 2 + 36} fill="#f0ece8" fontSize="15" fontWeight="700">{meta?.title}</text>
                  <text x={-HOLDING_WIDTH / 2 + 72} y={-HOLDING_HEIGHT / 2 + 60} fill="#6f6661" fontSize="10.5">{node.description}</text>
                  <text x={HOLDING_WIDTH / 2 - 18} y={-HOLDING_HEIGHT / 2 + 38} textAnchor="end" fill={accent} fontSize="16" fontWeight="700">{meta?.estimatedMove}</text>
                  <text x={HOLDING_WIDTH / 2 - 18} y={-HOLDING_HEIGHT / 2 + 60} textAnchor="end" fill="#716862" fontSize="10.5">est.</text>
                  <text x={-HOLDING_WIDTH / 2 + 20} y="12" fill="#7a716a" fontSize="11">Portfolio</text>
                  <text x={-HOLDING_WIDTH / 2 + 20} y="34" fill="#7a716a" fontSize="11">Exposure</text>
                  <text x={HOLDING_WIDTH / 2 - 18} y="22" textAnchor="end" fill={accent} fontSize="12" fontWeight="700">{meta?.exposureLabel?.toUpperCase()}</text>
                  <text x={HOLDING_WIDTH / 2 - 18} y="56" textAnchor="end" fill={accent} fontSize="11" fontWeight="700">{meta?.exposurePercent}</text>
                  <rect x={-HOLDING_WIDTH / 2 + 20} y="28" width={HOLDING_WIDTH - 56} height="8" rx="4" fill="rgba(255,255,255,0.05)" />
                  <rect x={-HOLDING_WIDTH / 2 + 20} y="28" width={exposureWidth} height="8" rx="4" fill={accent} />
                  <text x={-HOLDING_WIDTH / 2 + 20} y="74" fill="#7e756f" fontSize="10.5">{meta?.summary.slice(0, 40)}</text>
                  <text x={-HOLDING_WIDTH / 2 + 20} y="98" fill="#7e756f" fontSize="10.5">{meta?.summary.slice(40, 78)}</text>
                </>
              </g>
            );
          })}

          {data.nodes.filter((node) => node.kind === "watcher").map((node) => (
            <g
              key={node.id}
              data-testid={`node-${node.id}`}
              opacity={nodeOpacity(node)}
              style={{ transition: TRANSITION, cursor: exploreMode ? "pointer" : "default" }}
              onMouseEnter={() => onNodeHover(node.id)}
              onMouseLeave={() => onNodeHover(null)}
              onClick={(event) => {
                event.stopPropagation();
                if (exploreMode) {
                  onNodeClick(node.id);
                }
              }}
            >
              <rect x={node.x - WATCHER_WIDTH / 2} y={node.y - WATCHER_HEIGHT / 2} width={WATCHER_WIDTH} height={WATCHER_HEIGHT} rx="10" fill={exploreMode ? "rgba(127,208,109,0.05)" : "rgba(255,255,255,0.02)"} stroke={exploreMode ? "rgba(127,208,109,0.12)" : "rgba(255,255,255,0.05)"} />
              <text x={node.x} y={node.y + 4} textAnchor="middle" fill={exploreMode ? "#94b8a4" : "#5e5752"} fontSize="10.5" letterSpacing="0.14em">{node.label.toUpperCase()}</text>
            </g>
          ))}
      </svg>
    </div>
  );
}
