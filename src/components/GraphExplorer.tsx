import { GraphCanvas } from "./GraphCanvas";
import { EventPanel } from "./EventPanel";
import { sampleGraph } from "../lib/sampleData";

export function GraphExplorer() {
  const impactedHoldings = sampleGraph.nodes.filter((node) => node.kind === "holding");

  return (
    <div className="mx-auto flex min-h-screen max-w-[1680px] flex-col px-8 py-8 text-white">
      <header className="mb-6 flex items-end justify-between gap-6">
        <div>
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.32em] text-signal/80">
            Hivemind · Event-triggered graph exploration
          </div>
          <h1 className="max-w-3xl text-[42px] font-semibold leading-[1.05]">
            Convert a feed event into a focused causal graph in one click.
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.24em] text-white/55">
            Static review mode
          </div>
          <button className="rounded-full border border-signal/30 bg-signal/10 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.24em] text-signal">
            See in Graph
          </button>
        </div>
      </header>

      <section className="grid flex-1 grid-cols-[minmax(0,1.75fr)_420px] gap-6">
        <div className="rounded-[32px] border border-white/8 bg-[linear-gradient(180deg,rgba(9,17,26,0.9),rgba(5,9,15,0.88))] p-6 shadow-panel">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/45">
                Graph center
              </div>
              <h2 className="text-xl font-semibold text-white">
                Export Controls cascade across exposed holdings
              </h2>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px] uppercase tracking-[0.22em] text-white/55">
              <div className="rounded-full border border-white/10 px-3 py-2 text-center">Event</div>
              <div className="rounded-full border border-hold/25 bg-hold/10 px-3 py-2 text-center text-[#daf8ad]">
                Holdings
              </div>
              <div className="rounded-full border border-white/10 px-3 py-2 text-center">Context</div>
            </div>
          </div>
          <GraphCanvas data={sampleGraph} />
        </div>

        <EventPanel event={sampleGraph.event} impactedHoldings={impactedHoldings} />
      </section>
    </div>
  );
}
