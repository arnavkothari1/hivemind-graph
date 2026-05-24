import type { FeedCard, GraphNode, GraphEdge } from "./types";

// ─── Shared nodes ──────────────────────────────────────────────────────────

const TSM_NODE: GraphNode = {
  id: "TSM", label: "TSM", name: "Taiwan Semiconductor Manufacturing",
  type: "company", sector: "Technology", industry: "Semiconductors",
  portfolio: false, article_entity: true, isEventSource: true,
};
const NVDA_NODE: GraphNode = {
  id: "NVDA", label: "NVDA", name: "NVIDIA Corporation",
  type: "company", sector: "Technology", industry: "Semiconductors",
  portfolio: true, weight: 0.35, article_entity: false,
  isCascadeTarget: true, cascadeSignalStrength: 0.975,
};
const AMD_NODE: GraphNode = {
  id: "AMD", label: "AMD", name: "Advanced Micro Devices",
  type: "company", sector: "Technology", industry: "Semiconductors",
  portfolio: true, weight: 0.25, article_entity: false,
  isCascadeTarget: true, cascadeSignalStrength: 0.875,
};
const AVGO_NODE: GraphNode = {
  id: "AVGO", label: "AVGO", name: "Broadcom Inc.",
  type: "company", sector: "Technology", industry: "Semiconductors",
  portfolio: true, weight: 0.20, article_entity: false,
  isCascadeTarget: true, cascadeSignalStrength: 0.7,
};
const INTC_NODE: GraphNode = {
  id: "INTC", label: "INTC", name: "Intel Corporation",
  type: "company", sector: "Technology", industry: "Semiconductors",
  portfolio: true, weight: 0.10, article_entity: false,
  isCascadeTarget: true, cascadeSignalStrength: 0.46,
};
const SMCI_NODE: GraphNode = {
  id: "SMCI", label: "SMCI", name: "Super Micro Computer",
  type: "company", sector: "Technology", industry: "Computer Hardware",
  portfolio: true, weight: 0.10, article_entity: false,
};
const QCOM_NODE: GraphNode = {
  id: "QCOM", label: "QCOM", name: "Qualcomm Incorporated",
  type: "company", sector: "Technology", industry: "Semiconductors",
  portfolio: false,
};
const NXPI_NODE: GraphNode = {
  id: "NXPI", label: "NXPI", name: "NXP Semiconductors",
  type: "company", sector: "Technology", industry: "Semiconductors",
  portfolio: false,
};
const ARM_NODE: GraphNode = {
  id: "ARM", label: "ARM", name: "Arm Holdings",
  type: "company", sector: "Technology", industry: "Semiconductor IP",
  portfolio: false,
};

// ─── TSMC event subgraph edges ─────────────────────────────────────────────

const TSM_EDGES: GraphEdge[] = [
  {
    source: "TSM", target: "NVDA",
    type: "SUPPLIED_BY", significance: "critical",
    switching_cost: "prohibitive", single_source: true,
    revenue_dependency_pct: { source_to_target: { min: 95, max: 100 } },
    components_or_services: "CoWoS advanced packaging, 4nm/3nm GPU dies",
    affected_segments: ["Data Center", "AI Accelerators"],
    isCascadePath: true, cascadeSignalStrength: 0.975,
  },
  {
    source: "TSM", target: "AMD",
    type: "SUPPLIED_BY", significance: "critical",
    switching_cost: "prohibitive", single_source: true,
    revenue_dependency_pct: { source_to_target: { min: 80, max: 90 } },
    components_or_services: "5nm/4nm CPU & GPU dies",
    affected_segments: ["Client", "Data Center"],
    isCascadePath: true, cascadeSignalStrength: 0.875,
  },
  {
    source: "TSM", target: "AVGO",
    type: "SUPPLIED_BY", significance: "important",
    switching_cost: "high",
    revenue_dependency_pct: { source_to_target: { min: 60, max: 75 } },
    components_or_services: "Custom ASIC networking chips",
    affected_segments: ["Networking", "Custom Silicon"],
    isCascadePath: true, cascadeSignalStrength: 0.7,
  },
  {
    source: "TSM", target: "INTC",
    type: "PARTNER_JV", significance: "notable",
    components_or_services: "Foundry partnership, advanced packaging",
    affected_segments: ["Foundry"],
    isCascadePath: true, cascadeSignalStrength: 0.46,
  },
  {
    source: "TSM", target: "QCOM",
    type: "SUPPLIED_BY", significance: "critical",
    switching_cost: "prohibitive", single_source: true,
    components_or_services: "Snapdragon dies",
    affected_segments: ["Mobile"],
  },
  {
    source: "TSM", target: "NXPI",
    type: "SUPPLIED_BY", significance: "important",
    switching_cost: "moderate",
    components_or_services: "Automotive MCUs",
    affected_segments: ["Automotive"],
  },
  {
    source: "NVDA", target: "SMCI",
    type: "SUPPLIES_TO", significance: "critical",
    components_or_services: "H100/H200 GPU modules",
    affected_segments: ["AI Servers"],
  },
  {
    source: "AMD", target: "INTC",
    type: "COMPETES_WITH", significance: "important",
    affected_segments: ["x86 CPU Market"],
  },
  {
    source: "ARM", target: "NVDA",
    type: "SUPPLIES_TO", significance: "important",
    components_or_services: "CPU IP cores",
    affected_segments: ["Grace CPU"],
  },
];

