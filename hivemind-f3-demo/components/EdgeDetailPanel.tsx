"use client";

import { X, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import type { GraphNode, GraphEdge } from "@/lib/types";

interface Props {
  node: GraphNode | null;
  edges: GraphEdge[];
  onClose: () => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const EDGE_LABELS: Record<string, string> = {
  SUPPLIED_BY:   "Supplies To",
  SUPPLIES_TO:   "Supplied By",
  COMPETES_WITH: "Competes With",
  PARTNER_JV:    "Partner / JV",
  SUBSIDIARY_OF: "Subsidiary Of",
};

const EDGE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  SUPPLIED_BY:   { bg: "rgba(99,102,241,0.12)",  text: "#818CF8", border: "rgba(99,102,241,0.3)"  },
  SUPPLIES_TO:   { bg: "rgba(139,92,246,0.12)",  text: "#A78BFA", border: "rgba(139,92,246,0.3)"  },
  COMPETES_WITH: { bg: "rgba(236,72,153,0.12)",  text: "#F472B6", border: "rgba(236,72,153,0.3)"  },
  PARTNER_JV:    { bg: "rgba(34,197,94,0.12)",   text: "#4ADE80", border: "rgba(34,197,94,0.3)"   },
  SUBSIDIARY_OF: { bg: "rgba(6,182,212,0.12)",   text: "#22D3EE", border: "rgba(6,182,212,0.3)"   },
};

const COST_COLORS: Record<string, string> = {
  prohibitive: "#FF4444",
  high:        "#F97316",
  moderate:    "#F59E0B",
  low:         "#22C55E",
};

const SIG_COLORS: Record<string, string> = {
  critical:  "#FF4444",
  important: "#F59E0B",
  notable:   "#8B9CB8",
};

function EdgeTypeBadge({ type }: { type: string }) {
  const c = EDGE_COLORS[type] ?? EDGE_COLORS.PARTNER_JV;
  return (
    <span
      className="font-ticker text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-sm leading-none"
      style={{ backgroundColor: c.bg, color: c.text, border: `1px solid ${c.border}` }}
    >
      {EDGE_LABELS[type] ?? type}
    </span>
  );
}

function SwitchingCostPill({ cost }: { cost?: string }) {
  if (!cost) return null;
  const color = COST_COLORS[cost] ?? "#8B9CB8";
  return (
    <span
      className="font-ticker text-[9px] px-1.5 py-0.5 rounded-sm"
      style={{ color, backgroundColor: `${color}15`, border: `1px solid ${color}30` }}
    >
      {cost}
    </span>
  );
}

function getEdgeNodeIds(e: GraphEdge): { srcId: string; tgtId: string } {
  const srcId = typeof e.source === "string" ? e.source : (e.source as GraphNode).id;
  const tgtId = typeof e.target === "string" ? e.target : (e.target as GraphNode).id;
  return { srcId, tgtId };
}

function getEdgeNodeLabels(e: GraphEdge): { srcLabel: string; tgtLabel: string } {
  const srcLabel =
    typeof e.source === "string"
      ? e.source
      : (e.source as GraphNode).label ?? (e.source as GraphNode).id;
  const tgtLabel =
    typeof e.target === "string"
      ? e.target
      : (e.target as GraphNode).label ?? (e.target as GraphNode).id;
  return { srcLabel, tgtLabel };
}

// ─── Edge card ────────────────────────────────────────────────────────────────

function EdgeCard({ edge, selectedNodeId }: { edge: GraphEdge; selectedNodeId: string }) {
  const { srcLabel, tgtLabel } = getEdgeNodeLabels(edge);
  const { srcId } = getEdgeNodeIds(edge);
  const isSource = srcId === selectedNodeId;

  const depPct = edge.revenue_dependency_pct;
  const dep = isSource
    ? depPct?.source_to_target
    : depPct?.target_to_source;

  return (
    <div
      className="rounded-md p-3 space-y-2"
      style={{ backgroundColor: "#13161A", border: "1px solid #252A35" }}
    >
      {/* From → To */}
      <div className="flex items-center gap-1.5 font-ticker text-xs">
        <span
          className={clsx(
            "px-1.5 py-0.5 rounded-sm text-[11px] font-semibold",
            srcId === selectedNodeId ? "text-[#E8ECF4]" : "text-[#8B9CB8]"
          )}
          style={{
            backgroundColor:
              srcId === selectedNodeId ? "rgba(255,255,255,0.06)" : "rgba(139,156,184,0.08)",
          }}
        >
          {srcLabel}
        </span>
        <ArrowRight size={10} className="text-[#3A4152] shrink-0" />
        <span
          className={clsx(
            "px-1.5 py-0.5 rounded-sm text-[11px] font-semibold",
            srcId !== selectedNodeId ? "text-[#E8ECF4]" : "text-[#8B9CB8]"
          )}
          style={{
            backgroundColor:
              srcId !== selectedNodeId ? "rgba(255,255,255,0.06)" : "rgba(139,156,184,0.08)",
          }}
        >
          {tgtLabel}
        </span>
      </div>

      {/* Type + significance */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <EdgeTypeBadge type={edge.type} />
        <span
          className="font-ticker text-[9px] px-1.5 py-0.5 rounded-sm"
          style={{
            color: SIG_COLORS[edge.significance] ?? "#8B9CB8",
            backgroundColor: `${SIG_COLORS[edge.significance] ?? "#8B9CB8"}15`,
          }}
        >
          {edge.significance}
        </span>
        {edge.single_source && (
          <span
            className="font-ticker text-[9px] px-1.5 py-0.5 rounded-sm"
            style={{ color: "#FF4444", backgroundColor: "rgba(255,68,68,0.1)" }}
          >
            single source
          </span>
        )}
      </div>

      {/* Dependency % */}
      {dep && (
        <div className="flex items-center justify-between">
          <span className="font-ticker text-[10px] text-[#6B7280]">Revenue dep.</span>
          <span className="font-ticker text-[10px] text-[#E8ECF4]">
            {dep.min}–{dep.max}%
          </span>
        </div>
      )}

      {/* Switching cost */}
      {edge.switching_cost && (
        <div className="flex items-center justify-between">
          <span className="font-ticker text-[10px] text-[#6B7280]">Switching cost</span>
          <SwitchingCostPill cost={edge.switching_cost} />
        </div>
      )}

      {/* Components */}
      {edge.components_or_services && (
        <p className="font-ticker text-[10px] text-[#6B7280] leading-relaxed line-clamp-2">
          {edge.components_or_services}
        </p>
      )}

      {/* Cascade indicator */}
      {edge.isCascadePath && (
        <div className="flex items-center gap-1.5 pt-0.5">
          <div className="w-1.5 h-1.5 rounded-full bg-[#FF4444] animate-pulse" />
          <span className="font-ticker text-[9px] text-[#FF4444]">
            CASCADE PATH · {Math.round((edge.cascadeSignalStrength ?? 0) * 100)}% signal
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Main panel ───────────────────────────────────────────────────────────────

export function EdgeDetailPanel({ node, edges, onClose }: Props) {
  const nodeEdges = node
    ? edges.filter((e) => {
        const { srcId, tgtId } = getEdgeNodeIds(e);
        return srcId === node.id || tgtId === node.id;
      })
    : [];

  return (
    <AnimatePresence>
      {node && (
        <motion.div
          key={node.id}
          initial={{ x: "100%", opacity: 0 }}
          animate={{ x: 0,      opacity: 1 }}
          exit={{   x: "100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 340, damping: 34 }}
          className="absolute top-0 right-0 h-full flex flex-col z-20 shadow-2xl"
          style={{
            width: 280,
            backgroundColor: "#0F1218",
            borderLeft: "1px solid #252A35",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-3.5 py-3 shrink-0"
            style={{ borderBottom: "1px solid #252A35" }}
          >
            <div className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-sm"
                style={{
                  backgroundColor: node.isEventSource
                    ? "#FF4444"
                    : node.portfolio
                    ? "#00E5CC"
                    : "#3A4152",
                }}
              />
              <span className="font-ticker text-sm font-semibold text-[#E8ECF4]">
                {node.label}
              </span>
              {node.name && (
                <span className="text-[11px] text-[#6B7280] truncate max-w-[100px]">
                  {node.name}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded text-[#6B7280] hover:text-[#8B9CB8] hover:bg-[#181C23] transition-colors"
            >
              <X size={13} />
            </button>
          </div>

          {/* Node meta */}
          <div
            className="px-3.5 py-2.5 shrink-0 space-y-1.5"
            style={{ borderBottom: "1px solid #1E2229" }}
          >
            {node.sector && (
              <div className="flex items-center justify-between">
                <span className="font-ticker text-[10px] text-[#6B7280]">Sector</span>
                <span className="font-ticker text-[10px] text-[#8B9CB8]">{node.sector}</span>
              </div>
            )}
            {node.portfolio && node.weight !== undefined && (
              <div className="flex items-center justify-between">
                <span className="font-ticker text-[10px] text-[#6B7280]">Portfolio weight</span>
                <span className="font-ticker text-[10px] text-[#00E5CC]">
                  {Math.round(node.weight * 100)}%
                </span>
              </div>
            )}
            {node.isCascadeTarget && node.cascadeSignalStrength !== undefined && (
              <div className="flex items-center justify-between">
                <span className="font-ticker text-[10px] text-[#6B7280]">Cascade signal</span>
                <span className="font-ticker text-[10px] text-[#FF4444]">
                  {Math.round(node.cascadeSignalStrength * 100)}%
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="font-ticker text-[10px] text-[#6B7280]">Connections</span>
              <span className="font-ticker text-[10px] text-[#E8ECF4]">{nodeEdges.length}</span>
            </div>
          </div>

          {/* Edges list */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
            {nodeEdges.length === 0 ? (
              <p className="font-ticker text-[10px] text-[#6B7280] text-center mt-8">
                No edges in subgraph
              </p>
            ) : (
              nodeEdges.map((e, i) => (
                <EdgeCard key={i} edge={e} selectedNodeId={node.id} />
              ))
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
