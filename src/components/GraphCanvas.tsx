import { useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";
import type { ExplorerDataset, GraphEdgeDatum, GraphNodeDatum } from "../types/graph";

interface GraphCanvasProps {
  data: ExplorerDataset;
}

const nodeStyle = (node: GraphNodeDatum) => {
  switch (node.kind) {
    case "event":
      return { radius: 64, fill: "#f2994a", stroke: "#ffd6ad", opacity: 1 };
    case "holding":
      return { radius: 42, fill: "#b7f171", stroke: "#dcffb8", opacity: 1 };
    default:
      return { radius: 34, fill: "#173042", stroke: "#4f6f86", opacity: 0.82 };
  }
};

const edgeStyle = (edge: GraphEdgeDatum) => {
  if (edge.cascade) {
    return { color: "#6dd3ff", width: 3, opacity: 0.95 };
  }

  return { color: "#33536a", width: 1.4, opacity: 0.48 };
};

const labelLines = (node: GraphNodeDatum) => {
  if (node.kind === "event") {
    return ["Export", "Controls"];
  }

  return node.label.split(" ");
};

export function GraphCanvas({ data }: GraphCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const nodesById = useMemo(
    () => new Map(data.nodes.map((node) => [node.id, node])),
    [data.nodes],
  );

  useEffect(() => {
    if (!svgRef.current) {
      return;
    }

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const defs = svg.append("defs");
    defs
      .append("filter")
      .attr("id", "soft-glow")
      .append("feGaussianBlur")
      .attr("stdDeviation", 9);

    svg
      .append("rect")
      .attr("width", 1120)
      .attr("height", 620)
      .attr("fill", "rgba(9, 20, 30, 0.58)");
    svg
      .append("circle")
      .attr("cx", 390)
      .attr("cy", 250)
      .attr("r", 160)
      .attr("fill", "rgba(242, 153, 74, 0.08)");

    const graphLayer = svg.append("g").attr("transform", "translate(40,40)");

    graphLayer
      .append("g")
      .selectAll("path")
      .data(data.edges)
      .enter()
      .append("path")
      .attr("d", (edge) => {
        const source = nodesById.get(edge.source);
        const target = nodesById.get(edge.target);
        if (!source || !target) {
          return "";
        }

        const line = d3.path();
        const mx = (source.x + target.x) / 2;
        line.moveTo(source.x, source.y);
        line.quadraticCurveTo(mx, source.y, target.x, target.y);
        return line.toString();
      })
      .attr("fill", "none")
      .attr("stroke", (edge) => edgeStyle(edge).color)
      .attr("stroke-width", (edge) => edgeStyle(edge).width)
      .attr("stroke-linecap", "round")
      .attr("opacity", (edge) => edgeStyle(edge).opacity)
      .attr("stroke-dasharray", (edge) => (edge.cascade ? "0" : "6 8"));

    graphLayer
      .append("g")
      .selectAll("text.edge-label")
      .data(data.edges)
      .enter()
      .append("text")
      .attr("class", "edge-label")
      .attr("x", (edge) => {
        const source = nodesById.get(edge.source);
        const target = nodesById.get(edge.target);
        return source && target ? (source.x + target.x) / 2 : 0;
      })
      .attr("y", (edge) => {
        const source = nodesById.get(edge.source);
        const target = nodesById.get(edge.target);
        return source && target ? (source.y + target.y) / 2 - 10 : 0;
      })
      .attr("text-anchor", "middle")
      .attr("fill", (edge) => (edge.cascade ? "#9fe2ff" : "#658096"))
      .attr("font-size", 12)
      .attr("font-weight", 600)
      .text((edge) => edge.label);

    const nodeGroup = graphLayer
      .append("g")
      .selectAll("g.node")
      .data(data.nodes)
      .enter()
      .append("g")
      .attr("class", "node")
      .attr("transform", (node) => `translate(${node.x},${node.y})`);

    nodeGroup
      .append("circle")
      .attr("r", (node) => nodeStyle(node).radius + (node.kind === "event" ? 10 : 0))
      .attr("fill", (node) => node.kind === "event" ? "rgba(242, 153, 74, 0.14)" : "transparent")
      .attr("filter", (node) => (node.kind === "event" ? "url(#soft-glow)" : null));

    nodeGroup
      .append("circle")
      .attr("r", (node) => nodeStyle(node).radius)
      .attr("fill", (node) => nodeStyle(node).fill)
      .attr("stroke", (node) => nodeStyle(node).stroke)
      .attr("stroke-width", (node) => (node.kind === "event" ? 2.5 : 1.8))
      .attr("opacity", (node) => nodeStyle(node).opacity);

    const nodeLabel = nodeGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("fill", (node) => (node.kind === "holding" ? "#10230f" : "#f7fbff"))
      .attr("font-size", (node) => (node.kind === "event" ? 14 : 12))
      .attr("font-weight", 700);

    nodeLabel
      .selectAll("tspan")
      .data((node) => labelLines(node).map((line, index) => ({ line, index, node })))
      .enter()
      .append("tspan")
      .attr("x", 0)
      .attr("dy", ({ index, node }) => {
        if (node.kind === "event") {
          return index === 0 ? "-0.12em" : "1.1em";
        }

        return index === 0 ? "-0.3em" : "1em";
      })
      .text(({ line }) => line);

    nodeGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", (node) => (node.kind === "event" ? 28 : labelLines(node).length > 1 ? 24 : 16))
      .attr("fill", (node) => (node.kind === "holding" ? "#294f26" : "#b9c6d2"))
      .attr("font-size", 11)
      .text((node) =>
        node.kind === "event"
          ? "Causal trigger"
          : node.kind === "holding"
            ? "Holding"
            : node.kind === "watcher"
              ? "Monitoring"
              : "Context",
      );
  }, [data, nodesById]);

  return (
    <div
      data-testid="graph-canvas"
      className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#07111a]/80 shadow-panel"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(109,211,255,0.12),transparent_22%),radial-gradient(circle_at_bottom_right,rgba(242,153,74,0.08),transparent_24%)]" />
      <div className="absolute left-6 top-6 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] uppercase tracking-[0.24em] text-mist">
        Event-centered explanation
      </div>
      <svg
        ref={svgRef}
        viewBox="0 0 1120 620"
        className="relative z-10 h-[620px] w-full"
        aria-label="Event-triggered graph explorer"
      />
    </div>
  );
}
