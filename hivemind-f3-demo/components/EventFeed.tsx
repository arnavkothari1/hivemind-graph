"use client";

import { format, formatDistanceToNow } from "date-fns";
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  RefreshCw, Search, X, Zap, ChevronDown, ChevronRight, ArrowRight,
} from "lucide-react";
import { clsx } from "clsx";
import type { FeedCard as FeedCardType } from "@/lib/types";
import { useEventFeed } from "@/hooks/useEventFeed";
import { FeedCard } from "./FeedCard";

// ─── Portfolio configuration ───────────────────────────────────────────────────
// In production this comes from the portfolio endpoint.
// For the demo it mirrors the AI-Focused portfolio weights.

const PORTFOLIO_WEIGHTS: Record<string, number> = {
  NVDA: 0.35, AMD: 0.25, AVGO: 0.20, INTC: 0.10, SMCI: 0.10,
};

// ─── Types ────────────────────────────────────────────────────────────────────

type SeverityTier = "critical" | "high" | "watch" | "clear";
type FeedMode     = "event" | "holding";

interface Props {
  activeCardId: number | null;
  onSeeInGraph:  (card: FeedCardType) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function cardSeverity(card: FeedCardType): SeverityTier {
  if (card.signal_magnitude === "critical") return "critical";
  if (card.signal_magnitude === "major")    return "high";
  if (card.signal_magnitude === "moderate") return "watch";
  return "clear";
}

function severityColor(tier: SeverityTier): string {
  return tier === "critical" ? "#FF4444"
       : tier === "high"     ? "#F59E0B"
       : tier === "watch"    ? "#EAB308"
       :                       "#3A4152";
}

function severityLabel(tier: SeverityTier): string {
  return tier === "critical" ? "CRITICAL"
       : tier === "high"     ? "HIGH"
       : tier === "watch"    ? "WATCH"
       :                       "CLEAR";
}


function signalTypeShort(type: string): string {
  if (type.includes("SUPPLY")) return "SUPPLY CHAIN";
  if (type.includes("REG"))    return "REGULATORY";
  if (type.includes("FIN"))    return "FINANCIAL";
  if (type.includes("COMP"))   return "COMPETITIVE";
  return type.replace(/_/g, " ");
}

function signalTypeColor(type: string): string {
  if (type.includes("SUPPLY")) return "#FF4444";
  if (type.includes("REG"))    return "#F59E0B";
  if (type.includes("FIN"))    return "#00E5CC";
  if (type.includes("COMP"))   return "#A78BFA";
  return "#8B9CB8";
}

/** Health score 0–100. Lower = more structural pressure on the portfolio. */
function computeHealthScore(cards: FeedCardType[]): number {
  const holdingMax: Record<string, number> = {};
  for (const card of cards) {
    for (const h of card.holdings_affected) {
      holdingMax[h.ticker] = Math.max(holdingMax[h.ticker] ?? 0, h.signal_strength);
    }
  }
  let pressure = 0;
  Object.entries(holdingMax).forEach(([ticker, maxSig]) => {
    pressure += maxSig * (PORTFOLIO_WEIGHTS[ticker] ?? 0);
  });
  return Math.round(Math.max(0, Math.min(100, (1 - pressure) * 100)));
}

function scoreColor(score: number): string {
  if (score >= 80) return "#22C55E";
  if (score >= 60) return "#F59E0B";
  return "#FF4444";
}

/** Holding group: one entry per ticker that appears in any card */
interface HoldingGroup {
  ticker:          string;
  maxSignal:       number;
  totalPressure:   number;
  portfolioWeight: number;
  events:          Array<{ card: FeedCardType; signalStrength: number }>;
}

function buildHoldingGroups(cards: FeedCardType[]): HoldingGroup[] {
  const map = new Map<string, HoldingGroup>();
  for (const card of cards) {
    for (const h of card.holdings_affected) {
      if (!map.has(h.ticker)) {
        map.set(h.ticker, {
          ticker:          h.ticker,
          maxSignal:       0,
          totalPressure:   0,
          portfolioWeight: PORTFOLIO_WEIGHTS[h.ticker] ?? 0,
          events:          [],
        });
      }
      const g = map.get(h.ticker)!;
      g.maxSignal     = Math.max(g.maxSignal, h.signal_strength);
      g.totalPressure += h.signal_strength;
      g.events.push({ card, signalStrength: h.signal_strength });
    }
  }
  // Sort events within each group by signal strength descending
  map.forEach((g) => {
    g.events.sort((a: { card: FeedCardType; signalStrength: number }, b: { card: FeedCardType; signalStrength: number }) =>
      b.signalStrength - a.signalStrength
    );
  });
  const groups: HoldingGroup[] = [];
  map.forEach((g) => groups.push(g));
  return groups.sort((a: HoldingGroup, b: HoldingGroup) => b.maxSignal - a.maxSignal);
}

function matchesSearch(card: FeedCardType, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  if (card.holdings_affected.some((h) => h.ticker.toLowerCase().includes(q))) return true;
  if (card.signal_type.toLowerCase().includes(q)) return true;
  if (card.title.toLowerCase().includes(q)) return true;
  return false;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div
      className="rounded-md overflow-hidden shimmer"
      style={{ border: "1px solid #1E2229", minHeight: 100 }}
    >
      <div className="h-[3px] w-full" style={{ backgroundColor: "#252A35" }} />
      <div className="px-3.5 pt-3 pb-4 space-y-2.5">
        <div className="flex justify-between">
          <div className="h-2.5 w-24 rounded" style={{ backgroundColor: "#252A35" }} />
          <div className="h-2.5 w-20 rounded" style={{ backgroundColor: "#252A35" }} />
        </div>
        <div className="h-3.5 w-full rounded"  style={{ backgroundColor: "#1E2229" }} />
        <div className="h-3.5 w-3/4 rounded"   style={{ backgroundColor: "#1E2229" }} />
        <div className="flex gap-1.5 pt-1">
          <div className="h-5 w-16 rounded" style={{ backgroundColor: "#252A35" }} />
          <div className="h-5 w-12 rounded" style={{ backgroundColor: "#1E2229" }} />
        </div>
      </div>
    </div>
  );
}

