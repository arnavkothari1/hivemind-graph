import { useMemo, useState } from "react";
import { GraphCanvasStable } from "./GraphCanvasStable";
import { EventPanel } from "./EventPanel";
import { buildGraphView } from "../lib/graphView";
import { feature3Data } from "../lib/feature3Data";
import type { ExplorerMode, GraphFocus, GraphNodeDatum } from "../types/graph";

const EVENT_NODE_ID = "event-tsmc-shutdown";
const MAX_PRIMARY_HOLDINGS = 4;
const DEFAULT_EVENT_FOCUS: GraphFocus = { type: "event", id: EVENT_NODE_ID };

const rankedHoldingDetails = Object.values(feature3Data.holdingDetails).slice().sort(
  (left, right) => left.severityRank - right.severityRank || right.severityScore - left.severityScore,
);

const rankedHoldingIds = rankedHoldingDetails.map((holding) => holding.id);

const pathHoldingId = (pathId: string) => {
  const detail = feature3Data.edgeDetails[pathId];
  return detail?.toId.startsWith("holding-") ? detail.toId : null;
};

const primaryHoldingSet = (focus: GraphFocus | null) => {
  const base = rankedHoldingIds.slice(0, MAX_PRIMARY_HOLDINGS);
  const focusHoldingId =
    focus?.type === "holding"
      ? focus.id
      : focus?.type === "path"
        ? pathHoldingId(focus.id)
        : null;

  if (!focusHoldingId || base.includes(focusHoldingId)) {
    return base;
  }

  return [...base.slice(0, MAX_PRIMARY_HOLDINGS - 1), focusHoldingId];
};

const nodeToFocus = (node: GraphNodeDatum): GraphFocus =>
  node.kind === "holding"
    ? { type: "holding", id: node.id }
    : node.kind === "watcher"
      ? { type: "related_node", id: node.id }
      : { type: "event", id: node.id };

