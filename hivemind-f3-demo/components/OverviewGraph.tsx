"use client";

import { useEffect, useRef, useCallback } from "react";
import * as d3 from "d3";
import type { GraphNode, GraphEdge, FeedCard } from "@/lib/types";

// ─── Risk helpers ─────────────────────────────────────────────────────────────

type RiskLevel = "critical" | "high" | "watch" | "clear";

const RISK_RANK: Record<RiskLevel, number> = { critical: 3, high: 2, watch: 1, clear: 0 };

function nodeRisk(nodeId: string, cards: FeedCard[]): RiskLevel {
  let best: RiskLevel = "clear";
  for (const card of cards) {
    if (!card.holdings_affected.some((h) => h.ticker === nodeId)) continue;
    const mag = card.signal_magnitude;
    const tier: RiskLevel = mag === "critical" ? "critical"
                           : mag === "major"    ? "high"
                           : mag === "moderate" ? "watch"
                           :                     "clear";
    if (RISK_RANK[tier] > RISK_RANK[best]) best = tier;
  }
  return best;
}

function riskFill(level: RiskLevel): string {
  if (level === "critical") return "rgba(255,68,68,0.15)";
  if (level === "high")     return "rgba(245,158,11,0.12)";
  if (level === "watch")    return "rgba(234,179,8,0.10)";
  return "rgba(0,229,204,0.08)";
}
function riskStroke(level: RiskLevel): string {
  if (level === "critical") return "#FF4444";
  if (level === "high")     return "#F59E0B";
  if (level === "watch")    return "#EAB308";
  return "#00E5CC";
}

function activeEventCount(nodeId: string, cards: FeedCard[]): number {
  return cards.filter((c) => c.holdings_affected.some((h) => h.ticker === nodeId)).length;
}

// ─── Edge style helpers ───────────────────────────────────────────────────────

interface EdgeStyle { stroke: string; width: number; dash: string | null; opacity: number }
function edgeStyle(e: GraphEdge): EdgeStyle {
  const isSupply = e.type === "SUPPLIED_BY" || e.type === "SUPPLIES_TO";
  const isComp   = e.type === "COMPETES_WITH";
  return {
    stroke:  isSupply ? "#2A4070" : isComp ? "#3D2A5A" : "#1E3A4A",
    width:   e.significance === "critical" ? 2.5 : e.significance === "important" ? 1.5 : 0.75,
    dash:    isComp ? "5 3" : null,
    opacity: e.significance === "notable"  ? 0.35 : 0.65,
  };
}

