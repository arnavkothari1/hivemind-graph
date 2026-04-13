import { useMemo, useState } from "react";
import { GraphCanvasStable } from "./GraphCanvasStable";
import { EventPanel } from "./EventPanel";
import { sampleGraph } from "../lib/sampleData";
import { buildGraphView } from "../lib/graphView";
import type { ExplorerMode, GraphFocus, GraphNodeDatum } from "../types/graph";

export function GraphExplorer() {
  const [mode, setMode] = useState<ExplorerMode>("cascade");
  const [activeFocus, setActiveFocus] = useState<GraphFocus | null>(null);
  const [hoverFocus, setHoverFocus] = useState<GraphFocus | null>(null);

  const handleModeChange = (nextMode: ExplorerMode) => {
    setMode(nextMode);
    setActiveFocus(null);
    setHoverFocus(null);
  };

  const expandedNodeIds = useMemo(() => {
    if (!activeFocus || activeFocus.type === "edge") {
      return [];
    }

    return [activeFocus.id];
  }, [activeFocus]);

  const graphView = useMemo(
    () => buildGraphView(sampleGraph, expandedNodeIds),
    [expandedNodeIds],
  );
  const impactedHoldings = graphView.nodes.filter((node) => node.kind === "holding");
  const activeHoldingDetail = activeFocus?.type === "holding"
    ? sampleGraph.holdingDetails[activeFocus.id]
    : null;
  const activeEdgeDetail = activeFocus?.type === "edge"
    ? sampleGraph.edgeDetails[activeFocus.id]
    : null;
  const activeEvent = activeFocus?.type === "event" ? sampleGraph.event : null;

  const resolveNode = (nodeId: string) =>
    graphView.nodes.find((entry) => entry.id === nodeId) ??
    sampleGraph.nodes.find((entry) => entry.id === nodeId) ??
    null;

  const nodeFocus = (node: GraphNodeDatum): GraphFocus =>
    node.kind === "holding"
      ? { type: "holding", id: node.id }
      : { type: "event", id: node.id };

  const handleNodeFocus = (nodeId: string | null) => {
    if (!nodeId) {
      setHoverFocus(null);
      return;
    }

    const node = resolveNode(nodeId);
    if (!node || (node.kind !== "event" && node.kind !== "holding")) {
      setHoverFocus(null);
      return;
    }

    setHoverFocus(nodeFocus(node));
  };

  const handleEdgeFocus = (edgeId: string | null) => {
    if (!edgeId) {
      setHoverFocus(null);
      return;
    }

    setHoverFocus({ type: "edge", id: edgeId });
  };

  const handleNodeClick = (nodeId: string) => {
    const node = resolveNode(nodeId);
    if (!node || (node.kind !== "event" && node.kind !== "holding")) {
      return;
    }

    setHoverFocus(null);
    setActiveFocus(nodeFocus(node));
  };

  const handleEdgeClick = (edgeId: string) => {
    setHoverFocus(null);
    setActiveFocus({ type: "edge", id: edgeId });
  };

  const resetView = () => {
    setMode("cascade");
    setActiveFocus(null);
    setHoverFocus(null);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-[1680px] flex-col px-8 py-8 pb-14 text-white">
      <header className="mb-6 flex items-end justify-between gap-6">
        <div>
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.32em] text-[#bca56f]">
            Feature 3 - Event-triggered graph exploration
          </div>
          <h1
            className="max-w-4xl text-[60px] font-semibold leading-[0.96] text-[#f5efe1]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            One event reveals the hidden shape of portfolio impact.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-[#948d7c]">
            This entry state is a guided x-ray, not a network explorer. The layout is fixed, the
            path is explicit, and the holdings most exposed to the shock are already isolated.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-full border border-[#4b4228] bg-[#151209] px-4 py-2 text-xs uppercase tracking-[0.24em] text-[#bca56f]">
            Deterministic review mode
          </div>
          <button className="rounded-full border border-[#5b4a25] bg-[#17130b] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.24em] text-[#d7bf71]">
            See in Graph
          </button>
        </div>
      </header>

      <section className="grid items-start grid-cols-[minmax(0,1.75fr)_420px] gap-6">
        <div className="h-fit rounded-[32px] border border-[#2c2718] bg-[linear-gradient(180deg,rgba(12,11,8,0.96),rgba(8,8,6,0.96))] p-6 shadow-panel">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-[#776f5b]">
                Causal flow
              </div>
              <h2
                className="text-[40px] font-semibold leading-[0.98] text-[#f3ebdc]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Export controls pass straight into three holdings.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#978f7e]">
                Muted context stays on the left edge. The event anchor owns the center. Every bright
                curve resolves into a named holding on the right.
              </p>
            </div>
            <div className="grid min-w-[308px] grid-cols-3 gap-2 text-[11px] uppercase tracking-[0.22em] text-white/55">
              <div className="rounded-full border border-[#2f332d] bg-[#11130f] px-3 py-2 text-center text-[#827c70]">
                Context
              </div>
              <div className="rounded-full border border-[#5e4324] bg-[#1a130b] px-3 py-2 text-center text-[#f2be89]">
                Event
              </div>
              <div className="rounded-full border border-[#4d6035] bg-[#12170e] px-3 py-2 text-center text-[#cfe598]">
                Holdings
              </div>
            </div>
          </div>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                data-testid="toggle-cascade"
                onClick={() => handleModeChange("cascade")}
                className={`rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] ${
                  mode === "cascade"
                    ? "border border-[#5e4324] bg-[#1a130b] text-[#f2be89]"
                    : "border border-[#2f332d] bg-[#11130f] text-[#8f8773]"
                }`}
              >
                Show Cascade
              </button>
              <button
                data-testid="toggle-explore"
                onClick={() => handleModeChange("explore")}
                className={`rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] ${
                  mode === "explore"
                    ? "border border-[#4d6035] bg-[#12170e] text-[#cfe598]"
                    : "border border-[#2f332d] bg-[#11130f] text-[#8f8773]"
                }`}
              >
                Explore Freely
              </button>
              <button
                data-testid="reset-view"
                onClick={resetView}
                className="rounded-full border border-[#2f332d] bg-[#11130f] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8f8773]"
              >
                Reset View
              </button>
            </div>
            <div className="rounded-full border border-[#2f332d] bg-[#11130f] px-4 py-2 text-[11px] uppercase tracking-[0.22em] text-[#8f8773]">
              {mode === "cascade" ? "Guided explanation" : "Expanded context"}
            </div>
          </div>
          <div className="mb-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-[#2f332d] bg-[#10120f] px-4 py-3">
              <div className="text-[11px] uppercase tracking-[0.22em] text-[#746f63]">Muted context</div>
              <div className="mt-1 text-lg font-semibold text-[#ece3d3]">2 ghosted nodes</div>
            </div>
            <div className="rounded-2xl border border-[#5e4324] bg-[#171109] px-4 py-3">
              <div className="text-[11px] uppercase tracking-[0.22em] text-[#cb9c63]">Anchor event</div>
              <div className="mt-1 text-lg font-semibold text-[#f3ebdc]">1 policy trigger</div>
            </div>
            <div className="rounded-2xl border border-[#4d6035] bg-[#10150e] px-4 py-3">
              <div className="text-[11px] uppercase tracking-[0.22em] text-[#aeca76]">Outcome</div>
              <div className="mt-1 text-lg font-semibold text-[#f3ebdc]">
                {impactedHoldings.length} holdings in review
              </div>
            </div>
          </div>
          <GraphCanvasStable
            data={graphView}
            mode={mode}
            activeFocus={activeFocus}
            hoverFocus={hoverFocus}
            onNodeHover={handleNodeFocus}
            onEdgeHover={handleEdgeFocus}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
          />
        </div>

        <EventPanel
          event={sampleGraph.event}
          impactedHoldings={impactedHoldings}
          mode={mode}
          activeFocus={activeFocus}
          activeEvent={activeEvent}
          activeHoldingDetail={activeHoldingDetail}
          activeEdgeDetail={activeEdgeDetail}
        />
      </section>

      <div className="mt-8 flex items-end justify-between gap-6 border-t border-[#201c12] pt-6">
        <p
          className="max-w-3xl text-[34px] font-semibold leading-[1.02] text-[#ebe1cf]"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          Three holdings now sit inside the first blast radius of the event.
        </p>
        <div className="rounded-full border border-[#4b4228] bg-[#151209] px-4 py-2 text-[11px] uppercase tracking-[0.24em] text-[#bca56f]">
          Entry state only
        </div>
      </div>
    </div>
  );
}
