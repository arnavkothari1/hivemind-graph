"use client";

import { useState, useRef, useEffect } from "react";
import {
  ZoomIn, ZoomOut, Maximize2, RotateCcw, GitBranch,
  ChevronDown, Layers, LayoutDashboard,
} from "lucide-react";
import { clsx } from "clsx";

export type GraphDisplayMode = "overview" | "cascade" | "overlay";

interface Props {
  graphMode:        GraphDisplayMode;
  cascadeActive:    boolean;
  cascadeLabel?:    string;     // name of the active event in cascade mode
  cascadeTotal?:    number;     // # cascade paths
  allEventLabels?:  string[];   // all events available for overlay
  onSetMode:        (m: GraphDisplayMode) => void;
  onToggleCascade:  () => void;
  onZoomIn:         () => void;
  onZoomOut:        () => void;
  onFitView:        () => void;
  onResetLayout:    () => void;
  onExitCascade:    () => void;
}

// ─── Tiny toolbar button ─────────────────────────────────────────────────────

function TBtn({
  onClick, title, active, children,
}: {
  onClick: () => void; title: string; active?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={clsx(
        "flex items-center gap-1.5 px-2 py-1.5 rounded transition-all duration-150 font-ticker text-[11px]",
        active
          ? "bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30"
          : "text-[#6B7280] hover:text-[#8B9CB8] hover:bg-[#252A35]"
      )}
    >
      {children}
    </button>
  );
}

function Divider() { return <div className="w-px h-4 bg-[#1E2229] mx-0.5 shrink-0" />; }

// ─── Mode pill ───────────────────────────────────────────────────────────────