export function GraphExplorer() {
  const [mode, setMode] = useState<ExplorerMode>("cascade");
  const [activeFocus, setActiveFocus] = useState<GraphFocus | null>(DEFAULT_EVENT_FOCUS);
  const [hoverFocus, setHoverFocus] = useState<GraphFocus | null>(null);
  const [showAllHoldings, setShowAllHoldings] = useState(false);

  const primaryHoldingIds = useMemo(() => primaryHoldingSet(activeFocus), [activeFocus]);
  const expandedNodeIds = useMemo(
    () => (mode === "explore" ? [EVENT_NODE_ID, ...primaryHoldingIds] : []),
    [mode, primaryHoldingIds],
  );
  const baseView = useMemo(
    () => buildGraphView(feature3Data, expandedNodeIds),
    [expandedNodeIds],
  );

  const visibleNodeIds = useMemo(() => {
    const ids = new Set<string>([EVENT_NODE_ID, ...primaryHoldingIds]);

    if (mode === "explore") {
      for (const node of baseView.nodes) {
        ids.add(node.id);
      }
    }

    if (activeFocus?.type === "related_node") {
      ids.add(activeFocus.id);
    }

    return ids;
  }, [activeFocus, baseView.nodes, mode, primaryHoldingIds]);

  const graphView = useMemo(
    () => ({
      nodes: baseView.nodes.filter((node) => visibleNodeIds.has(node.id)),
      edges: baseView.edges.filter(
        (edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target),
      ),
    }),
    [baseView.edges, baseView.nodes, visibleNodeIds],
  );

  const overflowHoldings = rankedHoldingDetails.slice(MAX_PRIMARY_HOLDINGS);

  const resolveNode = (nodeId: string) =>
    graphView.nodes.find((entry) => entry.id === nodeId) ??
    feature3Data.nodes.find((entry) => entry.id === nodeId) ??
    baseView.nodes.find((entry) => entry.id === nodeId) ??
    null;

  const clearToModeDefault = () => {
    setActiveFocus(mode === "cascade" ? DEFAULT_EVENT_FOCUS : null);
  };

  const handleModeChange = (nextMode: ExplorerMode) => {
    if (nextMode === mode) {
      return;
    }

    setMode(nextMode);
    setHoverFocus(null);
    setShowAllHoldings(false);

    if (nextMode === "cascade") {
      if (activeFocus?.type === "holding" || activeFocus?.type === "path") {
        return;
      }

      setActiveFocus(DEFAULT_EVENT_FOCUS);
      return;
    }

    if (activeFocus?.type === "holding" || activeFocus?.type === "path") {
      return;
    }

    setActiveFocus(null);
  };

  const handleNodeHover = (nodeId: string | null) => {
    if (!nodeId) {
      setHoverFocus(null);
      return;
    }

    const node = resolveNode(nodeId);
    if (!node) {
      setHoverFocus(null);
      return;
    }

    if (node.kind === "watcher" && mode !== "explore") {
      setHoverFocus(null);
      return;
    }

    setHoverFocus(nodeToFocus(node));
  };

  const handleEdgeHover = (edgeId: string | null) => {
    setHoverFocus(edgeId ? { type: "path", id: edgeId } : null);
  };

  const handleHoldingSelection = (holdingId: string) => {
    setHoverFocus(null);
    setActiveFocus((current) => {
      if (current?.type === "holding" && current.id === holdingId) {
        return mode === "cascade" ? DEFAULT_EVENT_FOCUS : null;
      }

      return { type: "holding", id: holdingId };
    });
  };

  const handleNodeClick = (nodeId: string) => {
    const node = resolveNode(nodeId);
    if (!node) {
      return;
    }

    setHoverFocus(null);

    if (node.kind === "holding") {
      handleHoldingSelection(node.id);
      return;
    }

    if (node.kind === "watcher") {
      if (mode !== "explore") {
        return;
      }

      setActiveFocus((current) =>
        current?.type === "related_node" && current.id === node.id
          ? null
          : { type: "related_node", id: node.id },
      );
      return;
    }

    setActiveFocus({ type: "event", id: node.id });
  };

  const handleEdgeClick = (edgeId: string) => {
    setHoverFocus(null);
    setActiveFocus((current) => {
      if (current?.type === "path" && current.id === edgeId) {
        return mode === "cascade" ? DEFAULT_EVENT_FOCUS : null;
      }

      return { type: "path", id: edgeId };
    });
  };

  const activeHoldingDetail = activeFocus?.type === "holding"
    ? feature3Data.holdingDetails[activeFocus.id]
    : null;
  const activePathDetail = activeFocus?.type === "path"
    ? feature3Data.edgeDetails[activeFocus.id]
    : null;
  const activeRelatedNodeDetail = activeFocus?.type === "related_node"
    ? feature3Data.relatedNodeDetails[activeFocus.id]
    : null;

  const visibleRelatedNodes = graphView.nodes.filter((node) => node.kind === "watcher");

  return (
    <div className="mx-auto flex min-h-screen max-w-[1680px] flex-col text-white">
      <header className="flex items-center justify-between border-b border-white/5 px-7 py-4">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 rounded-full bg-[#ea580c] shadow-[0_0_14px_rgba(234,88,12,0.6)]" />
          <div className="text-xs font-semibold uppercase tracking-[0.34em] text-[#ea6d30]">Signal</div>
          <div className="text-xs font-medium uppercase tracking-[0.3em] text-[#4d4b4e]">Intelligence</div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xs uppercase tracking-[0.2em] text-[#4d4b4e]">{feature3Data.event.timestamp}</div>
          <div className="rounded-md border border-[#5c2d15] bg-[rgba(234,88,12,0.08)] px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#ea6d30]">
            Live
          </div>
        </div>
      </header>

      <section className="grid min-h-[calc(100vh-65px)] grid-cols-[minmax(0,1fr)_372px] gap-0">
        <div className="border-r border-white/5 px-6 py-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                data-testid="toggle-cascade"
                onClick={() => handleModeChange("cascade")}
                className={`rounded-md px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                  mode === "cascade"
                    ? "border border-[#5c2d15] bg-[rgba(234,88,12,0.08)] text-[#ea6d30]"
                    : "border border-white/10 bg-white/[0.03] text-[#7a756f]"
                }`}
              >
                Show Cascade
              </button>
              <button
                data-testid="toggle-explore"
                onClick={() => handleModeChange("explore")}
                className={`rounded-md px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                  mode === "explore"
                    ? "border border-[#36532d] bg-[rgba(82,141,66,0.12)] text-[#7fd06d]"
                    : "border border-white/10 bg-white/[0.03] text-[#7a756f]"
                }`}
              >
                Explore Freely
              </button>
              <button
                data-testid="reset-view"
                onClick={() => {
                  setMode("cascade");
                  setActiveFocus(DEFAULT_EVENT_FOCUS);
                  setHoverFocus(null);
                  setShowAllHoldings(false);
                }}
                className="rounded-md border border-white/10 bg-white/[0.03] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7a756f]"
              >
                Reset View
              </button>
            </div>
            <div
              className={`rounded-md border px-4 py-2 text-[11px] uppercase tracking-[0.18em] ${
                mode === "cascade"
                  ? "border-white/10 bg-white/[0.03] text-[#7a756f]"
                  : "border-[#36532d] bg-[rgba(82,141,66,0.08)] text-[#7fd06d]"
              }`}
            >
              {mode === "cascade" ? "Guided explanation" : "Expanded context"}
            </div>
          </div>
          <GraphCanvasStable
            data={graphView}
            event={feature3Data.event}
            holdingDetails={feature3Data.holdingDetails}
            mode={mode}
            activeFocus={activeFocus}
            hoverFocus={hoverFocus}
            overflowCount={overflowHoldings.length}
            onNodeHover={handleNodeHover}
            onEdgeHover={handleEdgeHover}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            onBackgroundClick={() => {
              if (mode === "explore") {
                clearToModeDefault();
              }
            }}
          />
        </div>

        <EventPanel
          event={feature3Data.event}
          holdingDetails={rankedHoldingDetails}
          visibleHoldingIds={primaryHoldingIds}
          overflowCount={overflowHoldings.length}
          showAllHoldings={showAllHoldings}
          mode={mode}
          activeFocus={activeFocus}
          activeHoldingDetail={activeHoldingDetail}
          activePathDetail={activePathDetail}
          activeRelatedNodeDetail={activeRelatedNodeDetail}
          visibleRelatedCount={visibleRelatedNodes.length}
          visiblePathCount={graphView.edges.length}
          onHoldingSelect={handleHoldingSelection}
          onToggleHoldings={() => setShowAllHoldings((current) => !current)}
          onClearSelection={clearToModeDefault}
        />
      </section>
    </div>
  );
}