function nodeId(n: GraphNode | string): string {
  return typeof n === "string" ? n : n.id;
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface OverviewNodeClickData {
  node:     GraphNode;
  screenX:  number; // relative to container
  screenY:  number;
}

interface Props {
  nodes:       GraphNode[];
  edges:       GraphEdge[];
  feedCards:   FeedCard[];
  width:       number;
  height:      number;
  onNodeClick: (data: OverviewNodeClickData) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function OverviewGraph({ nodes, edges, feedCards, width, height, onNodeClick }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  // Stable callback ref to avoid D3 stale closure on feedCards
  const onNodeClickRef = useRef(onNodeClick);
  onNodeClickRef.current = onNodeClick;
  const feedCardsRef = useRef(feedCards);
  feedCardsRef.current = feedCards;

  const buildGraph = useCallback(() => {
    const svgEl = svgRef.current;
    if (!svgEl || width === 0) return;

    const cx = width  / 2;
    const cy = height / 2;
    const outerR = Math.min(width, height) * 0.38;
    const innerR = Math.min(width, height) * 0.13;

    const portNodes = nodes.filter((n) => n.portfolio);
    const depNodes  = nodes.filter((n) => !n.portfolio);

    // ── Fixed radial positions ───────────────────────────────────────────────
    const pos = new Map<string, { x: number; y: number }>();
    portNodes.forEach((n, i) => {
      const a = (i / portNodes.length) * 2 * Math.PI - Math.PI / 2;
      pos.set(n.id, { x: cx + outerR * Math.cos(a), y: cy + outerR * Math.sin(a) });
    });
    depNodes.forEach((n, i) => {
      const a = (i / Math.max(1, depNodes.length)) * 2 * Math.PI;
      pos.set(n.id, { x: cx + innerR * Math.cos(a), y: cy + innerR * Math.sin(a) });
    });

    // ── SVG ──────────────────────────────────────────────────────────────────
    const svg = d3.select(svgEl);
    svg.selectAll("*").remove();

    const defs = svg.append("defs");
    // Glow filter for critical nodes
    const glowFlt = defs.append("filter").attr("id", "ov-glow");
    glowFlt.append("feGaussianBlur").attr("stdDeviation", "4").attr("result", "blur");
    const fm = glowFlt.append("feMerge");
    fm.append("feMergeNode").attr("in", "blur");
    fm.append("feMergeNode").attr("in", "SourceGraphic");

    // Zoom + pan
    const g    = svg.append("g");
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.35, 3.5])
      .on("zoom", (ev) => g.attr("transform", ev.transform));
    svg.call(zoom);

    // ── Edges ────────────────────────────────────────────────────────────────
    const visEdges = edges.filter((e) => e.significance !== "notable");
    const edgeG    = g.append("g").attr("class", "ov-edges");
    const edgeSel  = edgeG.selectAll<SVGLineElement, GraphEdge>("line").data(visEdges).join("line");

    edgeSel.each(function(d) {
      const { stroke, width: w, dash, opacity } = edgeStyle(d);
      const src = pos.get(nodeId(d.source));
      const tgt = pos.get(nodeId(d.target));
      if (!src || !tgt) return;
      const sel = d3.select(this);
      sel.attr("x1", src.x).attr("y1", src.y)
         .attr("x2", tgt.x).attr("y2", tgt.y)
         .attr("stroke",          stroke)
         .attr("stroke-width",    w)
         .attr("stroke-opacity",  opacity)
         .attr("stroke-dasharray", dash);
    });

    // ── Nodes ────────────────────────────────────────────────────────────────
    const nodeG = g.append("g").attr("class", "ov-nodes");
    const grps  = nodeG.selectAll<SVGGElement, GraphNode>("g.ov-node")
      .data([...portNodes, ...depNodes], (d) => d.id)
      .join("g")
      .attr("class", "ov-node")
      .attr("transform", (d) => {
        const p = pos.get(d.id) ?? { x: cx, y: cy };
        return `translate(${p.x},${p.y})`;
      })
      .attr("opacity", 0);

    // ── Portfolio nodes ───────────────────────────────────────────────────────
    grps.filter((d) => !!d.portfolio).each(function(d) {
      const risk  = nodeRisk(d.id, feedCardsRef.current);
      const fill  = riskFill(risk);
      const stroke = riskStroke(risk);
      const r     = 14 + (d.weight ?? 0) * 28; // 14–24px range

      const grp = d3.select<SVGGElement, GraphNode>(this as SVGGElement);

      // Outer glow ring (critical/high only — animated via CSS class)
      if (risk === "critical" || risk === "high") {
        grp.append("circle")
          .attr("class", risk === "critical" ? "ov-critical-pulse" : "ov-high-pulse")
          .attr("r", r + 8).attr("fill", "none")
          .attr("stroke", stroke).attr("stroke-width", 1.5)
          .attr("pointer-events", "none");
      }

      // Main circle
      grp.append("circle")
        .attr("r",            r)
        .attr("fill",         fill)
        .attr("stroke",       stroke)
        .attr("stroke-width", 2)
        .attr("style",        risk === "critical" ? "filter: url(#ov-glow)" : "");

      // Ticker label
      grp.append("text")
        .attr("text-anchor", "middle").attr("dy", "0.35em")
        .attr("font-family", "var(--font-ibm-plex-mono), monospace")
        .attr("font-size", 11).attr("font-weight", "700")
        .attr("fill", stroke).attr("pointer-events", "none")
        .text(d.label);

      // Weight % below
      grp.append("text")
        .attr("text-anchor", "middle").attr("dy", r + 14)
        .attr("font-family", "var(--font-ibm-plex-mono), monospace")
        .attr("font-size", 9).attr("fill", "#4A5568")
        .attr("pointer-events", "none")
        .text(`${Math.round((d.weight ?? 0) * 100)}%`);

      // Event count badge
      const cnt = activeEventCount(d.id, feedCardsRef.current);
      if (cnt > 0) {
        const bx = r * 0.72, by = -r * 0.72;
        grp.append("circle")
          .attr("cx", bx).attr("cy", by).attr("r", 8)
          .attr("fill", stroke)
          .attr("stroke", "#0D0F12").attr("stroke-width", 1.5);
        grp.append("text")
          .attr("x", bx).attr("y", by)
          .attr("text-anchor", "middle").attr("dy", "0.35em")
          .attr("font-family", "var(--font-ibm-plex-mono), monospace")
          .attr("font-size", 9).attr("font-weight", "700")
          .attr("fill", "#0D0F12").attr("pointer-events", "none")
          .text(cnt);
      }
    });

    // ── Dependency nodes ──────────────────────────────────────────────────────
    grps.filter((d) => !d.portfolio).each(function(d) {
      const grp = d3.select<SVGGElement, GraphNode>(this as SVGGElement);
      grp.append("circle")
        .attr("r", 9).attr("fill", "#141820")
        .attr("stroke", "#2A3548").attr("stroke-width", 1.5);
      grp.append("text")
        .attr("text-anchor", "middle").attr("dy", "0.35em")
        .attr("font-family", "var(--font-ibm-plex-mono), monospace")
        .attr("font-size", 8).attr("fill", "#3A4152")
        .attr("pointer-events", "none").text(d.label);
    });

    // ── Entrance animation ────────────────────────────────────────────────────
    grps.transition()
      .delay((_, i) => i * 55).duration(480).ease(d3.easeCubicOut)
      .attr("opacity", 1);

    // ── Interactions (portfolio nodes only) ───────────────────────────────────
    const portGrps = grps.filter((d) => !!d.portfolio).style("cursor", "pointer");

    portGrps
      .on("mouseenter", (_ev: MouseEvent, d: GraphNode) => {
        const connected = new Set([d.id]);
        visEdges.forEach((e) => {
          const s = nodeId(e.source), t = nodeId(e.target);
          if (s === d.id || t === d.id) { connected.add(s); connected.add(t); }
        });
        edgeSel.attr("stroke-opacity", (e) => {
          const s = nodeId(e.source), t = nodeId(e.target);
          return (s === d.id || t === d.id) ? 0.9 : 0.06;
        });
        grps.transition().duration(150)
          .attr("opacity", (nd) => connected.has(nd.id) ? 1 : 0.15);
      })
      .on("mouseleave", () => {
        edgeSel.each(function(e) {
          d3.select(this).attr("stroke-opacity", edgeStyle(e).opacity);
        });
        grps.transition().duration(200).attr("opacity", 1);
      })
      .on("click", (ev: MouseEvent, d: GraphNode) => {
        ev.stopPropagation();
        const transform = d3.zoomTransform(svgEl);
        const p         = pos.get(d.id)!;
        const [sx, sy]  = transform.apply([p.x, p.y]);
        onNodeClickRef.current({ node: d, screenX: sx, screenY: sy });
      });

    // Clicking on background closes spotlight
    svg.on("click", () => onNodeClickRef.current({ node: {} as GraphNode, screenX: -1, screenY: -1 }));
  }, [nodes, edges, width, height]);

  // Rebuild on layout/data changes
  useEffect(() => { buildGraph(); }, [buildGraph]);

  // Re-color nodes when feedCards change (without full rebuild)
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    d3.select(svgEl).selectAll<SVGGElement, GraphNode>("g.ov-node")
      .filter((d) => !!d.portfolio)
      .each(function(d) {
        const risk   = nodeRisk(d.id, feedCards);
        const fill   = riskFill(risk);
        const stroke = riskStroke(risk);
        const grp    = d3.select<SVGGElement, GraphNode>(this as SVGGElement);
        grp.select("circle:not(.ov-critical-pulse):not(.ov-high-pulse)")
          .attr("fill",   fill)
          .attr("stroke", stroke);
        grp.selectAll("text.ov-ticker").attr("fill", stroke);
      });
  }, [feedCards]);

  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      className="absolute inset-0 w-full h-full"
    />
  );
}
