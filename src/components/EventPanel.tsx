import type { EventBrief, GraphNodeDatum } from "../types/graph";

interface EventPanelProps {
  event: EventBrief;
  impactedHoldings: GraphNodeDatum[];
}

export function EventPanel({ event, impactedHoldings }: EventPanelProps) {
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
          Outcome
        </div>
        <div className="rounded-2xl border border-[#4d6035] bg-[linear-gradient(180deg,rgba(169,214,106,0.12),rgba(169,214,106,0.04))] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#b7d17e]">
            Portfolio impact
          </div>
          <div className="mt-2 text-lg font-semibold text-[#f2ecd9]">Three holdings move into review now</div>
          <p className="mt-2 text-sm leading-6 text-[#cfe0ae]">
            The entry state narrows the blast radius to the names most likely to reprice first.
          </p>
        </div>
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
          The event node is the cause. The three cards on the right are the immediate portfolio
          consequence. Nothing else competes with that first read.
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
              className="rounded-2xl border border-[#4d6035] bg-[linear-gradient(180deg,rgba(169,214,106,0.14),rgba(169,214,106,0.05))] p-4"
            >
              <div className="mb-1 flex items-center justify-between gap-3">
                <div className="font-semibold text-[#eefad9]">{holding.label}</div>
                <div className="rounded-full border border-[#697e48] px-2.5 py-1 text-[10px] uppercase tracking-[0.22em] text-[#eff8df]">
                  Review
                </div>
              </div>
              <div className="text-sm leading-6 text-[#d6ebbb]">{holding.description}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-5 text-xs uppercase tracking-[0.2em] text-white/40">
        <span>{event.timestamp}</span>
        <span>Phase 2 graph state</span>
      </div>
    </aside>
  );
}
