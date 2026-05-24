"use client";

import { ArrowRight, X, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { GraphNode, FeedCard } from "@/lib/types";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sigColor(s: number): string {
  if (s > 0.8) return "#FF4444";
  if (s > 0.5) return "#F59E0B";
  return "#EAB308";
}

function signalIcon(direction: string) {
  if (direction === "POSITIVE") return <TrendingUp  size={10} className="text-[#22C55E]" />;
  if (direction === "NEGATIVE") return <TrendingDown size={10} className="text-[#FF4444]" />;
  return <Minus size={10} className="text-[#6B7280]" />;
}


// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  node:             GraphNode;
  screenX:          number;    // relative to graph container
  screenY:          number;
  containerWidth:   number;
  containerHeight:  number;
  feedCards:        FeedCard[];
  onExploreCascade: (card: FeedCard) => void;
  onFullGraph:      () => void;
  onClose:          () => void;
}

const PANEL_W = 244;
const EST_H   = 260;
const MARGIN  = 14;

// ─── Component ────────────────────────────────────────────────────────────────

export function HoldingSpotlight({
  node, screenX, screenY, containerWidth, containerHeight,
  feedCards, onExploreCascade, onFullGraph, onClose,
}: Props) {
  // Smart positioning: keep inside container
  let left = screenX + 18;
  if (left + PANEL_W > containerWidth - MARGIN) left = screenX - PANEL_W - 18;
  left = Math.max(MARGIN, Math.min(containerWidth - PANEL_W - MARGIN, left));

  let top = screenY - 24;
  if (top + EST_H > containerHeight - MARGIN) top = containerHeight - EST_H - MARGIN;
  top = Math.max(MARGIN, top);

  // Events that affect this holding, sorted by signal strength descending
  const events = feedCards
    .filter((c) => c.holdings_affected.some((h) => h.ticker === node.id))
    .sort((a, b) => {
      const ha = a.holdings_affected.find((h) => h.ticker === node.id)!;
      const hb = b.holdings_affected.find((h) => h.ticker === node.id)!;
      return hb.signal_strength - ha.signal_strength;
    });

  const hasEvents = events.length > 0;

  return (
    <div
      className="absolute z-50 rounded-lg overflow-hidden pointer-events-auto"
      style={{
        left, top, width: PANEL_W,
        backgroundColor: "#0F1218",
        border:    "1px solid rgba(0,229,204,0.3)",
        boxShadow: "0 0 0 1px rgba(0,229,204,0.08), 0 8px 36px rgba(0,0,0,0.65)",
      }}
    >
      {/* ── Header ── */}
      <div
        className="flex items-start justify-between px-3 py-2.5"
        style={{ borderBottom: "1px solid #1A1F26" }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-ticker text-[14px] font-bold text-[#E8ECF4]">
              {node.label}
            </span>
            {(node.weight ?? 0) > 0 && (
              <span
                className="font-ticker text-[9px] px-1.5 py-0.5 rounded shrink-0"
                style={{
                  backgroundColor: "rgba(0,229,204,0.12)",
                  color:           "#00E5CC",
                  border:          "1px solid rgba(0,229,204,0.25)",
                }}
              >
                {Math.round((node.weight ?? 0) * 100)}%
              </span>
            )}
          </div>
          {node.name && (
            <p
              className="text-[10px] text-[#6B7280] mt-0.5 leading-tight truncate"
              style={{ fontFamily: "var(--font-dm-sans, sans-serif)" }}
            >
              {node.name}
            </p>
          )}
          {node.sector && (
            <p className="font-ticker text-[9px] text-[#3A4152] mt-0.5">{node.sector}</p>
          )}
        </div>
        <button
          onClick={onClose}
          className="shrink-0 p-1 ml-2 rounded text-[#3A4152] hover:text-[#6B7280] transition-colors"
        >
          <X size={12} />
        </button>
      </div>

      {/* ── Active signals ── */}
      {hasEvents ? (
        <div className="px-3 pt-2.5 pb-1">
          <p className="font-ticker text-[8px] text-[#3A4152] tracking-widest mb-2">
            ACTIVE SIGNALS  ·  {events.length}
          </p>
          <div className="space-y-2.5">
            {events.map((card) => {
              const hit   = card.holdings_affected.find((h) => h.ticker === node.id)!;
              const color = sigColor(hit.signal_strength);
              const ago   = formatDistanceToNow(new Date(card.published_at), { addSuffix: true });
              return (
                <div key={card.article_id} className="space-y-1">
                  {/* Title + type badge */}
                  <div className="flex items-start gap-1.5">
                    {signalIcon(card.signal_direction)}
                    <p
                      className="flex-1 text-[10px] text-[#8B9CB8] leading-tight min-w-0"
                      style={{ fontFamily: "var(--font-dm-sans, sans-serif)" }}
                    >
                      {card.title.length > 52 ? card.title.slice(0, 52) + "…" : card.title}
                    </p>
                  </div>
                  {/* Signal bar + explore */}
                  <div className="flex items-center gap-2">
                    <div
                      className="h-[3px] rounded-full overflow-hidden"
                      style={{ flex: 1, backgroundColor: "#1E2229" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${hit.signal_strength * 100}%`, backgroundColor: color }}
                      />
                    </div>
                    <span
                      className="font-ticker text-[9px] tabular-nums shrink-0"
                      style={{ color }}
                    >
                      {hit.signal_strength.toFixed(2)}
                    </span>
                    <span className="font-ticker text-[8px] text-[#2A3040] shrink-0">{ago}</span>
                    <button
                      onClick={() => onExploreCascade(card)}
                      className="shrink-0 flex items-center gap-0.5 font-ticker text-[9px] font-semibold transition-colors"
                      style={{ color: "#00E5CC" }}
                      title="Open cascade for this event"
                    >
                      Explore <ArrowRight size={8} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="px-3 py-3">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
            <span className="font-ticker text-[10px] text-[#22C55E]">No active signals today</span>
          </div>
        </div>
      )}

      {/* ── Footer ── */}
      <div
        className="flex items-center justify-between px-3 py-2"
        style={{ borderTop: "1px solid #1A1F26" }}
      >
        {hasEvents ? (
          <button
            onClick={onFullGraph}
            className="flex items-center gap-1 font-ticker text-[9px] font-semibold transition-colors"
            style={{ color: "#00E5CC" }}
          >
            Full Graph <ArrowRight size={9} />
          </button>
        ) : (
          <span className="font-ticker text-[9px] text-[#3A4152]">Structure clear</span>
        )}
        <button
          onClick={onClose}
          className="font-ticker text-[9px] text-[#3A4152] hover:text-[#6B7280] transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}
