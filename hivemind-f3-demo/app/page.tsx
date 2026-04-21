"use client";

import { useState, useCallback, useRef } from "react";
import type { FeedCard as FeedCardType, GraphInitPayload } from "@/lib/types";
import { feedCardToGraphPayload } from "@/lib/mockData";
import { EventFeed } from "@/components/EventFeed";
import { GraphExplorer, type GraphExplorerHandle } from "@/components/GraphExplorer";
import { DemoController } from "@/components/DemoController";
import { ArrowRight, Hexagon } from "lucide-react";

const PORTFOLIO_TICKERS = ["NVDA", "AMD", "AVGO", "INTC", "SMCI"];

// ─── Graph placeholder (shown when no event is selected) ─────────────────────

function GraphPlaceholder() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 select-none">
      {/* Logo mark */}
      <div className="relative">
        <Hexagon
          size={56}
          strokeWidth={1}
          className="text-[#252A35]"
        />
        <Hexagon
          size={36}
          strokeWidth={1}
          className="text-[#00E5CC] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-60"
        />
      </div>

      {/* Message */}
      <div className="text-center space-y-2">
        <p
          className="text-[#E8ECF4] text-base font-medium"
          style={{ fontFamily: "var(--font-dm-sans, sans-serif)" }}
        >
          Select an event to explore its graph cascade
        </p>
        <div className="flex items-center justify-center gap-1.5 text-[#00E5CC] font-ticker text-xs">
          <span>Click</span>
          <span
            className="px-2 py-0.5 rounded text-[11px] font-semibold"
            style={{
              backgroundColor: "#00E5CC",
              color: "#0D0F12",
            }}
          >
            See in Graph
          </span>
          <span>on any signal card</span>
          <ArrowRight size={12} />
        </div>
      </div>

      {/* Grid hint lines */}
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
    </div>
  );
}

// ─── Top header bar ───────────────────────────────────────────────────────────

function TopBar({ hasActiveEvent }: { hasActiveEvent: boolean }) {
  return (
    <header
      className="absolute top-0 left-0 right-0 h-10 flex items-center px-4 gap-4 z-50 shrink-0"
      style={{ backgroundColor: "#0F1218", borderBottom: "1px solid #252A35" }}
    >
      {/* Wordmark */}
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-sm bg-[#00E5CC]" />
        <span
          className="text-sm font-bold text-[#E8ECF4] tracking-tight"
          style={{ fontFamily: "var(--font-dm-sans, sans-serif)" }}
        >
          Hivemind
        </span>
        {/* Pulsing cyan dot when an event is active in graph */}
        {hasActiveEvent && (
          <div className="relative group ml-0.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#00E5CC] animate-pulse" />
            <div
              className="absolute left-4 -top-1 hidden group-hover:flex items-center gap-1 whitespace-nowrap rounded px-2 py-1 z-50 pointer-events-none"
              style={{ backgroundColor: "#13161A", border: "1px solid #252A35", top: "50%", transform: "translateY(-50%)" }}
            >
              <span className="font-ticker text-[10px] text-[#00E5CC]">1 event active in graph</span>
            </div>
          </div>
        )}
      </div>

      <div
        className="h-4 w-px"
        style={{ backgroundColor: "#252A35" }}
      />

      {/* Portfolio chip */}
      <div
        className="flex items-center gap-1.5 px-2.5 py-1 rounded"
        style={{
          backgroundColor: "rgba(0,229,204,0.08)",
          border: "1px solid rgba(0,229,204,0.2)",
        }}
      >
        <span className="font-ticker text-[10px] text-[#6B7280]">PORTFOLIO</span>
        <span
          className="font-ticker text-[10px] font-semibold text-[#00E5CC]"
        >
          AI-Focused
        </span>
      </div>

      {/* Ticker strip */}
      <div className="flex items-center gap-0.5">
        {PORTFOLIO_TICKERS.map((t, i) => (
          <span key={t} className="font-ticker text-[11px] text-[#8B9CB8]">
            {t}
            {i < PORTFOLIO_TICKERS.length - 1 && (
              <span className="text-[#3A4152] mx-1">·</span>
            )}
          </span>
        ))}
      </div>

      <div className="flex-1" />

      {/* Status */}
      {hasActiveEvent && (
        <div
          className="flex items-center gap-1.5 px-2 py-0.5 rounded"
          style={{
            backgroundColor: "rgba(255,68,68,0.08)",
            border: "1px solid rgba(255,68,68,0.25)",
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full bg-[#FF4444] animate-pulse" />
          <span className="font-ticker text-[10px] text-[#FF4444]">CASCADE ACTIVE</span>
        </div>
      )}

      <span className="font-ticker text-[10px] text-[#3A4152]">DEMO v1</span>
    </header>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [activePayload, setActivePayload] = useState<GraphInitPayload | null>(null);
  const [activeCardId,  setActiveCardId]  = useState<number | null>(null);
  const graphRef = useRef<GraphExplorerHandle>(null);

  const handleSeeInGraph = useCallback((card: FeedCardType) => {
    setActiveCardId(card.article_id);
    setActivePayload(feedCardToGraphPayload(card));
  }, []);

  const handleExitEventMode = useCallback(() => {
    setActivePayload(null);
    setActiveCardId(null);
  }, []);

  const hasActiveEvent = activePayload !== null;

  return (
    <main
      className="relative w-screen h-screen overflow-hidden"
      style={{ backgroundColor: "#0D0F12" }}
    >
      <TopBar hasActiveEvent={hasActiveEvent} />

      {/* ── Two-panel body ── */}
      <div className="flex flex-col md:flex-row w-full h-full pt-10">
        {/*
          Left panel — Event Feed
          Mobile (<768px): full width, 50vh
          Desktop (≥768px): 380px fixed, full height
        */}
        <div className="w-full md:w-[380px] shrink-0 h-[50vh] md:h-full overflow-hidden">
          <EventFeed
            activeCardId={activeCardId}
            onSeeInGraph={handleSeeInGraph}
          />
        </div>

        {/* Right panel — Graph Explorer */}
        <div className="flex-1 relative h-[50vh] md:h-full overflow-hidden">
          {hasActiveEvent ? (
            <GraphExplorer
              ref={graphRef}
              payload={activePayload}
              onExitEventMode={handleExitEventMode}
            />
          ) : (
            <div className="relative w-full h-full grid-bg">
              <GraphPlaceholder />
            </div>
          )}
        </div>
      </div>
      {/* Demo controller — only visible when ?demo=true in URL */}
      <DemoController
        graphRef={graphRef}
        activeCardId={activeCardId}
        onSeeInGraph={handleSeeInGraph}
        onExitEventMode={handleExitEventMode}
      />
    </main>
  );
}
