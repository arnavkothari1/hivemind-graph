"use client";

import {
  useEffect, useRef, useCallback, useState, useMemo,
  forwardRef, useImperativeHandle,
} from "react";
import * as d3 from "d3";
import type { GraphNode, GraphEdge, GraphInitPayload, FeedCard } from "@/lib/types";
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
import { applyCascadeState }  from "./CascadeHighlighter";
import { EventContextPanel }   from "./EventContextPanel";
import { EdgeDetailPanel }     from "./EdgeDetailPanel";
import { GraphToolbar, type GraphDisplayMode } from "./GraphToolbar";
import { OverviewGraph, type OverviewNodeClickData } from "./OverviewGraph";
import { HoldingSpotlight }    from "./HoldingSpotlight";
import { PORTFOLIO_OVERVIEW_NODES, PORTFOLIO_OVERVIEW_EDGES } from "@/lib/mockData";

// ─── Overlay colours (one per simultaneous cascade event) ─────────────────────

const OVERLAY_COLORS = ["#FF4444", "#F59E0B", "#4F9CF9", "#A78BFA", "#22D3EE"];

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GraphExplorerHandle {
  panToNode:              (entityId: string) => void;
  selectNode:             (entityId: string) => void;
  deselectNode:           () => void;
  setCascadeMode:         (on: boolean) => void;
  collapseContextPanel:   (v: boolean) => void;
  fitView:                () => void;
  setGraphMode:           (m: GraphDisplayMode) => void;
}

interface Props {
  payload:         GraphInitPayload | null;    // active single-event cascade
  allPayloads:     GraphInitPayload[];          // for overlay mode
  feedCards:       FeedCard[];                  // for overview risk colouring
  onExitEventMode: () => void;
  onSeeInGraph:    (card: FeedCard) => void;   // for spotlight "Explore →"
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
  return d3.arc()({ innerRadius: r - 4, outerRadius: r, startAngle: -Math.PI / 2, endAngle: end }) ?? "";
}
function signalArcColor(s: number): string {
  return d3.interpolateRgb("#F59E0B", "#FF4444")(Math.max(0, Math.min(1, (s - 0.5) / 0.5)));
}

function hopOpacity(node: GraphNode, cascadeOn: boolean): string {
  if (node.isEventSource)    return "1";
  if (!cascadeOn)            return "1";
  if (!node.isCascadeTarget) return "0.25";
  const hop = node.hop ?? 1;
  return hop === 1 ? "1" : hop === 2 ? "0.85" : "0.7";
}

// ─── Overlay graph builder ─────────────────────────────────────────────────────

interface OverlayEdge extends GraphEdge { overlayColor: string }

function buildOverlayGraph(payloads: GraphInitPayload[]): {
  nodes: GraphNode[]; edges: OverlayEdge[];
} {
  const nodeMap = new Map<string, GraphNode>();
  const edgeList: OverlayEdge[] = [];

  payloads.forEach((payload, pi) => {
    const color = OVERLAY_COLORS[pi % OVERLAY_COLORS.length];
    const rawN  = payload.subgraph.nodes.map((n) => ({ ...n }));
    const rawE  = payload.subgraph.edges.map((e) => ({ ...e }));
    const { nodes, edges } = applyCascadeState(rawN, rawE, payload);

    nodes.forEach((n) => {
      if (!nodeMap.has(n.id)) {
        nodeMap.set(n.id, n);
      } else {
        const ex = nodeMap.get(n.id)!;
        if (n.isEventSource || n.isCascadeTarget) ex.isCascadeTarget = true;
        if ((n.cascadeSignalStrength ?? 0) > (ex.cascadeSignalStrength ?? 0)) {
          ex.cascadeSignalStrength = n.cascadeSignalStrength;
        }
      }
    });

    edges.forEach((e) => {
      edgeList.push({ ...e, overlayColor: e.isCascadePath ? color : "#3A4152" } as OverlayEdge);
    });
  });

  const nodes: GraphNode[] = [];
  nodeMap.forEach((n) => nodes.push(n));
  return { nodes, edges: edgeList };
}

