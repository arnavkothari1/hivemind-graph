"use client";

import { useEffect, useRef, useCallback, useState, forwardRef, useImperativeHandle } from "react";
import * as d3 from "d3";
import type { GraphNode, GraphEdge, GraphInitPayload } from "@/lib/types";
import {
  createSimulation,
  nodeRadius,
  nodeStrokeColor,
  nodeFillColor,
  edgeCascadeColor,
  edgeBaseOpacity,
  arrowIdForEdge,
  computeFitTransform,
} from "@/lib/graphLayout";
import { applyCascadeState } from "./CascadeHighlighter";
import { EventContextPanel } from "./EventContextPanel";
import { EdgeDetailPanel }   from "./EdgeDetailPanel";
import { GraphToolbar }      from "./GraphToolbar";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GraphExplorerHandle {
  panToNode:              (entityId: string) => void;
  selectNode:             (entityId: string) => void;
  deselectNode:           () => void;
  setCascadeMode:         (on: boolean) => void;
  collapseContextPanel:   (v: boolean) => void;
  fitView:                () => void;
}

interface Props {
  payload: GraphInitPayload | null;
  onExitEventMode: () => void;
}
interface Tooltip { x: number; y: number; node: GraphNode }

type NodeSel = d3.Selection<SVGGElement,    GraphNode, SVGGElement, unknown>;
type LinkSel = d3.Selection<SVGLineElement, GraphEdge, SVGGElement, unknown>;

// ─── D3 arc helpers ───────────────────────────────────────────────────────────

function bgArcPath(r: number): string {
  return d3.arc()({ innerRadius: r - 4, outerRadius: r, startAngle: 0, endAngle: 2 * Math.PI }) ?? "";
}
function signalArcPath(r: number, s: number): string {
  const end = -Math.PI / 2 + Math.max(0, Math.min(1, s)) * 2 * Math.PI;
  return d3.arc()({
    innerRadius: r - 4, outerRadius: r,
    startAngle: -Math.PI / 2, endAngle: end,
  }) ?? "";
}
function signalArcColor(s: number): string {
  const t = Math.max(0, Math.min(1, (s - 0.5) / 0.5));
  return d3.interpolateRgb("#F59E0B", "#FF4444")(t);
}

// ─── Hop opacity util ─────────────────────────────────────────────────────────

function hopOpacity(node: GraphNode, cascadeOn: boolean): string {
  if (node.isEventSource) return "1";
  if (!cascadeOn)         return "1";
  if (!node.isCascadeTarget) return "0.25";
  // cascade targets: dim by hop distance
  const hop = node.hop ?? 1;
  if (hop === 1) return "1";
  if (hop === 2) return "0.85";
  return "0.7";
}

// ─── Empty state: 7-node rotating ring (CSS-animated SVG) ────────────────────

const RING_TICKERS = ["NVDA", "AMD", "TSM", "AAPL", "MSFT", "AVGO", "INTC"];