function ModePill({
  graphMode, cascadeLabel, cascadeTotal, allEventLabels, onSetMode, onExitCascade,
}: Pick<Props, "graphMode" | "cascadeLabel" | "cascadeTotal" | "allEventLabels" | "onSetMode" | "onExitCascade">) {
  const [dropOpen, setDropOpen] = useState(false);
  const dropRef  = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropOpen) return;
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [dropOpen]);

  const isOverview = graphMode === "overview";
  const isCascade  = graphMode === "cascade";
  const isOverlay  = graphMode === "overlay";

  return (
    <div className="flex items-center" ref={dropRef}>
      {/* Overview button */}
      <button
        onClick={() => onSetMode("overview")}
        title="Portfolio Overview (ambient view)"
        className={clsx(
          "flex items-center gap-1.5 px-2.5 py-1.5 rounded-l font-ticker text-[10px] transition-all duration-150",
          isOverview
            ? "text-[#00E5CC] bg-[#00E5CC]/10 border border-[#00E5CC]/30"
            : "text-[#3A4152] hover:text-[#6B7280] border border-[#1E2229]"
        )}
      >
        <LayoutDashboard size={11} />
        OVERVIEW
      </button>

      {/* Cascade / Overlay button — only meaningful when we have cascade data */}
      <button
        onClick={() => {
          if (!cascadeLabel) return;
          setDropOpen((v) => !v);
        }}
        title={cascadeLabel ? "Cascade mode options" : "Click 'See in Graph' to enter cascade mode"}
        className={clsx(
          "flex items-center gap-1.5 px-2.5 py-1.5 rounded-r font-ticker text-[10px] transition-all duration-150 relative",
          (isCascade || isOverlay)
            ? "text-[#FF4444] bg-[#FF4444]/10 border border-[#FF4444]/30"
            : "text-[#3A4152] hover:text-[#4A5568] border border-[#1E2229] border-l-0"
        )}
      >
        {isOverlay
          ? <><Layers size={11} /> OVERLAY {cascadeTotal !== undefined && <span className="text-[#6B7280]">{cascadeTotal} paths</span>}</>
          : <><GitBranch size={11} /> {cascadeLabel ? `CASCADE: ${cascadeLabel.slice(0, 14)}${cascadeLabel.length > 14 ? "…" : ""}` : "CASCADE"}</>
        }
        {cascadeLabel && <ChevronDown size={9} className="ml-0.5" />}
      </button>

      {/* Dropdown */}
      {dropOpen && cascadeLabel && (
        <div
          className="absolute top-full left-0 mt-1 w-52 rounded-lg overflow-hidden z-50"
          style={{
            backgroundColor: "#0F1218",
            border: "1px solid #252A35",
            boxShadow: "0 8px 28px rgba(0,0,0,0.6)",
          }}
        >
          <div className="px-3 py-2" style={{ borderBottom: "1px solid #1E2229" }}>
            <p className="font-ticker text-[8px] text-[#3A4152] tracking-widest">DISPLAY MODE</p>
          </div>

          {/* Back to overview */}
          <button
            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#181C23] transition-colors text-left"
            onClick={() => { onSetMode("overview"); setDropOpen(false); }}
          >
            <LayoutDashboard size={11} className="text-[#00E5CC]" />
            <div>
              <p className="font-ticker text-[10px] text-[#E8ECF4]">Portfolio Overview</p>
              <p className="font-ticker text-[8px] text-[#3A4152]">Ambient radial view</p>
            </div>
          </button>

          {/* Active cascade */}
          <button
            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#181C23] transition-colors text-left"
            onClick={() => { onSetMode("cascade"); setDropOpen(false); }}
          >
            <GitBranch size={11} className="text-[#FF4444]" />
            <div className="min-w-0">
              <p className="font-ticker text-[10px] text-[#E8ECF4]">Active Cascade</p>
              <p className="font-ticker text-[8px] text-[#3A4152] truncate">{cascadeLabel}</p>
            </div>
            {isCascade && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#FF4444]" />}
          </button>

          {/* Overlay all */}
          {(allEventLabels?.length ?? 0) > 1 && (
            <button
              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#181C23] transition-colors text-left"
              onClick={() => { onSetMode("overlay"); setDropOpen(false); }}
            >
              <Layers size={11} className="text-[#F59E0B]" />
              <div>
                <p className="font-ticker text-[10px] text-[#E8ECF4]">All Cascades Overlaid</p>
                <p className="font-ticker text-[8px] text-[#3A4152]">
                  {allEventLabels?.length} events simultaneously
                </p>
              </div>
              {isOverlay && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />}
            </button>
          )}

          <div style={{ borderTop: "1px solid #1E2229" }} className="px-3 py-2">
            <button
              className="w-full font-ticker text-[9px] text-[#FF4444]/70 hover:text-[#FF4444] text-left transition-colors"
              onClick={() => { onExitCascade(); setDropOpen(false); }}
            >
              Exit cascade → return to feed
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main toolbar ─────────────────────────────────────────────────────────────

export function GraphToolbar({
  graphMode, cascadeActive, cascadeLabel, cascadeTotal, allEventLabels,
  onSetMode, onToggleCascade, onZoomIn, onZoomOut, onFitView, onResetLayout, onExitCascade,
}: Props) {
  const inCascadeOrOverlay = graphMode === "cascade" || graphMode === "overlay";

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10 pointer-events-none">

      {/* ── Mode selector ── */}
      <div
        className="flex items-center rounded-lg pointer-events-auto relative"
        style={{
          backgroundColor: "rgba(15,18,24,0.88)",
          backdropFilter:  "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid #1E2229",
          boxShadow: "0 4px 20px rgba(0,0,0,0.45)",
        }}
      >
        <ModePill
          graphMode={graphMode}
          cascadeLabel={cascadeLabel}
          cascadeTotal={cascadeTotal}
          allEventLabels={allEventLabels}
          onSetMode={onSetMode}
          onExitCascade={onExitCascade}
        />
      </div>

      {/* ── Controls ── */}
      <div
        className="flex items-center gap-0.5 px-1.5 py-1.5 rounded-lg pointer-events-auto"
        style={{
          backgroundColor: "rgba(15,18,24,0.88)",
          backdropFilter:  "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid #1E2229",
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        {/* Cascade toggle — only in cascade/overlay mode */}
        {inCascadeOrOverlay && (
          <>
            <button
              data-testid="cascade-toggle"
              onClick={onToggleCascade}
              title={`${cascadeActive ? "Disable" : "Enable"} cascade highlight  [T]`}
              className={clsx(
                "flex items-center gap-1.5 px-2 py-1 rounded font-ticker text-[11px] transition-all duration-150",
                cascadeActive
                  ? "bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30"
                  : "text-[#6B7280] hover:text-[#8B9CB8] hover:bg-[#252A35]"
              )}
            >
              <GitBranch size={12} />
              Cascade
            </button>
            <Divider />
          </>
        )}

        <TBtn onClick={onZoomIn}      title="Zoom in"><ZoomIn   size={13} /></TBtn>
        <TBtn onClick={onZoomOut}     title="Zoom out"><ZoomOut  size={13} /></TBtn>
        <Divider />
        <TBtn onClick={onFitView}     title="Fit to screen  [F]"><Maximize2  size={13} /></TBtn>
        <TBtn onClick={onResetLayout} title="Reset layout"><RotateCcw size={13} /></TBtn>
      </div>
    </div>
  );
}
