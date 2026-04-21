"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Play, RotateCcw, X, ChevronRight } from "lucide-react";
import type { RefObject } from "react";
import type { FeedCard } from "@/lib/types";
import type { GraphExplorerHandle } from "./GraphExplorer";
import { MOCK_FEED } from "@/lib/mockData";

// ─── Auto-walk step definitions ───────────────────────────────────────────────

interface WalkStep {
  offsetMs: number;
  label:    string;
  run:      (ctx: WalkContext) => void;
}

interface WalkContext {
  graphRef:        RefObject<GraphExplorerHandle | null>;
  onSeeInGraph:    (card: FeedCard) => void;
  onExitEventMode: () => void;
  setStepIndex:    (i: number) => void;
}

const WALK_STEPS: WalkStep[] = [
  { offsetMs: 0,     label: "Loading demo",              run: () => {} },
  { offsetMs: 2000,  label: "Highlighting TSMC signal",  run: ({ }) => {
    document.querySelector("[data-card-id='1001']")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }},
  { offsetMs: 4000,  label: "Opening TSMC cascade graph", run: ({ onSeeInGraph }) => {
    onSeeInGraph(MOCK_FEED[0]);
  }},
  { offsetMs: 6500,  label: "Panning to NVDA exposure",  run: ({ graphRef }) => {
    graphRef.current?.panToNode("NVDA");
  }},
  { offsetMs: 9500,  label: "Inspecting NVDA edge detail", run: ({ graphRef }) => {
    graphRef.current?.selectNode("NVDA");
  }},
  { offsetMs: 12500, label: "Relaxing cascade highlight", run: ({ graphRef }) => {
    graphRef.current?.deselectNode();
    graphRef.current?.setCascadeMode(false);
  }},
  { offsetMs: 14500, label: "Restoring cascade view",    run: ({ graphRef }) => {
    graphRef.current?.setCascadeMode(true);
  }},
  { offsetMs: 16500, label: "Expanding graph canvas",    run: ({ graphRef }) => {
    graphRef.current?.collapseContextPanel(true);
  }},
  { offsetMs: 20000, label: "Switching to SMCI scenario", run: ({ onExitEventMode, graphRef }) => {
    graphRef.current?.collapseContextPanel(false);
    onExitEventMode();
    setTimeout(() => {
      document.querySelector("[data-card-id='1002']")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 400);
  }},
  { offsetMs: 22000, label: "Opening SMCI regulatory cascade", run: ({ onSeeInGraph }) => {
    onSeeInGraph(MOCK_FEED[1]);
  }},
  { offsetMs: 26000, label: "Demo complete — explore freely", run: () => {} },
];

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useDemoMode() {
  const [isDemo, setIsDemo] = useState(false);
  useEffect(() => {
    setIsDemo(new URLSearchParams(window.location.search).get("demo") === "true");
  }, []);
  return isDemo;
}

// ─── DemoController ───────────────────────────────────────────────────────────

interface Props {
  graphRef:        RefObject<GraphExplorerHandle | null>;
  activeCardId:    number | null;
  onSeeInGraph:    (card: FeedCard) => void;
  onExitEventMode: () => void;
}

export function DemoController({ graphRef, activeCardId, onSeeInGraph, onExitEventMode }: Props) {
  const isDemo = useDemoMode();

  const [isWalking,    setIsWalking]    = useState(false);
  const [stepIndex,    setStepIndex]    = useState(0);
  const [minimized,    setMinimized]    = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    setIsWalking(false);
    setStepIndex(0);
    onExitEventMode();
    graphRef.current?.collapseContextPanel(false);
    graphRef.current?.setCascadeMode(true);
    graphRef.current?.deselectNode();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [clearTimers, graphRef, onExitEventMode]);

  const startWalk = useCallback(() => {
    clearTimers();
    setIsWalking(true);
    setStepIndex(0);

    const ctx: WalkContext = {
      graphRef, onSeeInGraph, onExitEventMode, setStepIndex,
    };

    // Reset to fresh state first
    onExitEventMode();
    graphRef.current?.collapseContextPanel(false);

    WALK_STEPS.forEach((step, idx) => {
      const t = setTimeout(() => {
        setStepIndex(idx);
        step.run(ctx);
        if (idx === WALK_STEPS.length - 1) setIsWalking(false);
      }, step.offsetMs);
      timersRef.current.push(t);
    });
  }, [clearTimers, graphRef, onSeeInGraph, onExitEventMode]);

  // Cleanup on unmount
  useEffect(() => () => clearTimers(), [clearTimers]);

  const switchScenario = useCallback((card: FeedCard) => {
    clearTimers();
    setIsWalking(false);
    setStepIndex(0);
    onSeeInGraph(card);
  }, [clearTimers, onSeeInGraph]);

  if (!isDemo) return null;

  const totalSteps   = WALK_STEPS.length - 1;
  const progress     = isWalking ? (stepIndex / totalSteps) * 100 : 0;
  const currentLabel = WALK_STEPS[stepIndex]?.label ?? "";

  return (
    <>
      {/* ── Progress bar at bottom of screen ── */}
      {isWalking && (
        <div className="fixed bottom-0 left-0 right-0 z-50 pointer-events-none">
          <div
            className="h-[3px] transition-all duration-700 ease-out"
            style={{ width: `${progress}%`, backgroundColor: "#00E5CC", boxShadow: "0 0 8px #00E5CC80" }}
          />
          <div
            className="absolute bottom-1 left-1/2 -translate-x-1/2 font-ticker text-[10px] text-[#00E5CC] tracking-widest opacity-80"
          >
            {currentLabel}
          </div>
        </div>
      )}

      {/* ── Floating controller panel ── */}
      <div
        className="fixed bottom-4 right-4 z-50 rounded-xl overflow-hidden shadow-2xl select-none"
        style={{
          backgroundColor: "rgba(13,15,18,0.92)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          border: "1px solid rgba(0,229,204,0.25)",
          boxShadow: "0 0 0 1px rgba(0,229,204,0.1), 0 8px 32px rgba(0,0,0,0.6)",
          minWidth: 240,
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-3 py-2 cursor-pointer"
          style={{ borderBottom: minimized ? "none" : "1px solid #1E2229" }}
          onClick={() => setMinimized((v) => !v)}
        >
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-[#00E5CC] animate-pulse" />
            <span className="font-ticker text-[11px] font-semibold text-[#00E5CC] tracking-widest">
              DEMO MODE
            </span>
          </div>
          <ChevronRight
            size={12}
            className="text-[#6B7280] transition-transform duration-200"
            style={{ transform: minimized ? "rotate(90deg)" : "rotate(-90deg)" }}
          />
        </div>

        {/* Body */}
        {!minimized && (
          <div className="px-3 py-2.5 space-y-3">
            {/* Scenario switcher */}
            <div>
              <p className="font-ticker text-[9px] text-[#3A4152] uppercase tracking-widest mb-1.5">
                Scenario
              </p>
              <div className="flex gap-1.5">
                {MOCK_FEED.map((card) => {
                  const isActive = activeCardId === card.article_id;
                  const label    = card.article_id === 1001 ? "TSMC" : "SMCI";
                  return (
                    <button
                      key={card.article_id}
                      onClick={() => switchScenario(card)}
                      className="flex-1 font-ticker text-[11px] font-semibold py-1.5 rounded transition-all duration-150"
                      style={{
                        backgroundColor: isActive ? "rgba(0,229,204,0.15)" : "#1A1F27",
                        color:           isActive ? "#00E5CC" : "#6B7280",
                        border:          `1px solid ${isActive ? "rgba(0,229,204,0.35)" : "#252A35"}`,
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Walk controls */}
            <div className="flex gap-1.5">
              <button
                onClick={reset}
                title="Reset demo to initial state"
                className="flex items-center gap-1 px-2 py-1.5 rounded font-ticker text-[10px] text-[#6B7280] hover:text-[#8B9CB8] hover:bg-[#1E2229] transition-all"
                style={{ border: "1px solid #252A35" }}
              >
                <RotateCcw size={11} /> Reset
              </button>

              <button
                onClick={isWalking ? () => { clearTimers(); setIsWalking(false); } : startWalk}
                title={isWalking ? "Stop auto-walk" : "Start auto-walk presentation"}
                className="flex flex-1 items-center justify-center gap-1.5 px-2 py-1.5 rounded font-ticker text-[11px] font-semibold transition-all duration-150"
                style={isWalking ? {
                  backgroundColor: "rgba(255,68,68,0.12)",
                  color: "#FF4444",
                  border: "1px solid rgba(255,68,68,0.3)",
                } : {
                  backgroundColor: "rgba(0,229,204,0.12)",
                  color: "#00E5CC",
                  border: "1px solid rgba(0,229,204,0.3)",
                }}
              >
                {isWalking
                  ? <><X size={11} /> Stop</>
                  : <><Play size={11} /> Auto-walk</>
                }
              </button>
            </div>

            {/* Step indicator (during walk) */}
            {isWalking && (
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-ticker text-[9px] text-[#6B7280]">
                    Step {stepIndex + 1} / {totalSteps + 1}
                  </span>
                  <span className="font-ticker text-[9px] text-[#00E5CC]">
                    {Math.round(progress)}%
                  </span>
                </div>
                <div className="h-[2px] bg-[#1E2229] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${progress}%`, backgroundColor: "#00E5CC" }}
                  />
                </div>
                <p className="font-ticker text-[9px] text-[#3A4152] truncate">{currentLabel}</p>
              </div>
            )}

            {/* Keyboard hints */}
            <div
              className="text-[9px] font-ticker text-[#3A4152] space-y-0.5 pt-1"
              style={{ borderTop: "1px solid #1E2229" }}
            >
              <div className="flex justify-between">
                <span>Cascade</span><span className="text-[#252A35]">[T]</span>
              </div>
              <div className="flex justify-between">
                <span>Fit view</span><span className="text-[#252A35]">[F]</span>
              </div>
              <div className="flex justify-between">
                <span>Deselect node</span><span className="text-[#252A35]">[Esc]</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
