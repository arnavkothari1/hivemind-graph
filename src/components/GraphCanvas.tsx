import { useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";
import type { ExplorerDataset, GraphEdgeDatum, GraphNodeDatum } from "../types/graph";

interface GraphCanvasProps {
  data: ExplorerDataset;
}

const CANVAS_WIDTH = 1120;
const CANVAS_HEIGHT = 620;
const LAYOUT_OFFSET_X = 32;
const LAYOUT_OFFSET_Y = 18;

const nodeStyle = (node: GraphNodeDatum) => {
  switch (node.kind) {
    case "event":
      return { radius: 76, fill: "#f2994a", stroke: "#ffe2c3", opacity: 1 };
    case "holding":
      return { radius: 48, fill: "#cbf36d", stroke: "#efffbf", opacity: 1 };
    default:
      return { radius: 32, fill: "#112536", stroke: "#456076", opacity: 0.72 };
  }
};

const edgeStyle = (edge: GraphEdgeDatum) => {
  if (edge.cascade) {
    return { color: "#65d2ff", width: 3.4, opacity: 1 };
  }

  return { color: "#2d4d66", width: 1.25, opacity: 0.28 };
};

const labelLines = (node: GraphNodeDatum) => {
  if (node.kind === "event") {
    return ["Export", "Controls"];
  }

  return node.label.split(" ");
};

const edgePath = (edge: GraphEdgeDatum, nodesById: Map<string, GraphNodeDatum>) => {
  const source = nodesById.get(edge.source);
  const target = nodesById.get(edge.target);

  if (!source || !target) {
    return "";
  }

  const line = d3.path();
  const midX = (source.x + target.x) / 2;
  const controlY = edge.cascade
    ? source.y < target.y
      ? source.y - 26
      : source.y + 24
    : source.y < target.y
      ? source.y + 34
      : source.y - 38;

  line.moveTo(source.x, source.y);
  line.quadraticCurveTo(midX, controlY, target.x, target.y);
  return line.toString();
};

const edgeLabelPosition = (edge: GraphEdgeDatum, nodesById: Map<string, GraphNodeDatum>) => {
  const source = nodesById.get(edge.source);
  const target = nodesById.get(edge.target);

  if (!source || !target) {
    return { x: 0, y: 0 };
  }

  const midX = (source.x + target.x) / 2;
  const midY = (source.y + target.y) / 2;

  if (edge.source === "event-export-controls") {
    return { x: midX - 8, y: midY - 14 };
  }

  if (edge.target === "event-export-controls") {
    return { x: midX - 12, y: midY + 10 };
  }

  return { x: midX + 4, y: midY - 12 };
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
      .attr("stdDeviation", 10);

    const cascadeGradient = defs.append("linearGradient").attr("id", "cascade-gradient");
    cascadeGradient.append("stop").attr("offset", "0%").attr("stop-color", "#f3b06a");
    cascadeGradient.append("stop").attr("offset", "35%").attr("stop-color", "#80dfff");
    cascadeGradient.append("stop").attr("offset", "100%").attr("stop-color", "#c7ef78");

    const holdingGradient = defs.append("linearGradient").attr("id", "holding-gradient");
    holdingGradient.append("stop").attr("offset", "0%").attr("stop-color", "#dbff92");
    holdingGradient.append("stop").attr("offset", "100%").attr("stop-color", "#b7f171");

    svg.append("rect").attr("width", CANVAS_WIDTH).attr("height", CANVAS_HEIGHT).attr("fill", "#07111a");
    svg
      .append("circle")
      .attr("cx", 412)
      .attr("cy", 302)
      .attr("r", 184)
      .attr("fill", "rgba(242, 153, 74, 0.07)");
    svg
      .append("circle")
      .attr("cx", 872)
      .attr("cy", 294)
      .attr("r", 148)
      .attr("fill", "rgba(109, 211, 255, 0.045)");

    const graphLayer = svg
      .append("g")
      .attr("transform", `translate(${LAYOUT_OFFSET_X},${LAYOUT_OFFSET_Y})`);

    graphLayer
      .append("text")
      .attr("x", 84)
      .attr("y", 78)
      .attr("fill", "#8096ab")
      .attr("font-size", 13)
      .attr("font-weight", 600)
      .text("Muted context");

    graphLayer
      .append("text")
      .attr("x", 520)
      .attr("y", 92)
      .attr("fill", "#8bbcd0")
      .attr("font-size", 13)
      .attr("font-weight", 600)
      .text("Primary cascade");

    graphLayer
      .append("text")
      .attr("x", 898)
      .attr("y", 122)
      .attr("fill", "#b0c38d")
      .attr("font-size", 13)
      .attr("font-weight", 600)
      .text("Affected holdings");

    const edgeShadow = graphLayer.append("g");
    edgeShadow
      .selectAll("path")
      .data(data.edges.filter((edge) => edge.cascade))
      .enter()
      .append("path")
      .attr("d", (edge) => edgePath(edge, nodesById))
      .attr("fill", "none")
      .attr("stroke", "rgba(101, 210, 255, 0.18)")
      .attr("stroke-width", 11)
      .attr("stroke-linecap", "round")
      .attr("opacity", 0.8);

    const edgeGroup = graphLayer.append("g");
    edgeGroup
      .selectAll("path")
      .data(data.edges)
      .enter()
      .append("path")
      .attr("d", (edge) => edgePath(edge, nodesById))
      .attr("fill", "none")
      .attr("stroke", (edge) => (edge.cascade ? "url(#cascade-gradient)" : edgeStyle(edge).color))
      .attr("stroke-width", (edge) => edgeStyle(edge).width)
      .attr("stroke-linecap", "round")
      .attr("opacity", (edge) => edgeStyle(edge).opacity)
      .attr("stroke-dasharray", (edge) => (edge.cascade ? "0" : "5 10"));

    graphLayer
      .append("g")
      .selectAll("text.edge-label")
      .data(data.edges)
      .enter()
      .append("text")
      .attr("class", "edge-label")
      .attr("x", (edge) => edgeLabelPosition(edge, nodesById).x)
      .attr("y", (edge) => edgeLabelPosition(edge, nodesById).y)
      .attr("text-anchor", "middle")
      .attr("fill", (edge) => (edge.cascade ? "#d6f6ff" : "#5f778d"))
      .attr("font-size", (edge) => (edge.cascade ? 12.5 : 11))
      .attr("font-weight", (edge) => (edge.cascade ? 700 : 500))
      .attr("letter-spacing", (edge) => (edge.cascade ? "0.01em" : "0"))
      .text((edge) => edge.label);

    graphLayer
      .append("g")
      .selectAll("text.node-caption")
      .data(data.nodes.filter((node) => node.kind === "holding"))
      .enter()
      .append("text")
      .attr("class", "node-caption")
      .attr("x", (node) => node.x)
      .attr("y", (node) => node.y + 82)
      .attr("text-anchor", "middle")
      .attr("fill", "#8ea2b4")
      .attr("font-size", 12)
      .attr("font-weight", 500)
      .text("Direct holding exposure");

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
      .attr("fill", (node) => {
        if (node.kind === "event") {
          return "rgba(242, 153, 74, 0.18)";
        }

        if (node.kind === "holding") {
          return "rgba(183, 241, 113, 0.08)";
        }

        return "transparent";
      })
      .attr("filter", (node) => (node.kind === "event" ? "url(#soft-glow)" : null));

    nodeGroup
      .append("circle")
      .attr("r", (node) => nodeStyle(node).radius)
      .attr("fill", (node) => (node.kind === "holding" ? "url(#holding-gradient)" : nodeStyle(node).fill))
      .attr("stroke", (node) => nodeStyle(node).stroke)
      .attr("stroke-width", (node) => {
        if (node.kind === "event") {
          return 2.8;
        }

        return node.kind === "holding" ? 2.2 : 1.5;
      })
      .attr("opacity", (node) => nodeStyle(node).opacity);

    nodeGroup
      .filter((node) => node.kind === "holding")
      .append("circle")
      .attr("r", (node) => nodeStyle(node).radius + 7)
      .attr("fill", "transparent")
      .attr("stroke", "rgba(203, 243, 109, 0.32)")
      .attr("stroke-width", 1.4);

    const nodeLabel = nodeGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("fill", (node) => (node.kind === "holding" ? "#10230f" : "#f7fbff"))
      .attr("font-size", (node) => (node.kind === "event" ? 16 : 12.5))
      .attr("font-weight", (node) => (node.kind === "event" ? 800 : 700));

    nodeLabel
      .selectAll("tspan")
      .data((node) => labelLines(node).map((line, index) => ({ line, index, node })))
      .enter()
      .append("tspan")
      .attr("x", 0)
      .attr("dy", ({ index, node }) => {
        if (node.kind === "event") {
          return index === 0 ? "-0.2em" : "1em";
        }

        return index === 0 ? "-0.3em" : "1em";
      })
      .text(({ line }) => line);

    nodeGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", (node) => (node.kind === "event" ? 34 : labelLines(node).length > 1 ? 26 : 18))
      .attr("fill", (node) => (node.kind === "holding" ? "#3b5f31" : "#b9c6d2"))
      .attr("font-size", 11)
      .attr("font-weight", (node) => (node.kind === "event" ? 600 : 500))
      .text((node) =>
        node.kind === "event"
          ? "Primary trigger"
          : node.kind === "holding"
            ? "Portfolio holding"
            : node.kind === "watcher"
              ? "Impact monitor"
              : "Context",
      );
  }, [data, nodesById]);

  return (
    <div
      data-testid="graph-canvas"
      className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#07111a]/80 shadow-panel"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(109,211,255,0.12),transparent_22%),radial-gradient(circle_at_bottom_right,rgba(242,153,74,0.08),transparent_24%)]" />
      <div className="absolute left-6 top-6 flex items-center gap-3">
        <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] uppercase tracking-[0.24em] text-mist">
          Event-centered explanation
        </div>
        <div className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-white/45">
          Deterministic layout
        </div>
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
