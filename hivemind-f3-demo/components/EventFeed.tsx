"use client";

import { format } from "date-fns";
import { RefreshCw, Wifi } from "lucide-react";
import { clsx } from "clsx";
import type { FeedCard as FeedCardType } from "@/lib/types";
import { useEventFeed } from "@/hooks/useEventFeed";
import { FeedCard } from "./FeedCard";

interface Props {
  activeCardId: number | null;
  onSeeInGraph: (card: FeedCardType) => void;
}

// ─── Skeleton card ────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div
      className="rounded-md overflow-hidden animate-pulse"
      style={{
        backgroundColor: "#13161A",
        borderLeft: "3px solid #252A35",
        outline: "1px solid #252A35",
      }}
    >
      <div className="h-[3px] w-full bg-[#252A35]" />
      <div className="px-3.5 pt-3 pb-4 space-y-2.5">
        <div className="flex justify-between">
          <div className="h-2.5 w-24 rounded bg-[#252A35]" />
          <div className="h-2.5 w-20 rounded bg-[#252A35]" />
        </div>
        <div className="h-3.5 w-full rounded bg-[#252A35]" />
        <div className="h-3.5 w-3/4 rounded bg-[#252A35]" />
        <div className="h-2 w-1/2 rounded bg-[#1E2229]" />
        <div className="flex gap-1.5 pt-1">
          <div className="h-5 w-16 rounded bg-[#252A35]" />
          <div className="h-5 w-12 rounded bg-[#1E2229]" />
          <div className="h-5 w-12 rounded bg-[#1E2229]" />
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function EventFeed({ activeCardId, onSeeInGraph }: Props) {
  const { cards, loading, error, refresh } = useEventFeed(1);

  const today = format(new Date(), "MMM dd, yyyy");
  const isLive = !loading && !error && cards.length > 0;

  return (
    <div
      className="flex flex-col h-full"
      style={{ backgroundColor: "#0F1218", borderRight: "1px solid #252A35" }}
    >
      {/* ── Panel header ── */}
      <div
        className="flex items-center justify-between px-4 py-3 shrink-0"
        style={{ borderBottom: "1px solid #252A35" }}
      >
        <div className="flex flex-col gap-0.5">
          <span
            className="text-sm font-semibold text-[#E8ECF4]"
            style={{ fontFamily: "var(--font-dm-sans, sans-serif)" }}
          >
            Daily Intelligence
          </span>
          <span className="font-ticker text-[10px] text-[#6B7280]">{today}</span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Live indicator */}
          <div className="flex items-center gap-1.5">
            <div
              className={clsx(
                "w-1.5 h-1.5 rounded-full",
                isLive ? "bg-[#22C55E] animate-pulse" : "bg-[#3A4152]"
              )}
            />
            <span
              className={clsx(
                "font-ticker text-[10px]",
                isLive ? "text-[#22C55E]" : "text-[#6B7280]"
              )}
            >
              {loading ? "Loading" : isLive ? "Live" : "Offline"}
            </span>
          </div>

          <button
            onClick={refresh}
            disabled={loading}
            className="p-1.5 rounded hover:bg-[#181C23] text-[#6B7280] hover:text-[#8B9CB8] transition-colors"
            title="Refresh feed"
          >
            <RefreshCw size={12} className={clsx(loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* ── Feed stats row ── */}
      {cards.length > 0 && (
        <div
          className="flex items-center gap-4 px-4 py-2 shrink-0"
          style={{ borderBottom: "1px solid #1E2229" }}
        >
          <div className="flex items-center gap-1.5">
            <span className="font-ticker text-[10px] text-[#6B7280]">SIGNALS</span>
            <span className="font-ticker text-[10px] text-[#E8ECF4]">{cards.length}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-ticker text-[10px] text-[#6B7280]">CRITICAL</span>
            <span className="font-ticker text-[10px] text-[#FF4444]">
              {cards.filter((c) => c.signal_magnitude === "critical").length}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-ticker text-[10px] text-[#6B7280]">AFFECTED</span>
            <span className="font-ticker text-[10px] text-[#F59E0B]">
              {Array.from(
                new Set(cards.flatMap((c) => c.holdings_affected.map((h) => h.ticker)))
              ).length}
            </span>
          </div>
          <div className="flex-1" />
          <Wifi size={10} className="text-[#6B7280]" />
          <span className="font-ticker text-[10px] text-[#6B7280]">Portfolio:1</span>
        </div>
      )}

      {/* ── Feed cards ── */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
        {loading && cards.length === 0 ? (
          <div className="space-y-2.5">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : cards.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-2">
            <span className="font-ticker text-[11px] text-[#6B7280]">No signals today</span>
          </div>
        ) : (
          cards.map((card) => (
            <FeedCard
              key={card.article_id}
              card={card}
              isActive={activeCardId === card.article_id}
              onSeeInGraph={onSeeInGraph}
            />
          ))
        )}
      </div>
    </div>
  );
}
