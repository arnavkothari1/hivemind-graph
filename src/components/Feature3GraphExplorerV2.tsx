import { startTransition, useMemo, useReducer } from "react";
import { buildFeature3V2Layout } from "../lib/feature3V2Layout";
import { feature3V2Scenarios } from "../lib/feature3V2Data";
import {
  getFeature3V2UIState,
  getFocusedPathId,
  getListedHoldings,
  getOverflowCount,
  getVisibleBridgeIds,
  getVisibleContextNodeIds,
  getVisibleHoldingIds,
  getVisiblePathIds,
} from "../lib/feature3V2Selectors";
import {
  createFeature3V2InitialState,
  feature3V2Reducer,
} from "../lib/feature3V2State";
import type { Feature3V2ScenarioId } from "../types/feature3V2";
import { Feature3EventPanelV2 } from "./Feature3EventPanelV2";
import { Feature3GraphCanvasV2 } from "./Feature3GraphCanvasV2";

const resolveScenario = (): Feature3V2ScenarioId => {
  if (typeof window === "undefined") {
    return "default";
  }

  const scenario = new URLSearchParams(window.location.search).get("scenario");
  if (scenario === "compact" || scenario === "dense" || scenario === "default") {
    return scenario;
  }

  return "default";
};

export function Feature3GraphExplorerV2() {
  const [state, dispatch] = useReducer(
    feature3V2Reducer,
    undefined,
    createFeature3V2InitialState,
  );
  const scenarioId = useMemo(resolveScenario, []);
  const scenario = feature3V2Scenarios[scenarioId];

  const uiState = getFeature3V2UIState(state);
  const visibleHoldingIds = getVisibleHoldingIds(scenario, state);
  const visiblePathIds = getVisiblePathIds(scenario, visibleHoldingIds);
  const visibleBridgeIds = getVisibleBridgeIds(scenario, visiblePathIds);
  const visibleContextNodeIds = getVisibleContextNodeIds(scenario, state);
  const focusedPathId = getFocusedPathId(scenario, state);
  const listedHoldings = getListedHoldings(scenario, state, visibleHoldingIds);
  const overflowCount = getOverflowCount(scenario, visibleHoldingIds);

  const layout = useMemo(
    () => buildFeature3V2Layout(scenario, state.mode, visibleHoldingIds),
    [scenario, state.mode, visibleHoldingIds],
  );

  const commit = (action: Parameters<typeof dispatch>[0]) => {
    startTransition(() => dispatch(action));
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-[1680px] flex-col text-white">
      <header className="flex items-center justify-between border-b border-white/5 px-7 py-4">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 rounded-full bg-[#ea580c] shadow-[0_0_14px_rgba(234,88,12,0.6)]" />
          <div className="text-xs font-semibold uppercase tracking-[0.34em] text-[#ea6d30]">
            Signal
          </div>
          <div className="text-xs font-medium uppercase tracking-[0.3em] text-[#4d4b4e]">
            Intelligence
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-[#6d6660]">
            {scenario.label}
          </div>
          <div className="text-xs uppercase tracking-[0.2em] text-[#4d4b4e]">
            {scenario.event.timestamp}
          </div>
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
                onClick={() => commit({ type: "set-mode", mode: "cascade" })}
                className={`rounded-md px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                  state.mode === "cascade"
                    ? "border border-[#5c2d15] bg-[rgba(234,88,12,0.08)] text-[#ea6d30]"
                    : "border border-white/10 bg-white/[0.03] text-[#7a756f]"
                }`}
              >
                Show Cascade
              </button>
              <button
                data-testid="toggle-explore"
                onClick={() => commit({ type: "set-mode", mode: "explore" })}
                className={`rounded-md px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                  state.mode === "explore"
                    ? "border border-[#36532d] bg-[rgba(82,141,66,0.12)] text-[#7fd06d]"
                    : "border border-white/10 bg-white/[0.03] text-[#7a756f]"
                }`}
              >
                Explore Freely
              </button>
              <button
                data-testid="reset-view"
                onClick={() => commit({ type: "reset" })}
                className="rounded-md border border-white/10 bg-white/[0.03] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7a756f]"
              >
                Reset View
              </button>
            </div>

            <div
              className={`rounded-md border px-4 py-2 text-[11px] uppercase tracking-[0.18em] ${
                state.mode === "cascade"
                  ? "border-white/10 bg-white/[0.03] text-[#7a756f]"
                  : "border-[#36532d] bg-[rgba(82,141,66,0.08)] text-[#7fd06d]"
              }`}
            >
              {state.mode === "cascade" ? "Guided explanation" : "Expanded context"}
            </div>
          </div>

          <Feature3GraphCanvasV2
            scenario={scenario}
            state={state}
            layout={layout}
            visibleHoldingIds={visibleHoldingIds}
            visiblePathIds={visiblePathIds}
            visibleBridgeIds={visibleBridgeIds}
            visibleContextNodeIds={visibleContextNodeIds}
            overflowCount={overflowCount}
            onHoldingSelect={(holdingId) =>
              commit({ type: "select-holding", holdingId })
            }
            onPathSelect={(pathId) => commit({ type: "select-path", pathId })}
            onHoverChange={(hover) => commit({ type: "set-hover", hover })}
            onBackgroundClick={() => {
              if (state.selection) {
                commit({ type: "clear-selection" });
              }
            }}
          />
        </div>

        <Feature3EventPanelV2
          scenario={scenario}
          state={state}
          uiState={uiState}
          visibleHoldingIds={visibleHoldingIds}
          listedHoldings={listedHoldings}
          overflowCount={overflowCount}
          focusedPathId={focusedPathId}
          onHoldingSelect={(holdingId) => commit({ type: "select-holding", holdingId })}
          onToggleHoldings={() => commit({ type: "toggle-holdings" })}
          onClearSelection={() => commit({ type: "clear-selection" })}
        />
      </section>
    </div>
  );
}