function EmptyStateRing({ w, h }: { w: number; h: number }) {
  const cx = w / 2;
  const cy = h / 2;
  const R  = Math.min(w, h) * 0.22;
  const N  = RING_TICKERS.length;

  const pts = RING_TICKERS.map((t, i) => {
    const a = (i / N) * 2 * Math.PI - Math.PI / 2;
    return { ticker: t, x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
  });

  return (
    <svg
      width={w} height={h}
      className="absolute inset-0 pointer-events-none"
      style={{ opacity: 0.15 }}
    >
      <g
        style={{
          transformOrigin: `${cx}px ${cy}px`,
          animation: "ring-rotate 22s linear infinite",
        }}
      >
        {/* Ring edges */}
        {pts.map((p, i) => {
          const q = pts[(i + 1) % N];
          return (
            <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y}
              stroke="#252A35" strokeWidth={1} />
          );
        })}
        {/* Nodes */}
        {pts.map((p, i) => (
          <g key={p.ticker} transform={`translate(${p.x},${p.y})`}>
            <circle r={18} fill="none" stroke={i === 0 ? "#00E5CC" : "#252A35"}
              strokeWidth={i === 0 ? 1.5 : 1} />
            <text textAnchor="middle" dy="0.35em" fontSize={7}
              fill={i === 0 ? "#00E5CC" : "#3A4152"}
              fontFamily="var(--font-ibm-plex-mono), monospace">
              {p.ticker}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export const GraphExplorer = forwardRef<GraphExplorerHandle, Props>(function GraphExplorer({ payload, onExitEventMode }, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef       = useRef<SVGSVGElement>(null);

  const simRef         = useRef<d3.Simulation<GraphNode, GraphEdge> | null>(null);
  const zoomRef        = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const timerRef       = useRef<d3.Timer | null>(null);
  const linkBaseRef    = useRef<LinkSel | null>(null);
  const linkOverlayRef = useRef<LinkSel | null>(null);
  const nodeGRef       = useRef<NodeSel | null>(null);
  const nodesRef       = useRef<GraphNode[]>([]);
  const edgesRef       = useRef<GraphEdge[]>([]);
  const dashOffsetRef  = useRef(0);

  const [dimensions,       setDimensions]       = useState({ width: 800, height: 600 });
  const [tooltip,          setTooltip]          = useState<Tooltip | null>(null);
  const [cascadeActive,    setCascadeActive]    = useState(true);
  const [selectedNode,     setSelectedNode]     = useState<GraphNode | null>(null);
  const [isBuilding,       setIsBuilding]       = useState(false);
  const [contextCollapsed, setContextCollapsed] = useState(false);

  const cascadeActiveRef = useRef(true);
  useEffect(() => { cascadeActiveRef.current = cascadeActive; }, [cascadeActive]);

  // Track payload identity to show loading overlay on new events
  const prevPayloadRef = useRef<string | null>(null);
  useEffect(() => {
    if (!payload) return;
    const id = payload.center_entity_id + payload.event_context.timestamp;
    if (id !== prevPayloadRef.current) {
      prevPayloadRef.current = id;
      setIsBuilding(true);
      const t = setTimeout(() => setIsBuilding(false), 650);
      return () => clearTimeout(t);
    }
  }, [payload]);

  // ── Resize observer ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // ── Main D3 build ───────────────────────────────────────────────────────────
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || dimensions.width === 0 || payload === null) return;

    const { width, height } = dimensions;
    timerRef.current?.stop();
    simRef.current?.stop();
    setSelectedNode(null);

    const rawNodes = payload.subgraph.nodes.map((n) => ({ ...n }));
    const rawEdges = payload.subgraph.edges.map((e) => ({ ...e }));
    const { nodes, edges } = applyCascadeState(rawNodes, rawEdges, payload);

    // Pin event source at center for pre-settle
    const centerNode = nodes.find((n) => n.id === payload.center_entity_id);
    if (centerNode) {
      centerNode.fx = width / 2; centerNode.fy = height / 2;
      centerNode.x  = width / 2; centerNode.y  = height / 2;
    }
    nodesRef.current = nodes;
    edgesRef.current = edges;

    // ── SVG scaffold ─────────────────────────────────────────────────────────
    const svg = d3.select(svgEl);
    svg.selectAll("*").remove();

    const defs = svg.append("defs");

    // Arrowheads
    const arrows = [
      { id: "arrow-cascade-red",   color: "#FF4444", opacity: 0.85 },
      { id: "arrow-cascade-amber", color: "#F59E0B", opacity: 0.85 },
      { id: "arrow-cascade-cyan",  color: "#00E5CC", opacity: 0.85 },
      { id: "arrow-normal",        color: "#3A4152", opacity: 0.45 },
    ];
    arrows.forEach(({ id, color, opacity }) => {
      defs.append("marker")
        .attr("id", id).attr("viewBox", "0 -4 8 8")
        .attr("refX", 20).attr("refY", 0)
        .attr("markerWidth", 5).attr("markerHeight", 5)
        .attr("orient", "auto")
        .append("path").attr("d", "M0,-4L8,0L0,4")
        .attr("fill", color).attr("opacity", opacity);
    });

    // Glow filter
    const flt = defs.append("filter").attr("id", "glow-red");
    flt.append("feGaussianBlur").attr("stdDeviation", "4").attr("result", "blur");
    const feMerge = flt.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "blur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    // ── Zoom ─────────────────────────────────────────────────────────────────
    const g = svg.append("g").attr("class", "graph-root");
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 4])
      .on("zoom", (ev) => g.attr("transform", ev.transform));
    zoomRef.current = zoom;
    svg.call(zoom);

    // ── Simulation + pre-settle ───────────────────────────────────────────────
    const sim = createSimulation(nodes, edges, { width, height });
    simRef.current = sim;
    sim.alpha(0.8);
    for (let i = 0; i < 300; i++) sim.tick();
    if (centerNode) { centerNode.fx = null; centerNode.fy = null; }

    // ── Edge base layer ──────────────────────────────────────────────────────
    const linkG    = g.append("g").attr("class", "links");
    const linkBase = linkG
      .selectAll<SVGLineElement, GraphEdge>("line.base").data(edges).join("line")
      .attr("class", "base")
      .attr("stroke",         (d) => edgeCascadeColor(d))
      .attr("stroke-opacity", (d) => edgeBaseOpacity(d, true))
      .attr("stroke-width",   (d) => (d.isCascadePath ? 2 : 1))
      .attr("fill", "none")
      .attr("marker-end", (d) =>
        (d.type === "SUPPLIED_BY" || d.type === "SUPPLIES_TO")
          ? `url(#${arrowIdForEdge(d)})` : null);
    linkBaseRef.current = linkBase;

    // ── Cascade overlay: white marching ants ─────────────────────────────────
    const cascadeEdges = edges.filter((e) => e.isCascadePath);
    const linkOverlay  = linkG
      .selectAll<SVGLineElement, GraphEdge>("line.overlay").data(cascadeEdges).join("line")
      .attr("class", "overlay")
      .attr("stroke",         "#FFFFFF")
      .attr("stroke-opacity", 0.45)
      .attr("stroke-width",   1)
      .attr("stroke-dasharray", "6 4")
      .attr("fill", "none")
      .attr("pointer-events", "none");
    linkOverlayRef.current = linkOverlay;

    // ── Node groups ───────────────────────────────────────────────────────────
    const nodeG = g.append("g").attr("class", "nodes")
      .selectAll<SVGGElement, GraphNode>("g.node")
      .data(nodes, (d) => d.id)
      .join("g")
      .attr("class", "node")
      .style("cursor", "pointer")
      .attr("opacity", 0); // start invisible for entrance animation
    nodeGRef.current = nodeG;

    // ── Drag ─────────────────────────────────────────────────────────────────
    nodeG.call(
      d3.drag<SVGGElement, GraphNode>()
        .on("start", (ev, d) => {
          if (!ev.active) sim.alphaTarget(0.25).restart();
          d.fx = d.x; d.fy = d.y;
        })
        .on("drag", (ev, d) => { d.fx = ev.x; d.fy = ev.y; })
        .on("end",  (ev, d) => {
          if (!ev.active) sim.alphaTarget(0);
          d.fx = null; d.fy = null;
        })
    );

    // ── Event source: outer pulsing ring ─────────────────────────────────────
    nodeG.filter((d) => !!d.isEventSource)
      .append("circle")
      .attr("r", nodeRadius).attr("fill", "none")
      .attr("stroke", "#FF4444").attr("stroke-width", 1.5)
      .attr("filter", "url(#glow-red)").attr("class", "node-source-pulse");

    // ── Event source: "!" icon ───────────────────────────────────────────────
    nodeG.filter((d) => !!d.isEventSource)
      .append("text")
      .attr("text-anchor", "middle").attr("dy", "0.35em")
      .attr("font-size", 18).attr("font-weight", "700")
      .attr("fill", "#FF4444").attr("pointer-events", "none")
      .attr("font-family", "var(--font-ibm-plex-mono), monospace")
      .text("!");

    // ── Main node circle ─────────────────────────────────────────────────────
    nodeG.filter((d) => !d.isEventSource)
      .append("circle")
      .attr("r",            (d) => nodeRadius(d))
      .attr("fill",         (d) => nodeFillColor(d))
      .attr("stroke",       (d) => nodeStrokeColor(d))
      .attr("stroke-width", (d) => (d.isCascadeTarget ? 2 : 1.5));

    // ── Signal strength arc (background ring + signal arc) ───────────────────
    nodeG.filter((d) => !!d.isCascadeTarget && !d.isEventSource)
      .append("path")
      .attr("d",   (d) => bgArcPath(nodeRadius(d)))
      .attr("fill", "#2A2F38")
      .attr("pointer-events", "none");

    nodeG.filter((d) => !!d.isCascadeTarget && !d.isEventSource && (d.cascadeSignalStrength ?? 0) > 0)
      .append("path")
      .attr("d",   (d) => signalArcPath(nodeRadius(d), d.cascadeSignalStrength ?? 0))
      .attr("fill", (d) => signalArcColor(d.cascadeSignalStrength ?? 0))
      .attr("pointer-events", "none");

    // ── Outer glow ring for cascade targets ───────────────────────────────────
    nodeG.filter((d) => !!d.isCascadeTarget && !d.isEventSource)
      .append("circle")
      .attr("r",            (d) => nodeRadius(d) + 5)
      .attr("fill",         "none")
      .attr("stroke",       "#FF4444")
      .attr("stroke-width", 1)
      .attr("stroke-opacity", 0.3)
      .attr("pointer-events", "none");

    // ── Ticker label ─────────────────────────────────────────────────────────
    nodeG.filter((d) => !d.isEventSource)
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", (d) => nodeRadius(d) + 14)
      .attr("font-family", "var(--font-ibm-plex-mono), monospace")
      .attr("font-size",   (d) => (d.portfolio ? 11 : 9))
      .attr("font-weight", (d) => (d.portfolio ? "600" : "400"))
      .attr("fill",        (d) => (d.portfolio ? "#E8ECF4" : "#6B7280"))
      .attr("pointer-events", "none")
      .text((d) => d.label);

    nodeG.filter((d) => !!d.isEventSource)
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", (d) => nodeRadius(d) + 16)
      .attr("font-family", "var(--font-ibm-plex-mono), monospace")
      .attr("font-size", 13).attr("font-weight", "700")
      .attr("fill", "#FF4444").attr("pointer-events", "none")
      .text((d) => d.label);

    // ── Signal strength % badge ───────────────────────────────────────────────
    nodeG.filter((d) => !!d.isCascadeTarget && (d.cascadeSignalStrength ?? 0) > 0)
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", (d) => nodeRadius(d) + 28)
      .attr("font-family", "var(--font-ibm-plex-mono), monospace")
      .attr("font-size", 11).attr("fill", "#FF6B6B").attr("opacity", 0.9)
      .attr("pointer-events", "none")
      .text((d) => `${Math.round((d.cascadeSignalStrength ?? 0) * 100)}%`);

    // ── Tooltip + click ───────────────────────────────────────────────────────
    nodeG
      .on("mouseenter", (ev: MouseEvent, d: GraphNode) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        setTooltip({ x: ev.clientX - rect.left, y: ev.clientY - rect.top, node: d });
        d3.select<SVGGElement, GraphNode>(ev.currentTarget as SVGGElement)
          .select<SVGCircleElement>("circle:not(.node-source-pulse)")
          .attr("stroke-width", 3)
          .attr("fill", (nd) => {
            const base = nodeFillColor(nd);
            return base === "transparent" ? base : base.replace(/[\d.]+\)$/, "0.7)");
          });
      })
      .on("mousemove", (ev: MouseEvent) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        setTooltip((t) => t ? { ...t, x: ev.clientX - rect.left, y: ev.clientY - rect.top } : null);
      })
      .on("mouseleave", (ev: MouseEvent, d: GraphNode) => {
        setTooltip(null);
        d3.select<SVGGElement, GraphNode>(ev.currentTarget as SVGGElement)
          .select<SVGCircleElement>("circle:not(.node-source-pulse)")
          .attr("stroke-width", d.isCascadeTarget ? 2 : 1.5)
          .attr("fill", nodeFillColor(d));
      })
      .on("click", (_ev: MouseEvent, d: GraphNode) => {
        setSelectedNode((prev) => (prev?.id === d.id ? null : d));
      });

    // ── Tick handler with bounds clamping ─────────────────────────────────────
    function updatePositions() {
      const PAD = 60;
      nodes.forEach((n) => {
        const r = nodeRadius(n) + PAD;
        n.x = Math.max(r, Math.min(width  - r, n.x ?? width  / 2));
        n.y = Math.max(r, Math.min(height - r, n.y ?? height / 2));
      });
      linkBase
        .attr("x1", (d) => (d.source as GraphNode).x ?? 0)
        .attr("y1", (d) => (d.source as GraphNode).y ?? 0)
        .attr("x2", (d) => (d.target as GraphNode).x ?? 0)
        .attr("y2", (d) => (d.target as GraphNode).y ?? 0);
      linkOverlay
        .attr("x1", (d) => (d.source as GraphNode).x ?? 0)
        .attr("y1", (d) => (d.source as GraphNode).y ?? 0)
        .attr("x2", (d) => (d.target as GraphNode).x ?? 0)
        .attr("y2", (d) => (d.target as GraphNode).y ?? 0);
      nodeG.attr("transform", (d) => `translate(${d.x ?? 0},${d.y ?? 0})`);
    }
    updatePositions();
    sim.on("tick", updatePositions).restart();

    // ── Marching ants timer ───────────────────────────────────────────────────
    const antTimer = d3.timer(() => {
      dashOffsetRef.current -= 0.8;
      linkOverlay.attr("stroke-dashoffset", dashOffsetRef.current);
    });
    timerRef.current = antTimer;

    // ── Fit view ─────────────────────────────────────────────────────────────
    const fit = computeFitTransform(nodes, width, height);
    svg.call(zoom.transform, fit);

    // ── Staggered node entrance animation ─────────────────────────────────────
    nodeG.transition()
      .delay((d) => {
        if (d.isEventSource) return 80;
        if (!d.isCascadeTarget) return 40;
        // cascade targets animate last, hop 1 first among them
        const hop = d.hop ?? 1;
        return 200 + (hop - 1) * 80;
      })
      .duration(500)
      .ease(d3.easeCubicOut)
      .attr("opacity", (d) => parseFloat(hopOpacity(d, true)));

    return () => { antTimer.stop(); sim.stop(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, dimensions]);

  // ── Cascade toggle: update opacities + overlay visibility ─────────────────
  useEffect(() => {
    linkBaseRef.current?.attr("stroke-opacity", (d) => edgeBaseOpacity(d, cascadeActive));
    linkOverlayRef.current?.attr("stroke-opacity", cascadeActive ? 0.45 : 0);
    nodeGRef.current?.attr("opacity", (d: GraphNode) => hopOpacity(d, cascadeActive));
  }, [cascadeActive]);

  // ── Zoom helpers ─────────────────────────────────────────────────────────
  const handleZoomIn = useCallback(() => {
    if (svgRef.current && zoomRef.current)
      d3.select(svgRef.current).transition().duration(280).call(zoomRef.current.scaleBy, 1.45);
  }, []);
  const handleZoomOut = useCallback(() => {
    if (svgRef.current && zoomRef.current)
      d3.select(svgRef.current).transition().duration(280).call(zoomRef.current.scaleBy, 1 / 1.45);
  }, []);
  const handleFitView = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    const fit = computeFitTransform(nodesRef.current, dimensions.width, dimensions.height);
    d3.select(svgRef.current).transition().duration(500).call(zoomRef.current.transform, fit);
  }, [dimensions]);
  const handleResetLayout = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    nodesRef.current.forEach((n) => {
      n.x = dimensions.width  / 2 + (Math.random() - 0.5) * 200;
      n.y = dimensions.height / 2 + (Math.random() - 0.5) * 200;
      n.vx = 0; n.vy = 0;
    });
    sim.alpha(0.7).restart();
  }, [dimensions]);

  // ── Panel → graph ─────────────────────────────────────────────────────────
  const handleHoverHolding = useCallback((entityId: string | null) => {
    if (!nodeGRef.current) return;
    nodeGRef.current.attr("opacity", (d: GraphNode) => {
      if (!entityId) return hopOpacity(d, cascadeActiveRef.current);
      return d.id === entityId ? "1" : "0.18";
    });
  }, []);
  const handleClickHolding = useCallback((entityId: string) => {
    const node = nodesRef.current.find((n) => n.id === entityId);
    if (!node || !svgRef.current || !zoomRef.current) return;
    const { width, height } = dimensions;
    const scale = 1.8;
    d3.select(svgRef.current).transition().duration(600).ease(d3.easeCubicInOut)
      .call(zoomRef.current.transform,
        d3.zoomIdentity.translate(width / 2 - (node.x ?? 0) * scale, height / 2 - (node.y ?? 0) * scale).scale(scale));
  }, [dimensions]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  // ── Imperative handle for DemoController ──────────────────────────────────
  useImperativeHandle(ref, () => ({
    panToNode:            (id) => handleClickHolding(id),
    selectNode:           (id) => {
      const node = nodesRef.current.find((n) => n.id === id);
      if (node) setSelectedNode(node);
    },
    deselectNode:         () => setSelectedNode(null),
    setCascadeMode:       (on) => setCascadeActive(on),
    collapseContextPanel: (v)  => setContextCollapsed(v),
    fitView:              () => handleFitView(),
  }), [handleClickHolding, handleFitView]);

  const isEventMode = payload !== null;
  useEffect(() => {
    if (!isEventMode) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") setSelectedNode(null);
      if (e.key === "t" || e.key === "T") setCascadeActive((v) => !v);
      if (e.key === "f" || e.key === "F") handleFitView();
      if (!svgRef.current || !zoomRef.current) return;
      const PAN = 60;
      const s   = d3.select(svgRef.current);
      if (e.key === "ArrowLeft")  { e.preventDefault(); s.call(zoomRef.current.translateBy,  PAN, 0); }
      if (e.key === "ArrowRight") { e.preventDefault(); s.call(zoomRef.current.translateBy, -PAN, 0); }
      if (e.key === "ArrowUp")    { e.preventDefault(); s.call(zoomRef.current.translateBy, 0,  PAN); }
      if (e.key === "ArrowDown")  { e.preventDefault(); s.call(zoomRef.current.translateBy, 0, -PAN); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isEventMode, handleFitView]);

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden"
      style={{ backgroundColor: "#0D0F12" }}>

      {/* Grid background */}
      <div className="absolute inset-0 grid-bg opacity-60 pointer-events-none" />

      {/* Empty state: 7-node rotating ring */}
      {!isEventMode && (
        <>
          <EmptyStateRing w={dimensions.width} h={dimensions.height} />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-3 z-10">
            <p className="text-[#E8ECF4] text-sm font-medium"
              style={{ fontFamily: "var(--font-dm-sans, sans-serif)" }}>
              Graph Explorer
            </p>
            <p className="font-ticker text-[11px] text-[#6B7280]">
              Click{" "}
              <span className="font-semibold px-1.5 py-0.5 rounded"
                style={{ backgroundColor: "#00E5CC", color: "#0D0F12" }}>
                See in Graph
              </span>{" "}
              on any signal card
            </p>
          </div>
        </>
      )}

      {/* D3 SVG */}
      <svg ref={svgRef} width={dimensions.width} height={dimensions.height}
        className="absolute inset-0 w-full h-full" />

      {/* Loading overlay */}
      {isBuilding && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3"
          style={{ backgroundColor: "rgba(13,15,18,0.85)", backdropFilter: "blur(4px)" }}>
          <div className="w-6 h-6 border-2 border-[#00E5CC] border-t-transparent rounded-full animate-spin" />
          <p className="font-ticker text-[12px] text-[#00E5CC] tracking-widest">
            BUILDING CASCADE VIEW...
          </p>
        </div>
      )}

      {/* Toolbar */}
      {isEventMode && (
        <GraphToolbar
          cascadeActive={cascadeActive}
          isEventMode={isEventMode}
          cascadeTotal={payload.cascade_paths.length}
          onToggleCascade={() => setCascadeActive((v) => !v)}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onFitView={handleFitView}
          onResetLayout={handleResetLayout}
          onExitEventMode={onExitEventMode}
        />
      )}

      {/* Event context panel (LEFT) */}
      <EventContextPanel
        payload={isEventMode ? payload : null}
        onClose={onExitEventMode}
        onHoverHolding={handleHoverHolding}
        onClickHolding={handleClickHolding}
        externalCollapsed={contextCollapsed}
        onCollapseChange={setContextCollapsed}
      />

      {/* Edge detail panel (RIGHT, on node click) */}
      <EdgeDetailPanel
        node={selectedNode}
        edges={edgesRef.current}
        onClose={() => setSelectedNode(null)}
      />

      {/* Tooltip */}
      {tooltip && (
        <div className="absolute z-40 pointer-events-none px-3 py-2 rounded-md shadow-xl"
          style={{
            left: tooltip.x + 14, top: tooltip.y - 10, maxWidth: 230,
            backgroundColor: "#0F1218",
            border: "1px solid #00E5CC40",
            boxShadow: "0 0 0 1px #00E5CC20, 0 4px 20px rgba(0,0,0,0.6)",
          }}>
          <p className="font-ticker text-xs text-[#E8ECF4] font-semibold leading-none mb-1">
            {tooltip.node.label}
          </p>
          {tooltip.node.name && (
            <p className="text-[11px] text-[#6B7280] truncate leading-snug">{tooltip.node.name}</p>
          )}
          {tooltip.node.sector && (
            <p className="font-ticker text-[10px] text-[#3A4152] mt-0.5">{tooltip.node.sector}</p>
          )}
          {tooltip.node.portfolio && tooltip.node.weight !== undefined && (
            <p className="font-ticker text-[10px] text-[#00E5CC] mt-1">
              Portfolio: {Math.round(tooltip.node.weight * 100)}%
            </p>
          )}
          {tooltip.node.isCascadeTarget && tooltip.node.cascadeSignalStrength !== undefined && (
            <p className="font-ticker text-[10px] text-[#FF4444] mt-0.5">
              Signal: {Math.round(tooltip.node.cascadeSignalStrength * 100)}%
              {tooltip.node.hop !== undefined && ` · hop ${tooltip.node.hop}`}
            </p>
          )}
          <p className="font-ticker text-[9px] text-[#3A4152] mt-1.5">Click to inspect edges →</p>
        </div>
      )}
    </div>
  );
});
