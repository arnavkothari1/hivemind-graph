import type {
  EdgeDetail,
  EventBrief,
  ExplorerMode,
  GraphFocus,
  GraphNodeDatum,
  HoldingDetail,
} from "../types/graph";

interface EventPanelProps {
  event: EventBrief;
  impactedHoldings: GraphNodeDatum[];
  mode: ExplorerMode;
  activeFocus: GraphFocus | null;
  activeEvent: EventBrief | null;
  activeHoldingDetail: HoldingDetail | null;
  activeEdgeDetail: EdgeDetail | null;
}

export function EventPanel({
  event,
  impactedHoldings,
  mode,
  activeFocus,
  activeEvent,
  activeHoldingDetail,
  activeEdgeDetail,
}: EventPanelProps) {
  const focusLabel = activeEdgeDetail
    ? "Selected path"
    : activeHoldingDetail
      ? "Selected holding"
      : activeEvent
        ? "Selected event"
      : mode === "explore"
        ? "Explore freely"
        : "Outcome";

  return (
    <aside
      data-testid="event-panel"
      className="flex h-full flex-col rounded-[28px] border border-[#2c2718] bg-[rgba(9,9,7,0.92)] p-7 shadow-panel backdrop-blur"
    >
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#bca56f]">
            {event.severity}
          </div>
          <h2
            className="max-w-sm text-[42px] font-semibold leading-[0.96] text-[#f4ecdd]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            {event.title}
          </h2>
        </div>
        <div className="rounded-full border border-[#5c4325] bg-[#18120a] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f0bc89]">
          Trigger
        </div>
      </div>

      <p className="mb-6 text-[14px] leading-7 text-[#9d9687]">{event.summary}</p>

      <div className="mb-6 rounded-3xl border border-[#3e3622] bg-[#151109] p-5">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#bca56f]">
          {focusLabel}
        </div>
        {activeEdgeDetail ? (
          <div className="rounded-2xl border border-[#5a4a24] bg-[linear-gradient(180deg,rgba(241,145,66,0.12),rgba(213,185,111,0.04))] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#efc38b]">
              Edge metadata
            </div>
            <div className="mt-2 text-lg font-semibold text-[#f2ecd9]">{activeEdgeDetail.significance}</div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-[#eadfca]">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#a99874]">Dependency</div>
                <div className="mt-1 font-semibold">{activeEdgeDetail.dependencyPercent}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#a99874]">Switching cost</div>
                <div className="mt-1 font-semibold">{activeEdgeDetail.switchingCost}</div>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#d8ccb5]">{activeEdgeDetail.pathExplanation}</p>
          </div>
        ) : activeHoldingDetail ? (
          <div className="rounded-2xl border border-[#4d6035] bg-[linear-gradient(180deg,rgba(169,214,106,0.12),rgba(169,214,106,0.04))] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#b7d17e]">
              Holding impact
            </div>
            <div className="mt-2 text-lg font-semibold text-[#f2ecd9]">{activeHoldingDetail.title}</div>
            <p className="mt-2 text-sm leading-6 text-[#cfe0ae]">{activeHoldingDetail.summary}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-[#ecf3da]">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#8fa970]">Dependency</div>
                <div className="mt-1 font-semibold">{activeHoldingDetail.dependencyPercent}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#8fa970]">Switching cost</div>
                <div className="mt-1 font-semibold">{activeHoldingDetail.switchingCost}</div>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#d8e8bc]">{activeHoldingDetail.pathExplanation}</p>
          </div>
        ) : activeEvent ? (
          <div className="rounded-2xl border border-[#5a4a24] bg-[linear-gradient(180deg,rgba(241,145,66,0.12),rgba(213,185,111,0.04))] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#efc38b]">
              Trigger focus
            </div>
            <div className="mt-2 text-lg font-semibold text-[#f2ecd9]">Event anchor selected</div>
            <p className="mt-2 text-sm leading-6 text-[#d8ccb5]">
              The selected event becomes the only anchor. Direct consequences and one-hop monitoring
              branches stay visible while unrelated context recedes.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-[#eadfca]">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#a99874]">Primary effect</div>
                <div className="mt-1 font-semibold">Licensing friction</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#a99874]">Review scope</div>
                <div className="mt-1 font-semibold">Direct 1-hop only</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#4d6035] bg-[linear-gradient(180deg,rgba(169,214,106,0.12),rgba(169,214,106,0.04))] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#b7d17e]">
              Portfolio impact
            </div>
            <div className="mt-2 text-lg font-semibold text-[#f2ecd9]">
              {mode === "explore"
                ? "Muted context is now visible around the cascade"
                : "Three holdings move into review now"}
            </div>
            <p className="mt-2 text-sm leading-6 text-[#cfe0ae]">
              {mode === "explore"
                ? "Explore Freely de-emphasizes the guided path and lets one-hop context stay visible without changing the fixed composition."
                : "The entry state narrows the blast radius to the names most likely to reprice first."}
            </p>
          </div>
        )}
      </div>

      <div className="mb-5 rounded-3xl border border-white/10 bg-white/5 p-5">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/55">
          What happened
        </div>
        <ul className="space-y-2">
          {event.narrative.map((point) => (
            <li key={point} className="text-sm leading-[1.65] text-[#d2dee8]">
              {point}
            </li>
          ))}
        </ul>
      </div>

      <div className="mb-6 rounded-3xl border border-[#262217] bg-[#0f100b] p-5">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/55">
          Why this matters
        </div>
        <p className="text-sm leading-6 text-[#d3d8c9]">
          {activeEdgeDetail
            ? "Edges expose the mechanics of the shock: dependency level, switching cost, and why this path matters."
            : activeHoldingDetail
              ? "Holding focus keeps the event anchored while isolating one downstream consequence at a time."
              : activeEvent
                ? "Event focus reveals the trigger as the single cause. Expansion stays narrow and deterministic so the graph still reads as an explanation."
              : "The event node is the cause. The three cards on the right are the immediate portfolio consequence. Nothing else competes with that first read."}
        </p>
      </div>

      <div className="mb-6">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/55">
          Holdings in focus
        </div>
        <div className="space-y-3">
          {impactedHoldings.map((holding) => (
            <div
              key={holding.id}
              className={`rounded-2xl border p-4 ${
                activeFocus?.type === "holding" && activeFocus.id === holding.id
                  ? "border-[#b7d17e] bg-[linear-gradient(180deg,rgba(183,209,126,0.22),rgba(169,214,106,0.08))]"
                  : "border-[#4d6035] bg-[linear-gradient(180deg,rgba(169,214,106,0.14),rgba(169,214,106,0.05))]"
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-3">
                <div className="font-semibold text-[#eefad9]">{holding.label}</div>
                <div className="rounded-full border border-[#697e48] px-2.5 py-1 text-[10px] uppercase tracking-[0.22em] text-[#eff8df]">
                  {activeFocus?.type === "holding" && activeFocus.id === holding.id ? "Selected" : "Review"}
                </div>
              </div>
              <div className="text-sm leading-6 text-[#d6ebbb]">{holding.description}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-5 text-xs uppercase tracking-[0.2em] text-white/40">
        <span>{event.timestamp}</span>
        <span>Feature 3 interaction state</span>
      </div>
    </aside>
  );
}
