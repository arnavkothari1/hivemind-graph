import type { EventBrief, GraphNodeDatum } from "../types/graph";

interface EventPanelProps {
  event: EventBrief;
  impactedHoldings: GraphNodeDatum[];
}

export function EventPanel({ event, impactedHoldings }: EventPanelProps) {
  return (
    <aside
      data-testid="event-panel"
      className="flex h-full flex-col rounded-[28px] border border-white/10 bg-[rgba(8,16,24,0.84)] p-7 shadow-panel backdrop-blur"
    >
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-signal/80">
            {event.severity}
          </div>
          <h2 className="max-w-sm text-[30px] font-semibold leading-tight text-white">
            {event.title}
          </h2>
        </div>
        <div className="rounded-full border border-ember/30 bg-ember/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-ember">
          Live
        </div>
      </div>

      <p className="mb-6 text-sm leading-7 text-mist">{event.summary}</p>

      <div className="mb-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-ember/15 bg-ember/[0.06] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember/75">
            Trigger
          </div>
          <div className="mt-2 text-sm font-semibold text-[#ffe2c8]">
            Policy shock originates here
          </div>
        </div>
        <div className="rounded-2xl border border-signal/15 bg-signal/[0.06] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-signal/75">
            Cascade
          </div>
          <div className="mt-2 text-sm font-semibold text-[#d8f6ff]">
            Edges map exposure into holdings
          </div>
        </div>
      </div>

      <div className="mb-7 rounded-3xl border border-white/10 bg-white/5 p-5">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/55">
          Initial read
        </div>
        <ul className="space-y-3">
          {event.narrative.map((point) => (
            <li key={point} className="text-sm leading-6 text-[#d2dee8]">
              {point}
            </li>
          ))}
        </ul>
      </div>

      <div className="mb-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/55">
          Cascade read
        </div>
        <div className="space-y-3 text-sm leading-6 text-[#d2dee8]">
          <p>The event node is intentionally oversized so the causal trigger reads first.</p>
          <p>Bright paths only mark the active cascade, while ambient context remains faded.</p>
        </div>
      </div>

      <div className="mb-6">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/55">
          Affected holdings
        </div>
        <div className="space-y-3">
          {impactedHoldings.map((holding) => (
            <div
              key={holding.id}
              className="rounded-2xl border border-hold/20 bg-[linear-gradient(180deg,rgba(183,241,113,0.16),rgba(183,241,113,0.06))] p-4"
            >
              <div className="mb-1 flex items-center justify-between gap-3">
                <div className="font-semibold text-[#eefad9]">{holding.label}</div>
                <div className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.22em] text-[#eff8df]">
                  In focus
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
