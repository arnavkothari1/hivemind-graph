"use client";

import { formatDistanceToNow } from "date-fns";
import { ArrowRight, ChevronDown, ChevronUp, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { clsx } from "clsx";
import { useState } from "react";
import type { FeedCard as FeedCardType } from "@/lib/types";

interface Props {
  card: FeedCardType;
  isActive: boolean;
  onSeeInGraph: (card: FeedCardType) => void;
}

// ─── Severity / signal helpers ────────────────────────────────────────────────

function getBorderColor(card: FeedCardType): string {
  if (card.signal_direction === "POSITIVE") return "#22C55E";
  if (card.signal_direction === "NEUTRAL")  return "#3A3F47";
  // NEGATIVE
  if (card.signal_magnitude === "critical" || card.signal_magnitude === "major") return "#FF4444";
  if (card.signal_magnitude === "moderate") return "#F59E0B";
  return "#F59E0B";
}

function getPulseClass(card: FeedCardType): string {
  if (card.signal_direction === "POSITIVE") return "border-pulse-green";
  if (card.signal_direction === "NEUTRAL")  return "";
  if (card.signal_magnitude === "critical" || card.signal_magnitude === "major") return "border-pulse-red";
  return "border-pulse-amber";
}

function getTickerChipColor(strength: number): { bg: string; text: string; border: string } {
  if (strength > 0.8) return { bg: "rgba(255,68,68,0.12)",  text: "#FF4444", border: "rgba(255,68,68,0.3)"  };
  if (strength > 0.5) return { bg: "rgba(245,158,11,0.12)", text: "#F59E0B", border: "rgba(245,158,11,0.3)" };
  return              { bg: "rgba(234,179,8,0.12)",   text: "#EAB308", border: "rgba(234,179,8,0.3)"  };
}

function getSignalIcon(direction: string) {
  if (direction === "POSITIVE") return <TrendingUp  size={10} className="text-healthy" />;
  if (direction === "NEGATIVE") return <TrendingDown size={10} className="text-disruption" />;
  return <Minus size={10} className="text-dim" />;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TickerChip({ ticker, signalStrength }: { ticker: string; signalStrength: number }) {
  const { bg, text, border } = getTickerChipColor(signalStrength);
  return (
    <span
      className="font-ticker text-[10px] px-1.5 py-0.5 rounded font-medium leading-none"
      style={{ backgroundColor: bg, color: text, border: `1px solid ${border}` }}
    >
      {ticker}
    </span>
  );
}

function SignalTypeBadge({ type, color }: { type: string; color: string }) {
  return (
    <span
      className="font-ticker text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-sm leading-none"
      style={{
        color,
        backgroundColor: `${color}18`,
        border: `1px solid ${color}40`,
      }}
    >
      {type.replace(/_/g, " ")}
    </span>
  );
}

function CascadeHitRow({
  ticker,
  strength,
  impactType,
  hop,
}: {
  ticker: string;
  strength: number;
  impactType?: string;
  hop: number;
}) {
  const pct = Math.round(strength * 100);
  const { text: color } = getTickerChipColor(strength);

  return (
    <div className="flex items-center gap-3">
      <span className="font-ticker text-xs w-12 shrink-0" style={{ color }}>
        {ticker}
      </span>
      <div className="flex-1 h-[3px] bg-[#252A35] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="font-ticker text-[10px] w-8 text-right shrink-0" style={{ color }}>
        {pct}%
      </span>
      <span className="text-[10px] text-[#6B7280] shrink-0 w-10">
        {impactType === "supply_disruption" ? "supply" : impactType ?? `hop ${hop}`}
      </span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function FeedCard({ card, isActive, onSeeInGraph }: Props) {
  const [expanded, setExpanded] = useState(false);

  const borderColor  = getBorderColor(card);
  const pulseClass   = getPulseClass(card);
  const hasImpact    = card.holdings_affected_count > 0;
  const timeAgo      = formatDistanceToNow(new Date(card.published_at), { addSuffix: true });

  return (
    <div
      data-card-id={card.article_id}
      className={clsx(
        "relative rounded-md overflow-hidden cursor-default select-none",
        "transition-all duration-200",
        isActive ? "active-card-animated" : pulseClass
      )}
      style={{
        backgroundColor: isActive ? "#1A1F27" : "#13161A",
        borderLeft: isActive ? "none" : `3px solid ${borderColor}`,
        outline: isActive ? `1px solid ${borderColor}50` : "1px solid #252A35",
        outlineOffset: "0px",
      }}
    >
      {/* ── Severity bar (top, full width, 3px) ── */}
      <div
        className="h-[3px] w-full absolute top-0 left-0"
        style={{ backgroundColor: borderColor, opacity: 0.7 }}
      />

      {/* ── Card body ── */}
      <div className="pt-[11px] pb-3 px-3.5">

        {/* Row 1: source + time | signal badge */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280] font-ticker">
            {getSignalIcon(card.signal_direction)}
            <span>{card.source}</span>
            <span>·</span>
            <span>{timeAgo}</span>
          </div>
          <SignalTypeBadge type={card.signal_type} color={borderColor} />
        </div>

        {/* Row 2: title */}
        <p
          className="text-sm font-semibold text-[#E8ECF4] leading-snug mb-2"
          style={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            fontFamily: "var(--font-dm-sans, sans-serif)",
          }}
        >
          {card.title}
        </p>

        {/* Row 3: evidence (collapsed → 1 line; expanded → full) */}
        {card.evidence && (
          <p
            className="font-ticker text-[10px] text-[#6B7280] leading-relaxed mb-2.5"
            style={
              expanded
                ? undefined
                : {
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }
            }
          >
            {card.evidence}
          </p>
        )}

        {/* Row 4: holdings affected + ticker chips */}
        <div className="flex items-center gap-2 mb-3">
          <span
            className="text-[11px] font-ticker shrink-0"
            style={{ color: hasImpact ? borderColor : "#6B7280" }}
          >
            {hasImpact
              ? `${card.holdings_affected_count} of your holding${card.holdings_affected_count !== 1 ? "s" : ""} affected`
              : "No portfolio impact"}
          </span>
          {hasImpact && (
            <div className="flex gap-1 flex-wrap">
              {card.holdings_affected.slice(0, 4).map((h) => (
                <TickerChip
                  key={h.ticker}
                  ticker={h.ticker}
                  signalStrength={h.signal_strength}
                />
              ))}
              {card.holdings_affected.length > 4 && (
                <span className="font-ticker text-[10px] text-[#6B7280]">
                  +{card.holdings_affected.length - 4}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Row 5: CTA row */}
        <div className="flex items-center gap-2">
          {hasImpact && (
            isActive ? (
              <span
                className="flex items-center gap-1.5 font-ticker text-[11px] font-semibold px-3 py-1.5 rounded"
                style={{ backgroundColor: "#252A35", color: "#6B7280" }}
              >
                Currently Viewing
              </span>
            ) : (
              <button
                onClick={(e) => { e.stopPropagation(); onSeeInGraph(card); }}
                data-testid="see-in-graph-btn"
                className="flex items-center gap-1.5 font-ticker text-[11px] font-semibold px-3 py-1.5 rounded transition-all duration-150 active:scale-95"
                style={{ backgroundColor: "#00E5CC", color: "#0D0F12" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 0 12px rgba(0,229,204,0.4)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "none";
                }}
              >
                See in Graph
                <ArrowRight size={11} />
              </button>
            )
          )}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-[11px] text-[#6B7280] hover:text-[#8B9CB8] transition-colors ml-auto font-ticker"
          >
            {expanded ? (
              <>
                <ChevronUp size={11} /> Less
              </>
            ) : (
              <>
                <ChevronDown size={11} /> Full Details
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Expanded: cascade portfolio hits ── */}
      {expanded && card.cascade_summary.portfolio_hits.length > 0 && (
        <div
          className="px-3.5 py-3 space-y-2.5"
          style={{ borderTop: "1px solid #252A35" }}
        >
          <p className="font-ticker text-[10px] text-[#6B7280] uppercase tracking-widest mb-3">
            Cascade Impact on Portfolio
          </p>
          {card.cascade_summary.portfolio_hits.map((h) => (
            <CascadeHitRow
              key={h.ticker}
              ticker={h.ticker}
              strength={h.signal_strength}
              impactType={h.edge_detail?.[0]?.relationship_type}
              hop={h.hop}
            />
          ))}
        </div>
      )}
    </div>
  );
}
