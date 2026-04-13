import { useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";
import type { ExplorerDataset, GraphEdgeDatum, GraphNodeDatum } from "../types/graph";

interface GraphCanvasProps {
  data: ExplorerDataset;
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

const nodeStyle = (node: GraphNodeDatum) => {
  switch (node.kind) {
    case "event":
      return { radius: EVENT_RADIUS, fill: "#ef8f3c", stroke: "#ffe1c0", opacity: 1 };
    case "holding":
      return { radius: 46, fill: "#b8ec65", stroke: "#e6f7c8", opacity: 1 };
    default:
      return { radius: 30, fill: "#121815", stroke: "#2f3a36", opacity: 0.36 };
  }
};

const edgeStyle = (edge: GraphEdgeDatum) => {
  if (edge.cascade) {
    return { color: "#d1cf8f", width: 3.6, opacity: 1 };
  }

  return { color: "#2d4d66", width: 1.2, opacity: 0.2 };
};

const labelLines = (node: GraphNodeDatum) => {
  if (node.kind === "event") {
    return ["Export", "Controls"];
  }

  return node.label.split(" ");
};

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

const edgePath = (edge: GraphEdgeDatum, nodesById: Map<string, GraphNodeDatum>) => {
  const source = nodesById.get(edge.source);
  const target = nodesById.get(edge.target);

  if (!source || !target) {
    return "";
  }

  const startX = source.x + EVENT_RADIUS - 18;
  const startY = source.y;
  const endX = target.x - HOLDING_WIDTH / 2 + 4;
  const endY = target.y;
  const midX = (startX + endX) / 2;
  const bend = endY < startY ? -42 : 42;

  const line = d3.path();
  line.moveTo(startX, startY);
  line.bezierCurveTo(midX - 26, startY + bend, midX + 38, endY - bend / 2, endX, endY);
  return line.toString();
};

const edgeLabelPosition = (targetId: string) => {
  if (targetId === "holding-orion") {
    return { x: 590, y: 206 };
  }

  if (targetId === "holding-vector") {
    return { x: 690, y: 286 };
  }

  return { x: 626, y: 388 };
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
      .attr("id", "event-glow")
      .append("feGaussianBlur")
      .attr("stdDeviation", 11);

    defs
      .append("marker")
      .attr("id", "edge-arrow")
      .attr("viewBox", "0 0 10 10")
      .attr("refX", 8)
      .attr("refY", 5)
      .attr("markerWidth", 7)
      .attr("markerHeight", 7)
      .attr("orient", "auto-start-reverse")
      .append("path")
      .attr("d", "M 0 0 L 10 5 L 0 10 z")
      .attr("fill", "#cabb71")
      .attr("opacity", 0.95);

    const cascadeGradient = defs.append("linearGradient").attr("id", "cascade-gradient");
    cascadeGradient.append("stop").attr("offset", "0%").attr("stop-color", "#f19142");
    cascadeGradient.append("stop").attr("offset", "48%").attr("stop-color", "#d5b96f");
    cascadeGradient.append("stop").attr("offset", "100%").attr("stop-color", "#9ad876");

    const holdingGradient = defs.append("linearGradient").attr("id", "holding-gradient");
    holdingGradient.append("stop").attr("offset", "0%").attr("stop-color", "#d9f29a");
    holdingGradient.append("stop").attr("offset", "100%").attr("stop-color", "#a9d66a");

    svg.append("rect").attr("width", CANVAS_WIDTH).attr("height", CANVAS_HEIGHT).attr("fill", "#070806");
    svg
      .append("ellipse")
      .attr("cx", 134)
      .attr("cy", 286)
      .attr("rx", 112)
      .attr("ry", 194)
      .attr("fill", "rgba(84, 97, 90, 0.06)");
    svg
      .append("ellipse")
      .attr("cx", 422)
      .attr("cy", 286)
      .attr("rx", 214)
      .attr("ry", 194)
      .attr("fill", "rgba(175, 113, 45, 0.08)");
    svg
      .append("ellipse")
      .attr("cx", 826)
      .attr("cy", 290)
      .attr("rx", 238)
      .attr("ry", 194)
      .attr("fill", "rgba(96, 126, 70, 0.075)");

    const graphLayer = svg
      .append("g")
      .attr("transform", `translate(${LAYOUT_OFFSET_X},${LAYOUT_OFFSET_Y})`);

    graphLayer
      .append("text")
      .attr("x", 34)
      .attr("y", 74)
      .attr("fill", "#70786d")
      .attr("font-size", 11)
      .attr("font-weight", 600)
      .attr("letter-spacing", "0.18em")
      .text("CONTEXT");

    graphLayer
      .append("text")
      .attr("x", 336)
      .attr("y", 74)
      .attr("fill", "#d0ac72")
      .attr("font-size", 11)
      .attr("font-weight", 700)
      .attr("letter-spacing", "0.18em")
      .text("TRIGGER");

    graphLayer
      .append("text")
      .attr("x", 742)
      .attr("y", 74)
      .attr("fill", "#b7cb81")
      .attr("font-size", 11)
      .attr("font-weight", 700)
      .attr("letter-spacing", "0.18em")
      .text("AFFECTED HOLDINGS");

    const edgeShadow = graphLayer.append("g");
    edgeShadow
      .selectAll("path")
      .data(data.edges.filter((edge) => edge.cascade))
      .enter()
      .append("path")
      .attr("d", (edge) => edgePath(edge, nodesById))
      .attr("fill", "none")
      .attr("stroke", "rgba(224, 188, 110, 0.18)")
      .attr("stroke-width", 10)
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
      .attr("stroke-dasharray", (edge) => (edge.cascade ? "0" : "5 10"))
      .attr("marker-end", (edge) => (edge.cascade ? "url(#edge-arrow)" : null));

    const edgeLabelGroup = graphLayer.append("g");
    const edgeLabels = edgeLabelGroup
      .selectAll("g.edge-label")
      .data(data.edges)
      .enter()
      .append("g")
      .attr("class", "edge-label")
      .attr("transform", (edge) => {
        const { x, y } = edgeLabelPosition(edge.target);
        return `translate(${x},${y})`;
      });

    edgeLabels
      .append("rect")
      .attr("x", -54)
      .attr("y", -13)
      .attr("width", 108)
      .attr("height", 24)
      .attr("rx", 12)
      .attr("fill", "rgba(9, 10, 8, 0.92)")
      .attr("stroke", (edge) => (edge.cascade ? "rgba(205, 171, 97, 0.36)" : "rgba(86, 106, 123, 0.18)"))
      .attr("stroke-width", 1);

    edgeLabels
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", 4)
      .attr("fill", (edge) => (edge.cascade ? "#f2eedf" : "#5f778d"))
      .attr("font-size", (edge) => (edge.cascade ? 11.5 : 11))
      .attr("font-weight", (edge) => (edge.cascade ? 700 : 500))
      .attr("letter-spacing", (edge) => (edge.cascade ? "0.01em" : "0"))
      .text((edge) => edge.label);

    const nodeGroup = graphLayer
      .append("g")
      .selectAll("g.node")
      .data(data.nodes)
      .enter()
      .append("g")
      .attr("class", "node")
      .attr("transform", (node) => `translate(${node.x},${node.y})`);

    const eventGroup = nodeGroup.filter((node) => node.kind === "event");
    eventGroup
      .append("circle")
      .attr("r", EVENT_RADIUS + 14)
      .attr("fill", "rgba(242, 153, 74, 0.14)")
      .attr("filter", "url(#event-glow)");
    eventGroup
      .append("circle")
      .attr("r", EVENT_RADIUS)
      .attr("fill", nodeStyle({ kind: "event" } as GraphNodeDatum).fill)
      .attr("stroke", "#ffe1c0")
      .attr("stroke-width", 2.6);

    const holdingGroup = nodeGroup.filter((node) => node.kind === "holding");
    holdingGroup
      .append("rect")
      .attr("x", -HOLDING_WIDTH / 2)
      .attr("y", -HOLDING_HEIGHT / 2)
      .attr("width", HOLDING_WIDTH)
      .attr("height", HOLDING_HEIGHT)
      .attr("rx", 26)
      .attr("fill", "rgba(164, 223, 114, 0.09)")
      .attr("stroke", "rgba(220, 239, 186, 0.22)");
    holdingGroup
      .append("rect")
      .attr("x", -HOLDING_WIDTH / 2)
      .attr("y", -HOLDING_HEIGHT / 2)
      .attr("width", HOLDING_WIDTH)
      .attr("height", HOLDING_HEIGHT)
      .attr("rx", 26)
      .attr("fill", "url(#holding-gradient)")
      .attr("stroke", "#edf7ca")
      .attr("stroke-width", 1.6);

    const contextGroup = nodeGroup.filter((node) => node.kind !== "event" && node.kind !== "holding");
    contextGroup
      .append("rect")
      .attr("x", -CONTEXT_WIDTH / 2)
      .attr("y", -CONTEXT_HEIGHT / 2)
      .attr("width", CONTEXT_WIDTH)
      .attr("height", CONTEXT_HEIGHT)
      .attr("rx", 18)
      .attr("fill", "rgba(17, 24, 21, 0.55)")
      .attr("stroke", "rgba(68, 80, 74, 0.28)");

    const eventLabel = eventGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("fill", "#f5efe3")
      .attr("font-family", "Georgia, 'Times New Roman', serif")
      .attr("font-size", 23)
      .attr("font-weight", 700);

    eventLabel
      .selectAll("tspan")
      .data((node) => labelLines(node).map((line, index) => ({ line, index, node })))
      .enter()
      .append("tspan")
      .attr("x", 0)
      .attr("dy", ({ index, node }) => {
        if (node.kind === "event") {
          return index === 0 ? "-0.44em" : "0.96em";
        }

        return index === 0 ? "-0.18em" : "1em";
      })
      .text(({ line }) => line);

    eventGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", 46)
      .attr("fill", "#7c6245")
      .attr("font-size", 11)
      .attr("font-weight", 600)
      .attr("letter-spacing", "0.08em")
      .text("POLICY EVENT");

    const holdingLabel = holdingGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", -6)
      .attr("fill", "#19230f")
      .attr("font-size", 14)
      .attr("font-weight", 700);

    holdingLabel
      .selectAll("tspan")
      .data((node) => labelLines(node).map((line, index) => ({ line, index })))
      .enter()
      .append("tspan")
      .attr("x", 0)
      .attr("dy", ({ index }) => (index === 0 ? "0" : "1.05em"))
      .text(({ line }) => line);

    holdingGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", 18)
      .attr("fill", "#445737")
      .attr("font-size", 10)
      .attr("font-weight", 600)
      .attr("letter-spacing", "0.08em")
      .text("EXPOSED HOLDING");

    holdingGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", 36)
      .attr("fill", "#445737")
      .attr("font-size", 11.5)
      .attr("font-weight", 600)
      .text((node) => holdingNote(node.id));

    const contextLabel = contextGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", -4)
      .attr("fill", "#c8cdc6")
      .attr("font-size", 12)
      .attr("font-weight", 700);

    contextLabel
      .selectAll("tspan")
      .data((node) => labelLines(node).map((line, index) => ({ line, index })))
      .enter()
      .append("tspan")
      .attr("x", 0)
      .attr("dy", ({ index }) => (index === 0 ? "0" : "1em"))
      .text(({ line }) => line);

    contextGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", 16)
      .attr("fill", "#6f7a72")
      .attr("font-size", 10)
      .attr("font-weight", 600)
      .attr("letter-spacing", "0.08em")
      .text("GHOSTED CONTEXT");
  }, [data, nodesById]);

  return (
    <div
      data-testid="graph-canvas"
      className="relative overflow-hidden rounded-[28px] border border-[#221e14] bg-[#070806] shadow-panel"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(109,211,255,0.06),transparent_20%),radial-gradient(circle_at_bottom_right,rgba(242,153,74,0.06),transparent_22%)]" />
      <div className="absolute left-6 top-6 flex items-center gap-3">
        <div className="rounded-full border border-[#5b4a25] bg-[#17130b] px-4 py-2 text-[11px] uppercase tracking-[0.24em] text-[#bca56f]">
          Entry state
        </div>
        <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-white/40">
          Fixed positions
        </div>
      </div>
      <svg
        ref={svgRef}
        viewBox="0 0 1120 560"
        className="relative z-10 h-[560px] w-full"
        aria-label="Event-triggered graph explorer"
      />
    </div>
  );
}