// ─── Main component ───────────────────────────────────────────────────────────

export const GraphExplorer = forwardRef<GraphExplorerHandle, Props>(
  function GraphExplorer({ payload, allPayloads, feedCards, onExitEventMode, onSeeInGraph }, ref) {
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

  const [dimensions,        setDimensions]        = useState({ width: 800, height: 600 });
  const [tooltip,           setTooltip]           = useState<Tooltip | null>(null);
  const [cascadeActive,     setCascadeActive]      = useState(true);
  const [selectedNode,      setSelectedNode]      = useState<GraphNode | null>(null);
  const [isBuilding,        setIsBuilding]        = useState(false);
  const [contextCollapsed,  setContextCollapsed]  = useState(false);
  const [graphMode,         setGraphMode]         = useState<GraphDisplayMode>("overview");
  const [spotlightData,     setSpotlightData]     = useState<OverviewNodeClickData | null>(null);

  const cascadeActiveRef = useRef(true);
  useEffect(() => { cascadeActiveRef.current = cascadeActive; }, [cascadeActive]);

  // Auto-switch to cascade when payload arrives; back to overview when cleared
  useEffect(() => {
    if (payload !== null) {
      setGraphMode("cascade");
      setSpotlightData(null);
    } else {
      setGraphMode("overview");
    }
  }, [payload]);

  // Show "building" overlay on new cascade events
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

  // Resize observer
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // ── D3 cascade / overlay build ──────────────────────────────────────────────
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || dimensions.width === 0) return;
    if (graphMode === "overview") return;
    if (graphMode === "cascade" && !payload) return;
    if (graphMode === "overlay" && allPayloads.length === 0) return;

    const { width, height } = dimensions;
    timerRef.current?.stop();
    simRef.current?.stop();
    setSelectedNode(null);

    // Determine nodes + edges
    let nodes: GraphNode[];
    let edges: GraphEdge[];
    let overlayColors: string[] = [];

    if (graphMode === "overlay") {
      const merged = buildOverlayGraph(allPayloads);
      nodes = merged.nodes;
      edges = merged.edges;
      overlayColors = allPayloads.map((_, i) => OVERLAY_COLORS[i % OVERLAY_COLORS.length]);
    } else {
      const rawNodes = payload!.subgraph.nodes.map((n) => ({ ...n }));
      const rawEdges = payload!.subgraph.edges.map((e) => ({ ...e }));
      const result   = applyCascadeState(rawNodes, rawEdges, payload!);
      nodes = result.nodes;
      edges = result.edges;
    }

    // Pin event source at center
    const centerId  = payload?.center_entity_id ?? "";
    const centerNode = nodes.find((n) => n.id === centerId || n.isEventSource);
    if (centerNode) {
      centerNode.fx = width / 2; centerNode.fy = height / 2;
      centerNode.x  = width / 2; centerNode.y  = height / 2;
    }
    nodesRef.current = nodes;
    edgesRef.current = edges;

    // ── SVG scaffold ──────────────────────────────────────────────────────────
    const svg = d3.select(svgEl);
    svg.selectAll("*").remove();

    const defs = svg.append("defs");
    const arrowDefs = [
      { id: "arrow-cascade-red",   color: "#FF4444", opacity: 0.85 },
      { id: "arrow-cascade-amber", color: "#F59E0B", opacity: 0.85 },
      { id: "arrow-cascade-cyan",  color: "#00E5CC", opacity: 0.85 },
      { id: "arrow-cascade-blue",  color: "#4F9CF9", opacity: 0.85 },
      { id: "arrow-cascade-violet",color: "#A78BFA", opacity: 0.85 },
      { id: "arrow-normal",        color: "#3A4152", opacity: 0.45 },
    ];
    arrowDefs.forEach(({ id, color, opacity }) => {
      defs.append("marker")
        .attr("id", id).attr("viewBox", "0 -4 8 8")
        .attr("refX", 20).attr("refY", 0)
        .attr("markerWidth", 5).attr("markerHeight", 5)
        .attr("orient", "auto")
        .append("path").attr("d", "M0,-4L8,0L0,4")
        .attr("fill", color).attr("opacity", opacity);
    });
    const flt = defs.append("filter").attr("id", "glow-red");
    flt.append("feGaussianBlur").attr("stdDeviation", "4").attr("result", "blur");
    const feMerge = flt.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "blur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    // Zoom
    const g    = svg.append("g").attr("class", "graph-root");
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 4])
      .on("zoom", (ev) => g.attr("transform", ev.transform));
    zoomRef.current = zoom;
    svg.call(zoom);

    // Simulation
    const sim = createSimulation(nodes, edges, { width, height });
    simRef.current = sim;
    sim.alpha(0.8);
    for (let i = 0; i < 300; i++) sim.tick();
    if (centerNode) { centerNode.fx = null; centerNode.fy = null; }

    // ── Edge base layer ────────────────────────────────────────────────────────
    const linkG    = g.append("g").attr("class", "links");
    const linkBase = linkG
      .selectAll<SVGLineElement, GraphEdge>("line.base").data(edges).join("line")
      .attr("class", "base")
      .attr("stroke", (d) => {
        if (graphMode === "overlay") return (d as OverlayEdge).overlayColor ?? edgeCascadeColor(d);
        return edgeCascadeColor(d);
      })
      .attr("stroke-opacity", (d) => edgeBaseOpacity(d, true))
      .attr("stroke-width",   (d) => (d.isCascadePath ? 2 : 1))
      .attr("fill",           "none")
      .attr("marker-end", (d) =>
        (d.type === "SUPPLIED_BY" || d.type === "SUPPLIES_TO") ? `url(#${arrowIdForEdge(d)})` : null);
    linkBaseRef.current = linkBase;

    // Cascade overlay: marching ants (white dashes)
    const cascadeEdges = edges.filter((e) => e.isCascadePath);
    const linkOverlay  = linkG
      .selectAll<SVGLineElement, GraphEdge>("line.overlay").data(cascadeEdges).join("line")
      .attr("class",           "overlay")
      .attr("stroke",          "#FFFFFF")
      .attr("stroke-opacity",  0.45)
      .attr("stroke-width",    1)
      .attr("stroke-dasharray","6 4")
      .attr("fill",            "none")
      .attr("pointer-events",  "none");
    linkOverlayRef.current = linkOverlay;

    // ── Node groups ────────────────────────────────────────────────────────────
    const nodeG = g.append("g").attr("class", "nodes")
      .selectAll<SVGGElement, GraphNode>("g.node")
      .data(nodes, (d) => d.id)
      .join("g")
      .attr("class",   "node")
      .style("cursor", "pointer")
      .attr("opacity", 0);
    nodeGRef.current = nodeG;

    nodeG.call(
      d3.drag<SVGGElement, GraphNode>()
        .on("start", (ev, d) => { if (!ev.active) sim.alphaTarget(0.25).restart(); d.fx = d.x; d.fy = d.y; })
        .on("drag",  (ev, d) => { d.fx = ev.x; d.fy = ev.y; })
        .on("end",   (ev, d) => { if (!ev.active) sim.alphaTarget(0); d.fx = null; d.fy = null; })
    );

    // Event source pulsing ring
    nodeG.filter((d) => !!d.isEventSource)
      .append("circle").attr("r", nodeRadius).attr("fill", "none")
      .attr("stroke", "#FF4444").attr("stroke-width", 1.5)
      .attr("filter", "url(#glow-red)").attr("class", "node-source-pulse");

    nodeG.filter((d) => !!d.isEventSource)
      .append("text")
      .attr("text-anchor", "middle").attr("dy", "0.35em")
      .attr("font-size", 18).attr("font-weight", "700")
      .attr("fill", "#FF4444").attr("pointer-events", "none")
      .attr("font-family", "var(--font-ibm-plex-mono), monospace").text("!");

    // Main node circles
    nodeG.filter((d) => !d.isEventSource)
      .append("circle")
      .attr("r",            (d) => nodeRadius(d))
      .attr("fill",         (d) => nodeFillColor(d))
      .attr("stroke",       (d) => nodeStrokeColor(d))
      .attr("stroke-width", (d) => (d.isCascadeTarget ? 2 : 1.5));

    // Signal strength arcs
    nodeG.filter((d) => !!d.isCascadeTarget && !d.isEventSource)
      .append("path").attr("d", (d) => bgArcPath(nodeRadius(d)))
      .attr("fill", "#2A2F38").attr("pointer-events", "none");
    nodeG.filter((d) => !!d.isCascadeTarget && !d.isEventSource && (d.cascadeSignalStrength ?? 0) > 0)
      .append("path")
      .attr("d",   (d) => signalArcPath(nodeRadius(d), d.cascadeSignalStrength ?? 0))
      .attr("fill", (d) => signalArcColor(d.cascadeSignalStrength ?? 0))
      .attr("pointer-events", "none");

    // Outer glow ring on cascade targets
    nodeG.filter((d) => !!d.isCascadeTarget && !d.isEventSource)
      .append("circle")
      .attr("r",              (d) => nodeRadius(d) + 5)
      .attr("fill",           "none")
      .attr("stroke",         "#FF4444")
      .attr("stroke-width",   1)
      .attr("stroke-opacity", 0.3)
      .attr("pointer-events", "none");

    // Labels
    nodeG.filter((d) => !d.isEventSource)
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy",          (d) => nodeRadius(d) + 14)
      .attr("font-family", "var(--font-ibm-plex-mono), monospace")
      .attr("font-size",   (d) => (d.portfolio ? 11 : 9))
      .attr("font-weight", (d) => (d.portfolio ? "600" : "400"))
      .attr("fill",        (d) => (d.portfolio ? "#E8ECF4" : "#6B7280"))
      .attr("pointer-events", "none").text((d) => d.label);
    nodeG.filter((d) => !!d.isEventSource)
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy",   (d) => nodeRadius(d) + 16)
      .attr("font-family", "var(--font-ibm-plex-mono), monospace")
      .attr("font-size", 13).attr("font-weight", "700")
      .attr("fill", "#FF4444").attr("pointer-events", "none").text((d) => d.label);

    // Signal % badge
    nodeG.filter((d) => !!d.isCascadeTarget && (d.cascadeSignalStrength ?? 0) > 0)
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy",   (d) => nodeRadius(d) + 28)
      .attr("font-family", "var(--font-ibm-plex-mono), monospace")
      .attr("font-size", 11).attr("fill", "#FF6B6B").attr("opacity", 0.9)
      .attr("pointer-events", "none")
      .text((d) => `${Math.round((d.cascadeSignalStrength ?? 0) * 100)}%`);

    // Overlay legend
    if (graphMode === "overlay" && overlayColors.length > 1) {
      const legend = svg.append("g").attr("transform", `translate(14,${height - 14 - overlayColors.length * 18})`);
      allPayloads.forEach((p, i) => {
        const y = i * 18;
        legend.append("circle").attr("cx", 6).attr("cy", y + 6).attr("r", 5).attr("fill", overlayColors[i]);
        legend.append("text")
          .attr("x", 16).attr("y", y + 10)
          .attr("font-family", "var(--font-ibm-plex-mono), monospace")
          .attr("font-size", 9).attr("fill", "#8B9CB8")
          .text(p.center_entity_id + ": " + p.event_context.headline.slice(0, 28) + "…");
      });
    }

    // Hover + click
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

    // Tick handler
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

    // Marching ants timer
    const antTimer = d3.timer(() => {
      dashOffsetRef.current -= 0.8;
      linkOverlay.attr("stroke-dashoffset", dashOffsetRef.current);
    });
    timerRef.current = antTimer;

    // Fit + entrance animation
    const fit = computeFitTransform(nodes, width, height);
    svg.call(zoom.transform, fit);

    nodeG.transition()
      .delay((d) => {
        if (d.isEventSource)      return 80;
        if (!d.isCascadeTarget)   return 40;
        return 200 + ((d.hop ?? 1) - 1) * 80;
      })
      .duration(500).ease(d3.easeCubicOut)
      .attr("opacity", (d) => parseFloat(hopOpacity(d, true)));

    return () => { antTimer.stop(); sim.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphMode, payload, allPayloads, dimensions]);

  // Cascade toggle: update opacities
  useEffect(() => {
    linkBaseRef.current?.attr("stroke-opacity", (d) => edgeBaseOpacity(d, cascadeActive));
    linkOverlayRef.current?.attr("stroke-opacity", cascadeActive ? 0.45 : 0);
    nodeGRef.current?.attr("opacity", (d: GraphNode) => hopOpacity(d, cascadeActive));
  }, [cascadeActive]);

  // ── Zoom / layout helpers ─────────────────────────────────────────────────────
  const handleZoomIn  = useCallback(() => {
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

  // ── Panel ↔ graph ─────────────────────────────────────────────────────────────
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
        d3.zoomIdentity
          .translate(width / 2 - (node.x ?? 0) * scale, height / 2 - (node.y ?? 0) * scale)
          .scale(scale));
  }, [dimensions]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────────
  const isEventMode = payload !== null || graphMode === "overlay";
  useEffect(() => {
    if (!isEventMode) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape")              setSelectedNode(null);
      if (e.key === "t" || e.key === "T") setCascadeActive((v) => !v);
      if (e.key === "f" || e.key === "F") handleFitView();
      if (!svgRef.current || !zoomRef.current) return;
      const PAN = 60, s = d3.select(svgRef.current);
      if (e.key === "ArrowLeft")  { e.preventDefault(); s.call(zoomRef.current.translateBy,  PAN, 0); }
      if (e.key === "ArrowRight") { e.preventDefault(); s.call(zoomRef.current.translateBy, -PAN, 0); }
      if (e.key === "ArrowUp")    { e.preventDefault(); s.call(zoomRef.current.translateBy, 0,  PAN); }
      if (e.key === "ArrowDown")  { e.preventDefault(); s.call(zoomRef.current.translateBy, 0, -PAN); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isEventMode, handleFitView]);

  // ── Imperative handle ─────────────────────────────────────────────────────────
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
    setGraphMode:         (m)  => setGraphMode(m),
  }), [handleClickHolding, handleFitView]);

  // ── Overview interaction handlers ─────────────────────────────────────────────
  const handleOverviewNodeClick = useCallback((data: OverviewNodeClickData) => {
    if (data.screenX === -1) { setSpotlightData(null); return; } // background click
    if (!data.node.id) { setSpotlightData(null); return; }
    setSpotlightData(data);
  }, []);

  const handleSpotlightExplore = useCallback((card: FeedCard) => {
    setSpotlightData(null);
    onSeeInGraph(card);
  }, [onSeeInGraph]);

  const handleSpotlightFullGraph = useCallback(() => {
    if (!spotlightData) return;
    const card = feedCards.find((c) =>
      c.holdings_affected.some((h) => h.ticker === spotlightData.node.id)
    );
    if (card) { setSpotlightData(null); onSeeInGraph(card); }
  }, [spotlightData, feedCards, onSeeInGraph]);

  // ── Derived toolbar data ───────────────────────────────────────────────────────
  const cascadeLabel = payload?.event_context.headline ?? (graphMode === "overlay" ? "All events" : undefined);
  const allEventLabels = useMemo(() => allPayloads.map((p) => p.event_context.headline), [allPayloads]);

  const handleSetMode = useCallback((m: GraphDisplayMode) => {
    if (m === "overview") onExitEventMode();
    setGraphMode(m);
    setSpotlightData(null);
  }, [onExitEventMode]);

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden"
      style={{ backgroundColor: "#0D0F12" }}
    >
      {/* Grid background */}
      <div className="absolute inset-0 grid-bg opacity-60 pointer-events-none" />

      {/* ── OVERVIEW LAYER ─────────────────────────────────────────────────── */}
      <div
        className="absolute inset-0 transition-opacity duration-400"
        style={{
          opacity:       graphMode === "overview" ? 1 : 0,
          pointerEvents: graphMode === "overview" ? "auto" : "none",
        }}
      >
        <OverviewGraph
          nodes={PORTFOLIO_OVERVIEW_NODES}
          edges={PORTFOLIO_OVERVIEW_EDGES}
          feedCards={feedCards}
          width={dimensions.width}
          height={dimensions.height}
          onNodeClick={handleOverviewNodeClick}
        />

        {/* Overview label */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none">
          <p className="font-ticker text-[9px] text-[#1E2229] tracking-widest">
            PORTFOLIO OVERVIEW  ·  CLICK A HOLDING TO INSPECT
          </p>
        </div>

        {/* Holding Spotlight panel */}
        {spotlightData && spotlightData.node.id && (
          <HoldingSpotlight
            node={spotlightData.node}
            screenX={spotlightData.screenX}
            screenY={spotlightData.screenY}
            containerWidth={dimensions.width}
            containerHeight={dimensions.height}
            feedCards={feedCards}
            onExploreCascade={handleSpotlightExplore}
            onFullGraph={handleSpotlightFullGraph}
            onClose={() => setSpotlightData(null)}
          />
        )}
      </div>

      {/* ── CASCADE / OVERLAY LAYER ────────────────────────────────────────── */}
      <div
        className="absolute inset-0 transition-opacity duration-400"
        style={{
          opacity:       graphMode !== "overview" ? 1 : 0,
          pointerEvents: graphMode !== "overview" ? "auto" : "none",
        }}
      >
        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          className="absolute inset-0 w-full h-full"
        />
      </div>

      {/* ── Loading overlay ────────────────────────────────────────────────── */}
      {isBuilding && (
        <div
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3"
          style={{ backgroundColor: "rgba(13,15,18,0.85)", backdropFilter: "blur(4px)" }}
        >
          <div className="w-6 h-6 border-2 border-[#00E5CC] border-t-transparent rounded-full animate-spin" />
          <p className="font-ticker text-[12px] text-[#00E5CC] tracking-widest">
            BUILDING CASCADE VIEW...
          </p>
        </div>
      )}

      {/* ── Toolbar (always visible) ────────────────────────────────────────── */}
      <GraphToolbar
        graphMode={graphMode}
        cascadeActive={cascadeActive}
        cascadeLabel={cascadeLabel}
        cascadeTotal={payload?.cascade_paths.length}
        allEventLabels={allEventLabels}
        onSetMode={handleSetMode}
        onToggleCascade={() => setCascadeActive((v) => !v)}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitView={handleFitView}
        onResetLayout={handleResetLayout}
        onExitCascade={onExitEventMode}
      />

      {/* ── Event context panel (LEFT) — cascade/overlay only ──────────────── */}
      <EventContextPanel
        payload={graphMode !== "overview" ? payload : null}
        onClose={onExitEventMode}
        onHoverHolding={handleHoverHolding}
        onClickHolding={handleClickHolding}
        externalCollapsed={contextCollapsed}
        onCollapseChange={setContextCollapsed}
      />

      {/* ── Edge detail panel (RIGHT) — cascade/overlay only ───────────────── */}
      <EdgeDetailPanel
        node={graphMode !== "overview" ? selectedNode : null}
        edges={edgesRef.current}
        onClose={() => setSelectedNode(null)}
      />

      {/* ── Cascade-mode tooltip ───────────────────────────────────────────── */}
      {tooltip && graphMode !== "overview" && (
        <div
          className="absolute z-40 pointer-events-none px-3 py-2 rounded-md shadow-xl"
          style={{
            left: tooltip.x + 14, top: tooltip.y - 10, maxWidth: 230,
            backgroundColor: "#0F1218",
            border:    "1px solid #00E5CC40",
            boxShadow: "0 0 0 1px #00E5CC20, 0 4px 20px rgba(0,0,0,0.6)",
          }}
        >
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
