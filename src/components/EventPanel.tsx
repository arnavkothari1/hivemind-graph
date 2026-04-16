import type { EdgeDetail, EventBrief, ExplorerMode, GraphFocus, HoldingDetail, RelatedNodeDetail } from "../types/graph";

interface EventPanelProps {
  event: EventBrief;
  holdingDetails: HoldingDetail[];
  visibleHoldingIds: string[];
  overflowCount: number;
  showAllHoldings: boolean;
  mode: ExplorerMode;
  activeFocus: GraphFocus | null;
  activeHoldingDetail: HoldingDetail | null;
  activePathDetail: EdgeDetail | null;
  activeRelatedNodeDetail: RelatedNodeDetail | null;
  visibleRelatedCount: number;
  visiblePathCount: number;
  onHoldingSelect: (holdingId: string) => void;
  onToggleHoldings: () => void;
  onClearSelection: () => void;
}

export function EventPanel({
  event,
  holdingDetails,
  visibleHoldingIds,
  overflowCount,
  showAllHoldings,
  mode,
  activeFocus,
  activeHoldingDetail,
  activePathDetail,
  activeRelatedNodeDetail,
  visibleRelatedCount,
  visiblePathCount,
  onHoldingSelect,
  onToggleHoldings,
  onClearSelection,
}: EventPanelProps) {
  const visibleHoldingSet = new Set(visibleHoldingIds);
  const listedHoldings = showAllHoldings ? holdingDetails : holdingDetails.slice(0, 4);
  const isExploreContext = mode === "explore" && !activeFocus;
  const focusLabel = activePathDetail
    ? "Path detail"
    : activeHoldingDetail
      ? "Holding detail"
      : activeRelatedNodeDetail
        ? "Related node detail"
        : isExploreContext
          ? "Relationship context"
          : "Event summary";

  return (
    <aside data-testid="event-panel" className="flex h-full flex-col bg-[#0d0e12] p-7">
      <div className="mb-8 text-[12px] font-semibold uppercase tracking-[0.24em] text-[#ea6d30]">Intelligence Panel</div>

      <div className="mb-7">
        <h2 className="mb-4 text-[22px] font-semibold text-[#ede7df]">{focusLabel}</h2>
        {activePathDetail ? (
          <div className="rounded-2xl border border-[#5b2d18] bg-[rgba(42,23,18,0.65)] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#ea6d30]">Path detail</div>
            <div className="mt-3 text-lg font-semibold text-[#f1ebe3]">{activePathDetail.title ?? activePathDetail.significance}</div>
            <div className="mt-2 text-sm text-[#8e8278]">{activePathDetail.fromLabel} to {activePathDetail.toLabel}</div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[#ddd3c8]">
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#83766c]">Dependency</div><div className="mt-1 font-semibold">{activePathDetail.dependencyPercent}</div></div>
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#83766c]">Window</div><div className="mt-1 font-semibold">{activePathDetail.estimatedWindow ?? activePathDetail.switchingCost}</div></div>
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#83766c]">Switching cost</div><div className="mt-1 font-semibold">{activePathDetail.switchingCost}</div></div>
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#83766c]">Significance</div><div className="mt-1 font-semibold">{activePathDetail.significance}</div></div>
            </div>
            {activePathDetail.componentsOrServices?.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {activePathDetail.componentsOrServices.map((item) => (
                  <span key={item} className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.16em] text-[#b8aea4]">{item}</span>
                ))}
              </div>
            ) : null}
            <p className="mt-4 text-sm leading-7 text-[#d8cabd]">{activePathDetail.pathExplanation}</p>
          </div>
        ) : activeHoldingDetail ? (
          <div className="rounded-2xl border p-5" style={{ borderColor: `${activeHoldingDetail.accentColor ?? "#4d6035"}55`, background: "rgba(24,24,20,0.72)" }}>
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: activeHoldingDetail.accentColor ?? "#b7d17e" }}>Holding detail</div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div><div className="text-lg font-semibold text-[#f1ebe3]">{activeHoldingDetail.title}</div><div className="text-sm text-[#847a72]">{activeHoldingDetail.company}</div></div>
              <div className="text-right text-lg font-semibold" style={{ color: activeHoldingDetail.accentColor ?? "#b7d17e" }}>{activeHoldingDetail.estimatedMove}</div>
            </div>
            <p className="mt-3 text-sm leading-7 text-[#d5cec5]">{activeHoldingDetail.summary}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[#ecf3da]">
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#847a72]">Severity rank</div><div className="mt-1 font-semibold">#{activeHoldingDetail.severityRank}</div></div>
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#847a72]">Dependency</div><div className="mt-1 font-semibold">{activeHoldingDetail.dependencyPercent}</div></div>
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#847a72]">Exposure</div><div className="mt-1 font-semibold">{activeHoldingDetail.exposureLabel}</div></div>
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#847a72]">Switching cost</div><div className="mt-1 font-semibold">{activeHoldingDetail.switchingCost}</div></div>
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#847a72]">Portfolio share</div><div className="mt-1 font-semibold">{activeHoldingDetail.exposurePercent}</div></div>
            </div>
            <p className="mt-4 text-sm leading-7 text-[#d8e8bc]">{activeHoldingDetail.pathExplanation}</p>
          </div>
        ) : activeRelatedNodeDetail ? (
          <div className="rounded-2xl border border-[#28403a] bg-[rgba(16,31,26,0.74)] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7fd06d]">Related node</div>
            <div className="mt-3 text-lg font-semibold text-[#f1ebe3]">{activeRelatedNodeDetail.title}</div>
            <div className="mt-2 text-sm text-[#83a396]">{activeRelatedNodeDetail.typeLabel}</div>
            <p className="mt-4 text-sm leading-7 text-[#c9ddd5]">{activeRelatedNodeDetail.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {activeRelatedNodeDetail.connectedIds.map((connectedId) => (
                <span key={connectedId} className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.14em] text-[#b7cbc1]">
                  {connectedId.replace("holding-", "").replace("watcher-", "").replace("event-", "")}
                </span>
              ))}
            </div>
          </div>
        ) : isExploreContext ? (
          <div className="rounded-2xl border border-[#28403a] bg-[rgba(16,31,26,0.74)] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7fd06d]">Relationship context</div>
            <div className="mt-3 text-lg font-semibold text-[#f1ebe3]">{event.title}</div>
            <p className="mt-3 text-sm leading-7 text-[#c9ddd5]">Explore mode widens the event neighborhood so related nodes and non-cascade branches remain readable while the event stays in frame.</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[#dcece5]">
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#6e8e81]">Visible related nodes</div><div className="mt-1 font-semibold">{visibleRelatedCount}</div></div>
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#6e8e81]">Visible relationships</div><div className="mt-1 font-semibold">{visiblePathCount}</div></div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#5b2d18] bg-[rgba(42,23,18,0.65)] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#ea6d30]">Event summary</div>
            <div className="mt-3 text-lg font-semibold text-[#f1ebe3]">{event.title}</div>
            <p className="mt-3 text-sm leading-7 text-[#d8cabd]">{event.summary}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[#eadfca]">
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#83766c]">Impact score</div><div className="mt-1 font-semibold">{event.impactScore}</div></div>
              <div><div className="text-[10px] uppercase tracking-[0.18em] text-[#83766c]">Affected holdings</div><div className="mt-1 font-semibold">{holdingDetails.length}</div></div>
            </div>
            <div className="mt-4 space-y-3">
              {event.cascadeSummary.map((item) => (
                <p key={item} className="text-sm leading-7 text-[#d8cabd]">{item}</p>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mb-8">
        <div className="mb-4 text-[12px] font-semibold uppercase tracking-[0.26em] text-[#67615d]">Categories</div>
        <div className="flex flex-wrap gap-3">
          {(event.categories ?? []).map((category, index) => (
            <div key={category} className={`rounded-md border px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.18em] ${index === 0 ? "border-[#5c2d15] bg-[rgba(234,88,12,0.08)] text-[#ea6d30]" : "border-white/10 bg-white/[0.03] text-[#67615d]"}`}>
              {category}
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <div className="mb-4 text-[12px] font-semibold uppercase tracking-[0.26em] text-[#67615d]">Holdings in focus</div>
        <div className="space-y-3">
          {listedHoldings.map((holding) => (
            <button
              key={holding.id}
              data-testid={`panel-holding-${holding.id}`}
              onClick={() => onHoldingSelect(holding.id)}
              className={`w-full rounded-2xl border p-4 text-left ${activeFocus?.type === "holding" && activeFocus.id === holding.id ? "border-white/15 bg-white/[0.06]" : "border-white/10 bg-white/[0.03]"} ${visibleHoldingSet.has(holding.id) ? "" : "opacity-80"}`}
            >
              <div className="mb-1 flex items-center justify-between gap-3">
                <div className="font-semibold" style={{ color: activeFocus?.type === "holding" && activeFocus.id === holding.id ? "#f1ebe3" : "#dbd4ca" }}>{holding.title}</div>
                <div className="font-semibold" style={{ color: holding.accentColor ?? "#dbd4ca" }}>{holding.estimatedMove}</div>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm uppercase tracking-[0.12em] text-[#6f6661]">
                <span>{holding.exposureLabel}</span>
                <span>#{holding.severityRank}</span>
              </div>
            </button>
          ))}
          {overflowCount > 0 ? (
            <button
              data-testid="toggle-overflow-holdings"
              onClick={onToggleHoldings}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9f9890]"
            >
              {showAllHoldings ? "Show ranked top holdings" : `Show ${overflowCount} more affected holdings`}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.22em] text-[#67615d]">State controls</div>
        <button data-testid="panel-clear-selection" onClick={onClearSelection} className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8e8780]">
          Clear selection
        </button>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-5 text-xs uppercase tracking-[0.2em] text-[#504b46]">
        <span>{event.timestamp}</span>
        <span>{mode === "cascade" ? "Cascade state" : "Explore state"}</span>
      </div>
    </aside>
  );
}
