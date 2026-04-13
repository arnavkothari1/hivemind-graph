import { GraphCanvas } from "./GraphCanvas";
import { EventPanel } from "./EventPanel";
import { sampleGraph } from "../lib/sampleData";

export function GraphExplorer() {
  const impactedHoldings = sampleGraph.nodes.filter((node) => node.kind === "holding");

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
          <GraphCanvas data={sampleGraph} />
        </div>

        <EventPanel event={sampleGraph.event} impactedHoldings={impactedHoldings} />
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