// ─── SMCI event subgraph ───────────────────────────────────────────────────

const SMCI_EVENT_NODES: GraphNode[] = [
  // Event source
  { ...SMCI_NODE, article_entity: true, isEventSource: true, isCascadeTarget: false, cascadeSignalStrength: undefined },
  // Direct cascade hit (SMCI IS the portfolio holding, so signal_strength = 0.95, hop 0)
  // NVDA is indirect: SMCI is NVDA's largest server customer → regulatory disruption risks NVDA revenue
  { ...NVDA_NODE, isCascadeTarget: true, cascadeSignalStrength: 0.63 },
  { ...AMD_NODE,  isCascadeTarget: false, cascadeSignalStrength: undefined },
  { ...INTC_NODE, isCascadeTarget: false, cascadeSignalStrength: undefined },
  // Non-portfolio nodes: server OEM competitors / customers
  { id: "DELL",  label: "DELL",  name: "Dell Technologies",     type: "company", sector: "Technology", industry: "IT Hardware", portfolio: false },
  { id: "HPE",   label: "HPE",   name: "Hewlett Packard Enterprise", type: "company", sector: "Technology", industry: "IT Hardware", portfolio: false },
  { id: "GOOG",  label: "GOOG",  name: "Alphabet Inc.",          type: "company", sector: "Technology", industry: "Internet", portfolio: false },
];

const SMCI_EVENT_EDGES: GraphEdge[] = [
  // NVDA supplies GPUs to SMCI — this edge is the cascade path
  // When SMCI is disrupted, NVDA loses ~9% revenue exposure
  {
    source: "NVDA", target: "SMCI",
    type: "SUPPLIES_TO", significance: "critical",
    components_or_services: "H100/H200/B200 GPU allocations — DGX/HGX AI server systems",
    affected_segments: ["AI Servers", "Cloud Infrastructure"],
    revenue_dependency_pct: { source_to_target: { min: 7, max: 11 } },
    isCascadePath: true, cascadeSignalStrength: 0.63,
  },
  // SMCI competes with Dell and HPE in AI server market
  {
    source: "SMCI", target: "DELL",
    type: "COMPETES_WITH", significance: "important",
    affected_segments: ["AI Server Market"],
  },
  {
    source: "SMCI", target: "HPE",
    type: "COMPETES_WITH", significance: "important",
    affected_segments: ["Enterprise AI Servers"],
  },
  // GOOG is a large SMCI customer for AI compute infrastructure
  {
    source: "SMCI", target: "GOOG",
    type: "SUPPLIES_TO", significance: "notable",
    components_or_services: "Custom AI server racks",
    affected_segments: ["Hyperscale AI"],
  },
  // AMD also supplies CPUs to SMCI (non-cascade)
  {
    source: "AMD", target: "SMCI",
    type: "SUPPLIES_TO", significance: "important",
    components_or_services: "EPYC server CPUs",
  },
  // INTC competes with AMD/NVDA in server silicon
  {
    source: "INTC", target: "AMD",
    type: "COMPETES_WITH", significance: "important",
    affected_segments: ["Server CPU"],
  },
];

// ─── Mock feed cards ───────────────────────────────────────────────────────