// ── Portfolio Pulse strip ─────────────────────────────────────────────────────

interface PulseProps {
  cards:           FeedCardType[];
  severityFilter:  SeverityTier | null;
  onFilter:        (t: SeverityTier | null) => void;
}

function PortfolioPulse({ cards, severityFilter, onFilter }: PulseProps) {
  const score   = computeHealthScore(cards);
  const color   = scoreColor(score);
  const barPct  = score;

  const counts: Record<SeverityTier, number> = { critical: 0, high: 0, watch: 0, clear: 0 };
  for (const c of cards) counts[cardSeverity(c)]++;

  const tiers: SeverityTier[] = ["critical", "high", "watch", "clear"];

  return (
    <div
      className="shrink-0 px-4 py-2.5 space-y-2"
      style={{ borderBottom: "1px solid #1E2229", backgroundColor: "#0C0E12" }}
    >
      {/* Score row */}
      <div className="flex items-center gap-3">
        <span className="font-ticker text-[9px] text-[#3A4152] tracking-widest shrink-0">
          PORTFOLIO HEALTH
        </span>
        {/* Progress bar */}
        <div
          className="flex-1 h-[4px] rounded-full overflow-hidden"
          style={{ backgroundColor: "#1E2229" }}
        >
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${barPct}%`, backgroundColor: color }}
          />
        </div>
        <span
          data-testid="portfolio-pulse-score"
          className="font-ticker text-[13px] font-semibold tabular-nums shrink-0"
          style={{ color }}
        >
          {score}
          <span className="text-[9px] text-[#3A4152] font-normal"> /100</span>
        </span>
      </div>

      {/* Severity filter chips */}
      <div className="flex items-center gap-1.5">
        {tiers.map((tier) => {
          const active = severityFilter === tier;
          const col    = severityColor(tier);
          return (
            <button
              key={tier}
              data-testid={`severity-filter-${tier}`}
              onClick={() => onFilter(active ? null : tier)}
              className="flex items-center gap-1 px-1.5 py-[3px] rounded font-ticker text-[9px] transition-all duration-150"
              style={{
                backgroundColor: active ? `${col}22` : "transparent",
                color:           active ? col : "#6B7280",
                border:          `1px solid ${active ? `${col}55` : "#1E2229"}`,
              }}
            >
              <span style={{ color: col }}>{counts[tier]}</span>
              <span>{severityLabel(tier)}</span>
            </button>
          );
        })}
        {severityFilter && (
          <button
            onClick={() => onFilter(null)}
            className="ml-auto text-[#3A4152] hover:text-[#6B7280] transition-colors"
            title="Clear filter"
          >
            <X size={10} />
          </button>
        )}
      </div>
    </div>
  );
}

// ── Top Signal hero card ──────────────────────────────────────────────────────

interface TopSignalProps {
  card:        FeedCardType;
  isActive:    boolean;
  onSeeInGraph: (c: FeedCardType) => void;
}

function TopSignalCard({ card, isActive, onSeeInGraph }: TopSignalProps) {
  const topHoldings = card.holdings_affected.slice(0, 3);
  const isCritical  = card.signal_magnitude === "critical";
  const dirColor    = card.signal_direction === "POSITIVE" ? "#22C55E"
                    : card.signal_direction === "NEGATIVE" ? "#FF4444"
                    :                                        "#3A4152";
  const timeAgo = formatDistanceToNow(new Date(card.published_at), { addSuffix: true });

  return (
    <div
      className="rounded-md overflow-hidden shrink-0 mx-3 mb-2"
      style={{
        backgroundColor: isCritical ? "rgba(255,68,68,0.04)" : "#13161A",
        border:          `1px solid ${isCritical ? "rgba(255,68,68,0.2)" : "#1E2229"}`,
        borderTop:       `4px solid ${dirColor}`,
        boxShadow:       isCritical ? "0 0 20px rgba(255,68,68,0.08)" : "none",
        animation:       isCritical && !isActive ? "top-signal-pulse 3s ease-in-out infinite" : "none",
      }}
    >
      {/* Label row */}
      <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
        <div className="flex items-center gap-1.5">
          <Zap size={10} style={{ color: "#F59E0B" }} />
          <span className="font-ticker text-[9px] tracking-widest" style={{ color: "#F59E0B" }}>
            TOP SIGNAL
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-ticker text-[9px] text-[#6B7280]">{card.source}</span>
          <span className="font-ticker text-[9px] text-[#3A4152]">·</span>
          <span className="font-ticker text-[9px] text-[#6B7280]">{timeAgo}</span>
        </div>
      </div>

      {/* Headline */}
      <p
        className="px-3 text-[12px] font-semibold leading-snug text-[#E8ECF4] pb-2"
        style={{ fontFamily: "var(--font-dm-sans, sans-serif)" }}
      >
        {card.title}
      </p>

      {/* Holdings signal bars */}
      {topHoldings.length > 0 && (
        <div className="px-3 pb-2.5 space-y-1.5">
          {topHoldings.map((h) => {
            const { color: c } = { color: h.signal_strength > 0.8 ? "#FF4444" : h.signal_strength > 0.5 ? "#F59E0B" : "#EAB308" };
            return (
              <div key={h.ticker} className="flex items-center gap-2">
                <span className="font-ticker text-[10px] w-10 shrink-0" style={{ color: c }}>
                  {h.ticker}
                </span>
                <div className="flex-1 h-[3px] rounded-full" style={{ backgroundColor: "#1E2229" }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${h.signal_strength * 100}%`, backgroundColor: c }}
                  />
                </div>
                <span className="font-ticker text-[9px] text-[#6B7280] w-8 text-right tabular-nums">
                  {Math.round(h.signal_strength * 100)}%
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* CTA */}
      <div
        className="flex items-center justify-between px-3 py-2"
        style={{ borderTop: "1px solid #1E2229" }}
      >
        <span className="font-ticker text-[9px] text-[#3A4152]">
          {card.holdings_affected_count} holding{card.holdings_affected_count !== 1 ? "s" : ""} affected
        </span>
        {isActive ? (
          <span className="font-ticker text-[9px] text-[#3A4152]">Currently Viewing</span>
        ) : (
          <button
            onClick={() => onSeeInGraph(card)}
            className="flex items-center gap-1 font-ticker text-[10px] font-semibold transition-all duration-150"
            style={{ color: "#00E5CC" }}
          >
            See in Graph <ArrowRight size={10} />
          </button>
        )}
      </div>
    </div>
  );
}

