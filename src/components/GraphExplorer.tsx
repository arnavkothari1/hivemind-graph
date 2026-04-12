import { GraphCanvas } from "./GraphCanvas";
import { EventPanel } from "./EventPanel";
import { sampleGraph } from "../lib/sampleData";

export function GraphExplorer() {
  const impactedHoldings = sampleGraph.nodes.filter((node) => node.kind === "holding");
  const cascadeCount = sampleGraph.edges.filter((edge) => edge.cascade).length;

  return (
    <div className="mx-auto flex min-h-screen max-w-[1680px] flex-col px-8 py-8 text-white">
      <header className="mb-6 flex items-end justify-between gap-6">
        <div>
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.32em] text-signal/80">
            Hivemind - Event-triggered graph exploration
          </div>
          <h1 className="max-w-3xl text-[42px] font-semibold leading-[1.05]">
            Convert a feed event into a focused causal graph in one click.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-[#9bb0c3]">
            The opening state privileges explanation over exploration: one trigger, one visible
            cascade, and two holdings already framed as exposed.
          </p>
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

      <section className="grid items-start grid-cols-[minmax(0,1.75fr)_420px] gap-6">
        <div className="h-fit rounded-[32px] border border-white/8 bg-[linear-gradient(180deg,rgba(9,17,26,0.9),rgba(5,9,15,0.88))] p-6 shadow-panel">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/45">
                Graph center
              </div>
              <h2 className="text-[24px] font-semibold leading-tight text-white">
                Export Controls cascade across exposed holdings
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#91a6b8]">
                Brighter edges mark the active cascade from the event to holdings and into the
                watchlist. Muted suppliers and OEM context stay present without competing for
                attention.
              </p>
            </div>
            <div className="grid min-w-[280px] grid-cols-3 gap-2 text-[11px] uppercase tracking-[0.22em] text-white/55">
              <div className="rounded-full border border-ember/30 bg-ember/10 px-3 py-2 text-center text-[#ffd8b2]">
                Event
              </div>
              <div className="rounded-full border border-signal/25 bg-signal/10 px-3 py-2 text-center text-[#c9f0ff]">
                Cascade
              </div>
              <div className="rounded-full border border-hold/25 bg-hold/10 px-3 py-2 text-center text-[#daf8ad]">
                Holdings
              </div>
            </div>
          </div>
          <div className="mb-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <div className="text-[11px] uppercase tracking-[0.22em] text-white/45">Trigger</div>
              <div className="mt-1 text-lg font-semibold text-white">1 event</div>
            </div>
            <div className="rounded-2xl border border-signal/20 bg-signal/[0.05] px-4 py-3">
              <div className="text-[11px] uppercase tracking-[0.22em] text-signal/70">
                Cascade paths
              </div>
              <div className="mt-1 text-lg font-semibold text-white">
                {cascadeCount} emphasized edges
              </div>
            </div>
            <div className="rounded-2xl border border-hold/20 bg-hold/[0.05] px-4 py-3">
              <div className="text-[11px] uppercase tracking-[0.22em] text-hold/70">
                Affected holdings
              </div>
              <div className="mt-1 text-lg font-semibold text-white">
                {impactedHoldings.length} in first ring
              </div>
            </div>
          </div>
          <GraphCanvas data={sampleGraph} />
        </div>

        <EventPanel event={sampleGraph.event} impactedHoldings={impactedHoldings} />
      </section>
    </div>
  );
}
