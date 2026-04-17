import type { Feature3V2Holding, Feature3V2Scenario, Feature3V2State, Feature3V2UIState } from "../types/feature3V2";

interface Feature3EventPanelV2Props {
  scenario: Feature3V2Scenario;
  state: Feature3V2State;
  uiState: Feature3V2UIState;
  visibleHoldingIds: string[];
  listedHoldings: Feature3V2Holding[];
  overflowCount: number;
  focusedPathId: string | null;
  onHoldingSelect: (holdingId: string) => void;
  onToggleHoldings: () => void;
  onClearSelection: () => void;
}

export function Feature3EventPanelV2({
  scenario,
  state,
  uiState,
  visibleHoldingIds,
  listedHoldings,
  overflowCount,
  focusedPathId,
  onHoldingSelect,
  onToggleHoldings,
  onClearSelection,
}: Feature3EventPanelV2Props) {
  const visibleHoldingSet = new Set(visibleHoldingIds);
  const activePath =
    state.selection?.type === "path" ? scenario.paths[state.selection.id] ?? null : null;
  const activeHolding =
    state.selection?.type === "holding"
      ? scenario.holdings[state.selection.id] ?? null
      : activePath
        ? scenario.holdings[activePath.holdingId] ?? null
        : null;

  const heading =
    uiState === "holding-selected"
      ? "Holding detail"
      : uiState === "path-selected"
        ? "Path detail"
        : uiState === "explore-freely"
          ? "Explore freely"
          : "Event summary";

  return (
    <aside
      data-testid="event-panel"
      className="flex h-full flex-col bg-[#0d0e12] p-7"
    >
      <div className="mb-7 flex items-center justify-between">
        <div className="text-[12px] font-semibold uppercase tracking-[0.24em] text-[#f07b34]">
          Intelligence Panel
        </div>
        <div className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] uppercase tracking-[0.18em] text-[#6d6660]">
          {state.mode === "cascade" ? "Guided mode" : "Expanded mode"}
        </div>
      </div>

      <div className="mb-7">
        <h2 className="mb-4 text-[22px] font-semibold text-[#ede7df]">{heading}</h2>

        {uiState === "event" ? (
          <div className="rounded-[22px] border border-[#5d311c] bg-[rgba(44,24,18,0.68)] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f07b34]">
              Key insight
            </div>
            <p className="mt-4 text-lg font-semibold leading-9 text-[#f3ece3]">
              {scenario.event.keyInsight}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm text-[#e2d6ca]">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#85786c]">
                  Impact score
                </div>
                <div className="mt-1 font-semibold">{scenario.event.impactScore}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#85786c]">
                  Holdings mapped
                </div>
                <div className="mt-1 font-semibold">{scenario.event.affectedHoldingsCount}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#85786c]">
                  Window
                </div>
                <div className="mt-1 font-semibold">{scenario.event.recoveryWindow}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#85786c]">
                  Source
                </div>
                <div className="mt-1 font-semibold">{scenario.event.sourceLabel}</div>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {scenario.event.cascadeSummary.map((item) => (
                <p key={item} className="text-sm leading-7 text-[#d6c8bc]">
                  {item}
                </p>
              ))}
            </div>
          </div>
        ) : null}

        {uiState === "holding-selected" && activeHolding ? (
          <div
            className="rounded-[22px] border bg-[rgba(22,20,18,0.82)] p-5"
            style={{ borderColor: `${activeHolding.accentColor}66` }}
          >
            <div
              className="text-[11px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: activeHolding.accentColor }}
            >
              {activeHolding.tone === "beneficiary" ? "Hedge path" : "Selected holding"}
            </div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <div className="text-lg font-semibold text-[#f1ebe3]">{activeHolding.ticker}</div>
                <div className="text-sm text-[#867a70]">{activeHolding.company}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-semibold" style={{ color: activeHolding.accentColor }}>
                  {activeHolding.estimatedMove}
                </div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-[#8a7e74]">
                  est. move
                </div>
              </div>
            </div>
            <p className="mt-4 text-sm leading-7 text-[#d8cec4]">{activeHolding.summary}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[#e8ddd1]">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#867a70]">
                  Severity rank
                </div>
                <div className="mt-1 font-semibold">#{activeHolding.severityRank}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#867a70]">
                  Dependency
                </div>
                <div className="mt-1 font-semibold">{activeHolding.dependencyPercent}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#867a70]">
                  Switching cost
                </div>
                <div className="mt-1 font-semibold">{activeHolding.switchingCost}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#867a70]">
                  Portfolio share
                </div>
                <div className="mt-1 font-semibold">{activeHolding.exposurePercent}</div>
              </div>
            </div>
          </div>
        ) : null}

        {uiState === "path-selected" && activePath ? (
          <div className="rounded-[22px] border border-[#5d311c] bg-[rgba(42,23,18,0.7)] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f07b34]">
              Selected path
            </div>
            <div className="mt-3 text-lg font-semibold text-[#f1ebe3]">{activePath.title}</div>
            <p className="mt-3 text-sm leading-7 text-[#d7c9bc]">{activePath.summary}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[#eadfce]">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#877a70]">
                  Significance
                </div>
                <div className="mt-1 font-semibold">{activePath.significance}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#877a70]">
                  Window
                </div>
                <div className="mt-1 font-semibold">{activePath.estimatedWindow}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#877a70]">
                  Dependency
                </div>
                <div className="mt-1 font-semibold">{activePath.dependencyPercent}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#877a70]">
                  Switching cost
                </div>
                <div className="mt-1 font-semibold">{activePath.switchingCost}</div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {activePath.components.map((component) => (
                <span
                  key={component}
                  className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.16em] text-[#c9beb4]"
                >
                  {component}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {uiState === "explore-freely" ? (
          <div className="rounded-[22px] border border-[#264035] bg-[rgba(18,32,24,0.78)] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7fd06d]">
              Expanded network
            </div>
            <p className="mt-4 text-lg font-semibold leading-9 text-[#eef3eb]">
              Cascade highlighting is off. The broader capacity network stays visible while event anchor remains in frame.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm text-[#d7e7db]">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#7f9787]">
                  Visible holdings
                </div>
                <div className="mt-1 font-semibold">{visibleHoldingIds.length}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#7f9787]">
                  Visible path focus
                </div>
                <div className="mt-1 font-semibold">{focusedPathId ? "Selection active" : "None"}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#7f9787]">
                  Event context
                </div>
                <div className="mt-1 font-semibold">Revealed</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#7f9787]">
                  Interaction model
                </div>
                <div className="mt-1 font-semibold">Selection preserved</div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mb-6">
        <div className="mb-4 text-[12px] font-semibold uppercase tracking-[0.24em] text-[#67615d]">
          Categories
        </div>
        <div className="flex flex-wrap gap-3">
          {(scenario.event.categories ?? []).map((category, index) => (
            <div
              key={category}
              className={`rounded-md border px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.18em] ${
                index === 0
                  ? "border-[#5c2d15] bg-[rgba(240,123,52,0.08)] text-[#f07b34]"
                  : "border-white/10 bg-white/[0.03] text-[#67615d]"
              }`}
            >
              {category}
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <div className="mb-4 text-[12px] font-semibold uppercase tracking-[0.24em] text-[#67615d]">
          Affected holdings
        </div>
        <div className="space-y-3">
          {listedHoldings.map((holding) => {
            const isActive =
              state.selection?.type === "holding" && state.selection.id === holding.id;
            return (
              <button
                key={holding.id}
                data-testid={`panel-holding-${holding.id}`}
                onClick={() => onHoldingSelect(holding.id)}
                className={`w-full rounded-[20px] border p-4 text-left ${
                  isActive
                    ? "border-white/15 bg-white/[0.06]"
                    : "border-white/10 bg-white/[0.03]"
                } ${visibleHoldingSet.has(holding.id) ? "" : "opacity-85"}`}
              >
                <div className="mb-1 flex items-center justify-between gap-3">
                  <div className="font-semibold text-[#ebe3da]">{holding.ticker}</div>
                  <div className="font-semibold" style={{ color: holding.accentColor }}>
                    {holding.estimatedMove}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm uppercase tracking-[0.12em] text-[#746b65]">
                  <span>{holding.exposureLabel}</span>
                  <span>#{holding.severityRank}</span>
                </div>
              </button>
            );
          })}

          {state.mode === "cascade" && overflowCount > 0 ? (
            <button
              data-testid="toggle-overflow-holdings"
              onClick={onToggleHoldings}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a19891]"
            >
              {state.showAllHoldings
                ? "Show ranked visible holdings"
                : `Show ${overflowCount} more affected holdings`}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-6 rounded-[20px] border border-white/10 bg-white/[0.03] p-4">
        <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.22em] text-[#67615d]">
          State controls
        </div>
        <button
          data-testid="panel-clear-selection"
          onClick={onClearSelection}
          className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8e8780]"
        >
          Clear selection
        </button>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-5 text-xs uppercase tracking-[0.18em] text-[#524d48]">
        <span>{scenario.event.timestamp}</span>
        <span>{state.mode === "cascade" ? "Cascade state" : "Explore state"}</span>
      </div>
    </aside>
  );
}
