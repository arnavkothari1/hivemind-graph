"use client";

import { useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  TrendingUp,
  Scale,
  BarChart2,
  Clock,
  ArrowLeft,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import type { GraphInitPayload } from "@/lib/types";

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  payload: GraphInitPayload | null;
  onClose: () => void;
  onHoverHolding?: (entityId: string | null) => void;
  onClickHolding?: (entityId: string) => void;
  // Optional external control for collapse state (used by DemoController)
  externalCollapsed?: boolean;
  onCollapseChange?: (v: boolean) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAGNITUDE_COLOR: Record<string, string> = {
  critical: "#FF4444",
  major:    "#F59E0B",
  moderate: "#EAB308",
  minor:    "#8B9CB8",
};

const DIRECTION_BG: Record<string, string> = {
  NEGATIVE: "rgba(255,68,68,0.12)",
  POSITIVE: "rgba(34,197,94,0.12)",
  NEUTRAL:  "rgba(139,156,184,0.10)",
};
const DIRECTION_BORDER: Record<string, string> = {
  NEGATIVE: "rgba(255,68,68,0.35)",
  POSITIVE: "rgba(34,197,94,0.35)",
  NEUTRAL:  "rgba(139,156,184,0.25)",
};
const DIRECTION_TEXT: Record<string, string> = {
  NEGATIVE: "#FF4444",
  POSITIVE: "#22C55E",
  NEUTRAL:  "#8B9CB8",
};

function SignalTypeIcon({ type }: { type: string }) {
  const cls = "shrink-0";
  const sz  = 14;
  switch (type) {
    case "SUPPLY_CHAIN":      return <AlertTriangle size={sz} className={cls} />;
    case "FINANCIAL_RESULT":  return <BarChart2     size={sz} className={cls} />;
    case "REGULATORY":        return <Scale         size={sz} className={cls} />;
    case "MARKET_SIGNAL":     return <TrendingUp    size={sz} className={cls} />;
    default:                  return <AlertTriangle size={sz} className={cls} />;
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-ticker text-[9px] text-[#6B7280] uppercase tracking-widest mb-2">
      {children}
    </p>
  );
}

function SignalBar({
  ticker, value, hop, edgeDetail, onHover, onClickHolder,
}: {
  ticker:      string;
  value:       number;
  hop?:        number;
  edgeDetail?: import("@/lib/types").EdgeDetail[];
  onHover:     (id: string | null) => void;
  onClickHolder: (id: string) => void;
}) {
  const pct   = Math.round(value * 100);
  const color = value >= 0.85 ? "#FF4444" : value >= 0.6 ? "#F59E0B" : "#EAB308";

  // "Via: SUPPLIED_BY → critical" from first edge detail
  const via = edgeDetail?.[0];
  const hopLabel = hop === 0 ? "Event source" : hop === 1 ? "Hop 1 — direct" : `Hop ${hop} — indirect`;

  return (
    <div className="space-y-1.5">
      <div
        className="flex items-center gap-2.5 cursor-pointer group"
        onMouseEnter={() => onHover(ticker)}
        onMouseLeave={() => onHover(null)}
        onClick={() => onClickHolder(ticker)}
        title={hopLabel}
      >
        {/* Ticker chip with hop tooltip */}
        <span
          className="font-ticker text-[11px] font-semibold w-12 shrink-0 px-1.5 py-0.5 rounded text-center transition-all duration-150 group-hover:scale-105 relative"
          style={{ color, backgroundColor: `${color}18`, border: `1px solid ${color}35` }}
        >
          {ticker}
        </span>

        {/* Signal bar */}
        <div className="flex-1 h-[3px] bg-[#1E2229] rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width: `${pct}%`, backgroundColor: color }} />
        </div>

        {/* Pct */}
        <span className="font-ticker text-[10px] w-7 text-right shrink-0" style={{ color }}>
          {pct}%
        </span>
      </div>

      {/* Edge detail + hop label */}
      <div className="flex items-center gap-2 pl-[56px]">
        {via && (
          <span className="font-ticker text-[9px] text-[#3A4152] truncate">
            Via: {via.relationship_type} → {via.significance}
          </span>
        )}
        {!via && hop !== undefined && (
          <span className="font-ticker text-[9px] text-[#3A4152]">{hopLabel}</span>
        )}
      </div>
    </div>
  );
}

function Legend() {
  const items = [
    {
      label: "Event source",
      desc:  "Origin of disruption",
      indicator: (
        <span className="relative w-4 h-4 flex items-center justify-center">
          <span className="w-3 h-3 rounded-full border-2 border-[#FF4444] bg-transparent animate-ping absolute opacity-40" />
          <span className="w-3 h-3 rounded-full border-2 border-[#FF4444] bg-transparent" />
        </span>
      ),
    },
    {
      label: "Your holdings",
      desc:  "Portfolio positions",
      indicator: <span className="w-3 h-3 rounded-full bg-[#00E5CC] opacity-80" />,
    },
    {
      label: "Cascade path",
      desc:  "Supply chain edge",
      indicator: (
        <span className="flex items-center gap-0.5">
          <span className="w-4 h-0.5 bg-[#FF4444] rounded" />
          <span className="border-t-4 border-t-transparent border-b-4 border-b-transparent border-l-6 border-l-[#FF4444]" style={{ borderLeftWidth: 6 }} />
        </span>
      ),
    },
    {
      label: "Other nodes",
      desc:  "Related entities",
      indicator: <span className="w-3 h-3 rounded-full bg-[#2A2F38] border border-[#3A3F47]" />,
    },
  ] as const;

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2.5">
          <div className="w-6 flex items-center justify-center shrink-0">
            {item.indicator}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-ticker text-[10px] text-[#8B9CB8] leading-none">{item.label}</p>
            <p className="font-ticker text-[9px] text-[#3A4152] leading-none mt-0.5">{item.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main panel ───────────────────────────────────────────────────────────────

const PANEL_W     = 280;
const STRIP_W     = 24;
const HIDDEN_DIST = PANEL_W - STRIP_W;

export function EventContextPanel({
  payload, onClose, onHoverHolding, onClickHolding,
  externalCollapsed, onCollapseChange,
}: Props) {
  const [collapsed,      setCollapsed]      = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(false);

  // Sync with external collapsed control (used by DemoController auto-walk)
  useEffect(() => {
    if (externalCollapsed !== undefined) setCollapsed(externalCollapsed);
  }, [externalCollapsed]);

  const handleSetCollapsed = (v: boolean) => {
    setCollapsed(v);
    onCollapseChange?.(v);
  };

  if (!payload) return null;

  const { event_context: ctx, cascade_paths, center_entity_id, center_entity_name } = payload;
  const magColor  = MAGNITUDE_COLOR[ctx.signal_magnitude] ?? "#8B9CB8";
  const dirColor  = DIRECTION_TEXT[ctx.signal_direction]  ?? "#8B9CB8";

  return (
    <motion.div
      className="absolute left-0 top-0 h-full z-20 flex shadow-2xl"
      style={{ width: PANEL_W }}
      animate={{ x: collapsed ? -HIDDEN_DIST : 0 }}
      transition={{ type: "spring", stiffness: 340, damping: 34 }}
    >
      {/* ── Main content panel ── */}
      <div
        className="flex-1 flex flex-col min-w-0 overflow-hidden"
        style={{ backgroundColor: "#0F1218", borderRight: "1px solid #252A35" }}
      >
        {/* Header */}
        <div
          className="flex items-center gap-2.5 px-3.5 py-3 shrink-0"
          style={{ borderBottom: "1px solid #252A35" }}
        >
          {/* Signal type icon (colored by magnitude) */}
          <span style={{ color: magColor }}>
            <SignalTypeIcon type={ctx.signal_type} />
          </span>

          {/* Direction badge */}
          <span
            className="font-ticker text-[10px] font-semibold px-2 py-0.5 rounded leading-none"
            style={{
              color:           dirColor,
              backgroundColor: DIRECTION_BG[ctx.signal_direction]    ?? "transparent",
              border:          `1px solid ${DIRECTION_BORDER[ctx.signal_direction] ?? "#252A35"}`,
            }}
          >
            {ctx.signal_direction}
          </span>

          {/* Magnitude badge */}
          <span
            className="font-ticker text-[10px] font-semibold px-2 py-0.5 rounded leading-none"
            style={{
              color:           magColor,
              backgroundColor: `${magColor}15`,
              border:          `1px solid ${magColor}35`,
            }}
          >
            {ctx.signal_magnitude.toUpperCase()}
          </span>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-4">

          {/* ── 1. Headline ── */}
          <section>
            <SectionLabel>Event headline</SectionLabel>
            <p
              className="text-sm font-medium leading-snug text-[#E8ECF4]"
              style={{ fontFamily: "var(--font-dm-sans, sans-serif)" }}
            >
              {ctx.headline}
            </p>
            <div className="flex items-center gap-1.5 mt-2 text-[#6B7280]">
              <Clock size={10} />
              <span className="font-ticker text-[10px]">
                {formatDistanceToNow(new Date(ctx.timestamp), { addSuffix: true })}
              </span>
              <span className="text-[#3A4152]">·</span>
              <span className="font-ticker text-[10px]">{ctx.source}</span>
            </div>
          </section>

          {/* ── 2. Event source ── */}
          <section>
            <SectionLabel>Event source</SectionLabel>
            <div
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-md"
              style={{ backgroundColor: "rgba(255,68,68,0.08)", border: "1px solid rgba(255,68,68,0.25)" }}
            >
              <div className="relative w-2.5 h-2.5 shrink-0">
                <div className="w-2.5 h-2.5 rounded-full bg-[#FF4444] animate-ping absolute opacity-50" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#FF4444]" />
              </div>
              <span className="font-ticker text-sm text-[#FF4444] font-bold">{center_entity_id}</span>
              <span className="text-[11px] text-[#6B7280] truncate">{center_entity_name}</span>
            </div>
          </section>

          {/* ── 3. Cascade summary ── */}
          <section>
            <SectionLabel>
              {ctx.holdings_affected_count} holding{ctx.holdings_affected_count !== 1 ? "s" : ""} affected
            </SectionLabel>
            <div className="space-y-2.5">
              {cascade_paths.map((hit) => (
                <SignalBar
                  key={hit.entity_id}
                  ticker={hit.entity_id}
                  value={hit.signal_strength}
                  hop={hit.hop}
                  edgeDetail={hit.edge_detail}
                  onHover={(id) => onHoverHolding?.(id)}
                  onClickHolder={(id) => onClickHolding?.(id)}
                />
              ))}
            </div>
            <p className="font-ticker text-[9px] text-[#3A4152] mt-2.5">
              Hover ticker to highlight · click to center graph
            </p>
          </section>

          {/* Thin divider */}
          <div style={{ height: 1, backgroundColor: "#252A35" }} />

          {/* ── 4. Graph legend (collapsible) ── */}
          <section>
            <button
              onClick={() => setLegendExpanded((v) => !v)}
              className="flex items-center gap-1.5 w-full text-left"
            >
              <SectionLabel>Graph legend</SectionLabel>
              <span className={clsx(
                "font-ticker text-[9px] text-[#3A4152] ml-auto mb-2 transition-transform",
                legendExpanded && "rotate-180"
              )}>
                ▾
              </span>
            </button>
            {legendExpanded && <Legend />}
          </section>
        </div>

        {/* ── Back to feed ── */}
        <div
          className="px-3.5 py-3 shrink-0"
          style={{ borderTop: "1px solid #252A35" }}
        >
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-[11px] text-[#6B7280] hover:text-[#8B9CB8] font-ticker transition-colors group w-full"
          >
            <ArrowLeft size={12} className="group-hover:-translate-x-0.5 transition-transform" />
            Back to Feed
          </button>
        </div>
      </div>

      {/* ── Collapse strip (always visible on right edge of panel) ── */}
      <div
        className="flex flex-col items-center pt-3 shrink-0"
        style={{
          width: STRIP_W,
          backgroundColor: "#13161A",
          borderRight: "1px solid #252A35",
        }}
      >
        <button
          data-testid="context-panel-collapse"
          onClick={() => handleSetCollapsed(!collapsed)}
          className="p-1 rounded text-[#6B7280] hover:text-[#8B9CB8] hover:bg-[#252A35] transition-colors"
          title={collapsed ? "Expand event context" : "Collapse event context"}
        >
          {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
        </button>

        {/* Vertical label (only when collapsed) */}
        {collapsed && (
          <span
            className="font-ticker text-[8px] text-[#3A4152] tracking-widest select-none mt-3"
            style={{
              writingMode: "vertical-rl",
              textOrientation: "mixed",
              transform: "rotate(180deg)",
            }}
          >
            EVENT CONTEXT
          </span>
        )}
      </div>
    </motion.div>
  );
}