// ── Severity group divider ─────────────────────────────────────────────────────

function GroupDivider({
  tier, count, collapsed, onToggle,
}: {
  tier: SeverityTier; count: number; collapsed: boolean; onToggle: () => void;
}) {
  const color = severityColor(tier);
  const label = severityLabel(tier);
  const isAuto = tier === "watch" || tier === "clear";

  return (
    <div className="flex items-center gap-2 px-1 py-1">
      <div className="h-px flex-1" style={{ backgroundColor: `${color}33` }} />
      <button
        onClick={onToggle}
        className="flex items-center gap-1.5 font-ticker text-[8px] tracking-widest transition-colors hover:opacity-80"
        style={{ color: isAuto ? "#3A4152" : color }}
      >
        <span style={{ color }}>{label}</span>
        <span className="text-[#3A4152]">{count}</span>
        {isAuto && (collapsed ? <ChevronRight size={8} /> : <ChevronDown size={8} />)}
      </button>
      <div className="h-px flex-1" style={{ backgroundColor: `${color}33` }} />
    </div>
  );
}

// ── BY HOLDING — sub-row for a single event within a holding section ───────────

function EventSubRow({
  card, signalStrength, isActive, onSeeInGraph,
}: {
  card: FeedCardType; signalStrength: number; isActive: boolean; onSeeInGraph: (c: FeedCardType) => void;
}) {
  const typeColor = signalTypeColor(card.signal_type);
  const strColor  = signalStrength > 0.8 ? "#FF4444" : signalStrength > 0.5 ? "#F59E0B" : "#EAB308";

  return (
    <div
      className="flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors"
      style={{ backgroundColor: "#0F1218" }}
    >
      <ChevronRight size={8} className="text-[#3A4152] shrink-0" />
      <p className="font-sans text-[11px] text-[#8B9CB8] flex-1 leading-snug line-clamp-1 min-w-0">
        {card.title}
      </p>
      <span
        className="font-ticker text-[8px] shrink-0 px-1 py-0.5 rounded"
        style={{ color: typeColor, backgroundColor: `${typeColor}15`, border: `1px solid ${typeColor}30` }}
      >
        {signalTypeShort(card.signal_type)}
      </span>
      <span
        className="font-ticker text-[9px] tabular-nums shrink-0 w-8 text-right font-semibold"
        style={{ color: strColor }}
      >
        {signalStrength.toFixed(2)}
      </span>
      {isActive ? (
        <span className="font-ticker text-[8px] text-[#3A4152] shrink-0">Viewing</span>
      ) : (
        <button
          onClick={() => onSeeInGraph(card)}
          className="shrink-0 font-ticker text-[8px] transition-colors"
          style={{ color: "#00E5CC" }}
          title="See in Graph"
        >
          <ArrowRight size={10} />
        </button>
      )}
    </div>
  );
}