export const MOCK_FEED: FeedCard[] = [
  {
    article_id: 1001,
    title: "TSMC reports 3-week production delay at Fab 18 — capacity reduction expected through Q3",
    source: "Bloomberg",
    published_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    url: "https://bloomberg.com",
    signal_type: "SUPPLY_CHAIN",
    signal_direction: "NEGATIVE",
    signal_magnitude: "critical",
    evidence: "TSMC confirmed via official filing that CoWoS advanced packaging capacity at Fab 18 will be reduced by ~30% for 3 weeks due to equipment maintenance. This directly impacts AI chip packaging for hyperscale customers.",
    feed_score: 0.97,
    severity: "critical",
    holdings_affected_count: 4,
    holdings_affected: [
      {
        ticker: "NVDA", name: "NVIDIA", signal_strength: 0.975, hop: 1,
        edge_detail: [{
          from: "TSM", to: "NVDA", relationship_type: "SUPPLIED_BY",
          significance: "critical", components_or_services: "CoWoS packaging, 4nm dies",
          switching_cost: "prohibitive", single_source: true,
        }],
      },
      {
        ticker: "AMD", name: "Advanced Micro Devices", signal_strength: 0.875, hop: 1,
        edge_detail: [{
          from: "TSM", to: "AMD", relationship_type: "SUPPLIED_BY",
          significance: "critical", components_or_services: "5nm CPU/GPU dies",
          switching_cost: "prohibitive", single_source: true,
        }],
      },
      {
        ticker: "AVGO", name: "Broadcom", signal_strength: 0.7, hop: 1,
        edge_detail: [{
          from: "TSM", to: "AVGO", relationship_type: "SUPPLIED_BY",
          significance: "important", components_or_services: "Custom ASIC chips",
          switching_cost: "high",
        }],
      },
      {
        ticker: "INTC", name: "Intel", signal_strength: 0.46, hop: 1,
        edge_detail: [{
          from: "TSM", to: "INTC", relationship_type: "PARTNER_JV",
          significance: "notable", components_or_services: "Foundry partnership",
        }],
      },
    ],
    cascade_summary: {
      sources: ["TSM"],
      total_affected: 313,
      portfolio_hits: [
        { ticker: "NVDA", name: "NVIDIA", signal_strength: 0.975, hop: 1, edge_detail: [] },
        { ticker: "AMD",  name: "AMD",    signal_strength: 0.875, hop: 1, edge_detail: [] },
        { ticker: "AVGO", name: "Broadcom", signal_strength: 0.7, hop: 1, edge_detail: [] },
        { ticker: "INTC", name: "Intel",  signal_strength: 0.46, hop: 1, edge_detail: [] },
      ],
    },
    subgraph: {
      nodes: [TSM_NODE, NVDA_NODE, AMD_NODE, AVGO_NODE, INTC_NODE, SMCI_NODE, QCOM_NODE, NXPI_NODE, ARM_NODE],
      edges: TSM_EDGES,
      node_count: 9,
      edge_count: TSM_EDGES.length,
    },
  },
  {
    article_id: 1002,
    title: "Supermicro co-founder charged with conspiracy to smuggle NVIDIA chips to China — DOJ indictment unsealed",
    source: "Reuters",
    published_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    url: "https://reuters.com",
    signal_type: "REGULATORY",
    signal_direction: "NEGATIVE",
    signal_magnitude: "critical",
    evidence: "DOJ unsealed 11-count indictment alleging SMCI co-founder and two associates orchestrated a scheme to export restricted H100/H200 GPU systems to China via front companies. SMCI operations under potential OFAC review; NVDA faces ~9% revenue exposure through GPU allocation to SMCI.",
    feed_score: 0.91,
    severity: "critical",
    holdings_affected_count: 2,
    holdings_affected: [
      {
        ticker: "SMCI", name: "Super Micro Computer", signal_strength: 0.95, hop: 0,
        edge_detail: [],
      },
      {
        ticker: "NVDA", name: "NVIDIA Corporation", signal_strength: 0.63, hop: 1,
        edge_detail: [{
          from: "NVDA", to: "SMCI", relationship_type: "SUPPLIES_TO",
          significance: "critical",
          components_or_services: "H100/H200/B200 GPU allocations — DGX/HGX AI server systems",
          revenue_dependency_pct: { source_to_target: { min: 7, max: 11 } },
        }],
      },
    ],
    cascade_summary: {
      sources: ["SMCI"],
      total_affected: 47,
      portfolio_hits: [
        { ticker: "SMCI", name: "Super Micro Computer", signal_strength: 0.95, hop: 0, edge_detail: [] },
        { ticker: "NVDA", name: "NVIDIA Corporation",   signal_strength: 0.63, hop: 1, edge_detail: [] },
      ],
    },
    subgraph: {
      nodes: SMCI_EVENT_NODES,
      edges: SMCI_EVENT_EDGES,
      node_count: SMCI_EVENT_NODES.length,
      edge_count: SMCI_EVENT_EDGES.length,
    },
  },
];

// ─── Portfolio Overview: ambient radial view data ─────────────────────────

