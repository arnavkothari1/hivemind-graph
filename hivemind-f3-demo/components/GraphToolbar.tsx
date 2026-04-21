"use client";

import { ZoomIn, ZoomOut, Maximize2, RotateCcw, GitBranch, X } from "lucide-react";
import { clsx } from "clsx";

interface Props {
  cascadeActive: boolean;
  isEventMode: boolean;
  cascadeTotal?: number;
  onToggleCascade: () => void;
  onZoomIn:        () => void;
  onZoomOut:       () => void;
  onFitView:       () => void;
  onResetLayout:   () => void;
  onExitEventMode: () => void;
}

// ─── Toolbar button ───────────────────────────────────────────────────────────

function TBtn({
  onClick,
  title,
  active,
  children,
  danger,
}: {
  onClick: () => void;
  title: string;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={clsx(
        "flex items-center gap-1.5 px-2 py-1.5 rounded transition-all duration-150 font-ticker text-[11px]",
        active
          ? "bg-[#FF4444]/15 text-[#FF4444] border border-[#FF4444]/30"
          : danger
          ? "text-[#6B7280] hover:text-[#FF4444] hover:bg-[#FF4444]/10"
          : "text-[#6B7280] hover:text-[#8B9CB8] hover:bg-[#252A35]"
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-4 bg-[#252A35] mx-0.5 shrink-0" />;
}

// ─── Main toolbar ─────────────────────────────────────────────────────────────

export function GraphToolbar({
  cascadeActive,
  isEventMode,
  cascadeTotal,
  onToggleCascade,
  onZoomIn,
  onZoomOut,
  onFitView,
  onResetLayout,
  onExitEventMode,
}: Props) {
  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10 pointer-events-none">
      {/* ── Cascade mode pill ── */}
      {isEventMode && (
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg pointer-events-auto"
          style={{
            backgroundColor: "rgba(15,18,24,0.85)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            border: "1px solid rgba(255,68,68,0.35)",
            boxShadow: "0 0 16px rgba(255,68,68,0.1)",
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full bg-[#FF4444] animate-pulse" />
          <span className="font-ticker text-[10px] text-[#FF4444] font-semibold tracking-widest">
            CASCADE MODE
          </span>
          {cascadeTotal !== undefined && (
            <span className="font-ticker text-[10px] text-[#6B7280]">
              {cascadeTotal} paths
            </span>
          )}
          <button
            onClick={onExitEventMode}
            className="ml-0.5 p-0.5 rounded text-[#6B7280] hover:text-[#FF4444] transition-colors"
            title="Exit cascade mode"
          >
            <X size={11} />
          </button>
        </div>
      )}

      {/* ── Control group ── */}
      <div
        className="flex items-center gap-0.5 px-1.5 py-1.5 rounded-lg pointer-events-auto"
        style={{
          backgroundColor: "rgba(15,18,24,0.85)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid #252A35",
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        {/* Cascade toggle — shortcut: T */}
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

        {/* Zoom — no keyboard shortcut, intuitive enough */}
        <TBtn onClick={onZoomIn}  title="Zoom in  [scroll ↑]"><ZoomIn  size={13} /></TBtn>
        <TBtn onClick={onZoomOut} title="Zoom out  [scroll ↓]"><ZoomOut size={13} /></TBtn>

        <Divider />

        {/* Fit — shortcut: F */}
        <TBtn onClick={onFitView}     title="Fit to screen  [F]"><Maximize2  size={13} /></TBtn>
        <TBtn onClick={onResetLayout} title="Reset layout"><RotateCcw  size={13} /></TBtn>
      </div>
    </div>
  );
}