// ── BY HOLDING — one section per holding ─────────────────────────────────────

function HoldingSection({
  group, isExpanded, onToggle, activeCardId, onSeeInGraph,
}: {
  group: HoldingGroup;
  isExpanded: boolean;
  onToggle: () => void;
  activeCardId: number | null;
  onSeeInGraph: (c: FeedCardType) => void;
}) {
  const w   = group.portfolioWeight;
  const pct = Math.round(group.maxSignal * 100);
  const strColor = group.maxSignal > 0.8 ? "#FF4444" : group.maxSignal > 0.5 ? "#F59E0B" : "#EAB308";

  return (
    <div
      className="rounded-md overflow-hidden"
      style={{ backgroundColor: "#13161A", border: "1px solid #1E2229" }}
    >
      {/* Section header */}
      <button
        className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-[#181C23] transition-colors"
        onClick={onToggle}
      >
        {isExpanded
          ? <ChevronDown size={10} className="text-[#6B7280] shrink-0" />
          : <ChevronRight size={10} className="text-[#6B7280] shrink-0" />
        }
        {/* Ticker */}
        <span
          className="font-ticker text-[11px] font-semibold shrink-0 w-10 text-left"
          style={{ color: strColor }}
        >
          {group.ticker}
        </span>
        {/* Signal pressure bar */}
        <div className="flex-1 h-[3px] rounded-full overflow-hidden" style={{ backgroundColor: "#1E2229" }}>
          <div
            className="h-full rounded-full"
            style={{ width: `${pct}%`, backgroundColor: strColor }}
          />
        </div>
        {/* Weight chip */}
        {w > 0 && (
          <span className="font-ticker text-[9px] text-[#3A4152] shrink-0">
            {Math.round(w * 100)}%
          </span>
        )}
        {/* Event count */}
        <span className="font-ticker text-[9px] text-[#6B7280] shrink-0">
          {group.events.length} event{group.events.length !== 1 ? "s" : ""}
        </span>
      </button>

      {/* Expanded rows */}
      {isExpanded && (
        <div
          className="border-t space-y-px px-1 py-1"
          style={{ borderColor: "#1E2229" }}
        >
          {group.events.map(({ card, signalStrength }) => (
            <EventSubRow
              key={card.article_id}
              card={card}
              signalStrength={signalStrength}
              isActive={activeCardId === card.article_id}
              onSeeInGraph={onSeeInGraph}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main EventFeed component ─────────────────────────────────────────────────

const COLLAPSED_KEY = "hivemind_collapsed_sections";

export function EventFeed({ activeCardId, onSeeInGraph }: Props) {
  const { cards, loading, refresh } = useEventFeed(1);

  const today  = format(new Date(), "MMM dd, yyyy");
  const isLive = !loading && cards.length > 0;

  // ── UI state ────────────────────────────────────────────────────────────────
  const [feedMode,        setFeedMode]        = useState<FeedMode>("event");
  const [severityFilter,  setSeverityFilter]  = useState<SeverityTier | null>(null);
  const [searchQuery,     setSearchQuery]     = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // Collapsed state: persisted in localStorage
  // Keys: "watch", "clear", or holding ticker (holding mode)
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(COLLAPSED_KEY);
      return saved ? new Set(JSON.parse(saved) as string[]) : new Set(["watch", "clear"]);
    } catch {
      return new Set(["watch", "clear"]);
    }
  });

  const toggleSection = useCallback((key: string) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else                next.add(key);
      try {
        const arr: string[] = [];
        next.forEach((v) => arr.push(v));
        localStorage.setItem(COLLAPSED_KEY, JSON.stringify(arr));
      } catch {}
      return next;
    });
  }, []);

  // Collapsed state for holding sections (holding mode)
  const [expandedHoldings, setExpandedHoldings] = useState<Set<string>>(new Set());
  const toggleHolding = useCallback((ticker: string) => {
    setExpandedHoldings((prev) => {
      const next = new Set(prev);
      if (next.has(ticker)) next.delete(ticker);
      else                   next.add(ticker);
      return next;
    });
  }, []);

  // ── Cmd+K search focus ───────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // ── Derived data ─────────────────────────────────────────────────────────────
  const filteredCards = useMemo(() => {
    let out = cards;
    if (severityFilter) out = out.filter((c) => cardSeverity(c) === severityFilter);
    if (searchQuery)     out = out.filter((c) => matchesSearch(c, searchQuery));
    return out;
  }, [cards, severityFilter, searchQuery]);

  // Top signal = highest feed_score card from the unfiltered set
  const topSignalCard = useMemo(() => {
    if (cards.length === 0) return null;
    return [...cards].sort((a, b) => b.feed_score - a.feed_score)[0];
  }, [cards]);

  // Grouped by severity for BY EVENT mode
  const grouped = useMemo(() => {
    const g: Record<SeverityTier, FeedCardType[]> = { critical: [], high: [], watch: [], clear: [] };
    for (const c of filteredCards) g[cardSeverity(c)].push(c);
    return g;
  }, [filteredCards]);

  // Holding groups for BY HOLDING mode
  const holdingGroups = useMemo(() => buildHoldingGroups(filteredCards), [filteredCards]);

  // Holdings with no events (only in unfiltered dataset, compared to portfolio)
  const allAffectedTickers = useMemo(
    () => new Set(cards.flatMap((c) => c.holdings_affected.map((h) => h.ticker))),
    [cards]
  );
  const clearHoldings = Object.keys(PORTFOLIO_WEIGHTS).filter(
    (t) => !allAffectedTickers.has(t)  // Set.has() is fine; only for..of on Set is the issue
  );

  // ── Render ───────────────────────────────────────────────────────────────────

  const renderEventMode = () => {
    const tiers: SeverityTier[] = ["critical", "high", "watch", "clear"];
    return (
      <div className="space-y-1">
        {tiers.map((tier) => {
          const tierCards = grouped[tier];
          if (tierCards.length === 0) return null;
          const isCollapsible = tier === "watch" || tier === "clear";
          const isCollapsed   = isCollapsible && collapsedSections.has(tier);

          return (
            <div key={tier}>
              <GroupDivider
                tier={tier}
                count={tierCards.length}
                collapsed={isCollapsed}
                onToggle={() => isCollapsible ? toggleSection(tier) : undefined}
              />
              {!isCollapsed && (
                <div className="space-y-2">
                  {tierCards.map((card) => (
                    <FeedCard
                      key={card.article_id}
                      card={card}
                      isActive={activeCardId === card.article_id}
                      onSeeInGraph={onSeeInGraph}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderHoldingMode = () => (
    <div className="space-y-1.5">
      {holdingGroups.map((group) => (
        <HoldingSection
          key={group.ticker}
          group={group}
          isExpanded={expandedHoldings.has(group.ticker)}
          onToggle={() => toggleHolding(group.ticker)}
          activeCardId={activeCardId}
          onSeeInGraph={onSeeInGraph}
        />
      ))}

      {/* Clear holdings (no active signals) */}
      {clearHoldings.length > 0 && (
        <div>
          <button
            className="w-full flex items-center gap-2 py-1.5 px-1"
            onClick={() => toggleSection("holding-clear")}
          >
            <div className="h-px flex-1" style={{ backgroundColor: "#1E2229" }} />
            <span className="font-ticker text-[8px] text-[#3A4152] whitespace-nowrap">
              {clearHoldings.length} holding{clearHoldings.length !== 1 ? "s" : ""} with no active signals
            </span>
            {collapsedSections.has("holding-clear")
              ? <ChevronRight size={8} className="text-[#3A4152]" />
              : <ChevronDown  size={8} className="text-[#3A4152]" />
            }
            <div className="h-px flex-1" style={{ backgroundColor: "#1E2229" }} />
          </button>

          {!collapsedSections.has("holding-clear") && (
            <div className="space-y-1 mt-1">
              {clearHoldings.map((ticker) => (
                <div
                  key={ticker}
                  className="flex items-center gap-2 px-3 py-2 rounded"
                  style={{ backgroundColor: "#0F1218", border: "1px solid #1A1F26" }}
                >
                  <span className="font-ticker text-[10px] text-[#3A4152] w-10">{ticker}</span>
                  <span className="font-ticker text-[9px] text-[#3A4152] flex-1">No signals today</span>
                  <span className="text-[#22C55E] text-[10px]">✓</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div
      className="flex flex-col h-full"
      style={{ backgroundColor: "#0F1218", borderRight: "1px solid #252A35" }}
    >
      {/* ── Panel header ── */}
      <div
        className="flex items-center justify-between px-4 py-2.5 shrink-0"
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

        <div className="flex items-center gap-2">
          {/* Live indicator */}
          <div className="flex items-center gap-1">
            <div
              className={clsx(
                "w-1.5 h-1.5 rounded-full",
                isLive ? "bg-[#22C55E] animate-pulse" : "bg-[#3A4152]"
              )}
            />
            <span className={clsx("font-ticker text-[10px]", isLive ? "text-[#22C55E]" : "text-[#6B7280]")}>
              {loading ? "Loading" : isLive ? "Live" : "Offline"}
            </span>
          </div>
          <button
            onClick={refresh}
            disabled={loading}
            className="p-1 rounded hover:bg-[#181C23] text-[#6B7280] hover:text-[#8B9CB8] transition-colors"
            title="Refresh feed"
          >
            <RefreshCw size={11} className={clsx(loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* ── Portfolio Pulse (sticky) ── */}
      {cards.length > 0 && (
        <PortfolioPulse
          cards={cards}
          severityFilter={severityFilter}
          onFilter={setSeverityFilter}
        />
      )}

      {/* ── Search + mode toggle bar ── */}
      {cards.length > 0 && (
        <div
          className="flex items-center gap-2 px-3 py-2 shrink-0"
          style={{ borderBottom: "1px solid #1E2229" }}
        >
          {/* Search */}
          <div
            className="flex items-center gap-1.5 flex-1 px-2 py-1 rounded"
            style={{ backgroundColor: "#0C0E12", border: "1px solid #1E2229" }}
          >
            <Search size={10} className="text-[#3A4152] shrink-0" />
            <input
              ref={searchRef}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticker or signal type… ⌘K"
              className="flex-1 bg-transparent font-ticker text-[10px] text-[#E8ECF4] placeholder-[#3A4152] outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="text-[#3A4152] hover:text-[#6B7280]">
                <X size={10} />
              </button>
            )}
          </div>

          {/* BY EVENT / BY HOLDING toggle */}
          <div
            className="flex shrink-0 rounded overflow-hidden"
            style={{ border: "1px solid #1E2229" }}
          >
            {(["event", "holding"] as FeedMode[]).map((mode) => (
              <button
                key={mode}
                data-testid={mode === "event" ? "feed-mode-toggle" : undefined}
                onClick={() => setFeedMode(mode)}
                className="font-ticker text-[8px] px-2 py-1 transition-all duration-150"
                style={{
                  backgroundColor: feedMode === mode ? "#1E2229" : "transparent",
                  color:           feedMode === mode ? "#E8ECF4" : "#3A4152",
                }}
              >
                {mode === "event" ? "BY EVENT" : "BY HOLDING"}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Top Signal hero (only in BY EVENT mode when no search/filter active) ── */}
      {topSignalCard && feedMode === "event" && !severityFilter && !searchQuery && (
        <div
          className="shrink-0 pt-3"
          style={{ borderBottom: "1px solid #1E2229" }}
        >
          <div className="px-3 pb-1">
            <span className="font-ticker text-[8px] text-[#3A4152] tracking-widest">TOP SIGNAL</span>
          </div>
          <TopSignalCard
            card={topSignalCard}
            isActive={activeCardId === topSignalCard.article_id}
            onSeeInGraph={onSeeInGraph}
          />
        </div>
      )}

      {/* ── Card list ── */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {loading && cards.length === 0 ? (
          <div className="space-y-2.5">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : filteredCards.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <span className="font-ticker text-[11px] text-[#6B7280]">
              {searchQuery ? `No results for "${searchQuery}"` : "No signals matching filter"}
            </span>
            {(searchQuery || severityFilter) && (
              <button
                className="font-ticker text-[9px] text-[#3A4152] hover:text-[#6B7280] underline"
                onClick={() => { setSearchQuery(""); setSeverityFilter(null); }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : feedMode === "event" ? (
          renderEventMode()
        ) : (
          renderHoldingMode()
        )}
      </div>
    </div>
  );
}