export const PORTFOLIO_OVERVIEW_NODES: GraphNode[] = [
  // ── Portfolio holdings (outer ring) ──
  { id: "NVDA",  label: "NVDA",  name: "NVIDIA Corporation",              type: "company", sector: "Semiconductors",  portfolio: true,  weight: 0.35 },
  { id: "AMD",   label: "AMD",   name: "Advanced Micro Devices",          type: "company", sector: "Semiconductors",  portfolio: true,  weight: 0.25 },
  { id: "AVGO",  label: "AVGO",  name: "Broadcom Inc.",                   type: "company", sector: "Semiconductors",  portfolio: true,  weight: 0.20 },
  { id: "INTC",  label: "INTC",  name: "Intel Corporation",               type: "company", sector: "Semiconductors",  portfolio: true,  weight: 0.10 },
  { id: "SMCI",  label: "SMCI",  name: "Super Micro Computer",            type: "company", sector: "Server Hardware", portfolio: true,  weight: 0.10 },
  // ── Shared dependencies (inner cluster) ──
  { id: "TSM",   label: "TSM",   name: "Taiwan Semiconductor (TSMC)",     type: "company", sector: "Foundry",         portfolio: false },
  { id: "ASML",  label: "ASML",  name: "ASML Holding",                    type: "company", sector: "Chip Equipment",  portfolio: false },
  { id: "ARM",   label: "ARM",   name: "Arm Holdings",                    type: "company", sector: "IP/Design",       portfolio: false },
  { id: "SSNGY", label: "SSNGY", name: "Samsung Electronics",             type: "company", sector: "Memory/Foundry",  portfolio: false },
];

export const PORTFOLIO_OVERVIEW_EDGES: GraphEdge[] = [
  // Supply chain (solid lines)
  { source: "TSM",   target: "NVDA", type: "SUPPLIED_BY",   significance: "critical",  isCascadePath: false },
  { source: "TSM",   target: "AMD",  type: "SUPPLIED_BY",   significance: "critical",  isCascadePath: false },
  { source: "TSM",   target: "AVGO", type: "SUPPLIED_BY",   significance: "important", isCascadePath: false },
  { source: "TSM",   target: "INTC", type: "PARTNER_JV",    significance: "important", isCascadePath: false },
  { source: "ASML",  target: "TSM",  type: "SUPPLIED_BY",   significance: "critical",  isCascadePath: false },
  { source: "ARM",   target: "NVDA", type: "SUPPLIED_BY",   significance: "important", isCascadePath: false },
  { source: "ARM",   target: "AMD",  type: "SUPPLIED_BY",   significance: "important", isCascadePath: false },
  { source: "SSNGY", target: "NVDA", type: "SUPPLIED_BY",   significance: "important", isCascadePath: false },
  { source: "NVDA",  target: "SMCI", type: "SUPPLIES_TO",   significance: "critical",  isCascadePath: false },
  // Competitive (dashed lines)
  { source: "NVDA",  target: "AMD",  type: "COMPETES_WITH", significance: "important", isCascadePath: false },
  { source: "AMD",   target: "INTC", type: "COMPETES_WITH", significance: "important", isCascadePath: false },
  { source: "NVDA",  target: "INTC", type: "COMPETES_WITH", significance: "notable",   isCascadePath: false },
];

// ─── Helper: build GraphInitPayload from a FeedCard ───────────────────────

export function feedCardToGraphPayload(card: FeedCard) {
  const centerNode = card.subgraph.nodes.find(
    (n) => n.article_entity || n.isEventSource
  );
  const centerId   = centerNode?.id ?? card.cascade_summary.sources[0] ?? "TSM";
  const centerName = centerNode?.name ?? centerNode?.label ?? centerId;

  return {
    mode: "event_cascade" as const,
    center_entity_id:      centerId,
    center_entity_name:    centerName,
    highlighted_entity_ids: card.holdings_affected.map((h) => h.ticker),
    // Prefer holdings_affected (has edge_detail) over portfolio_hits for richer cascade paths
    cascade_paths: card.holdings_affected.map((h) => ({
      entity_id:       h.ticker,
      hop:             h.hop,
      signal_strength: h.signal_strength,
      impact_type:     "supply_disruption" as const,
      path:            [centerId, h.ticker],
      edge_detail:     h.edge_detail,
    })),
    subgraph: card.subgraph,
    event_context: {
      headline:               card.title,
      signal_type:            card.signal_type,
      signal_direction:       card.signal_direction,
      signal_magnitude:       card.signal_magnitude,
      timestamp:              card.published_at,
      source:                 card.source,
      holdings_affected_count: card.holdings_affected_count,
    },
  };
}
