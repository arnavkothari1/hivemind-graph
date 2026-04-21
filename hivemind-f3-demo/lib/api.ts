import type { FeedCard, CascadeResponse, EntityProfile, GraphNode, GraphEdge } from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_GRAPH_API ?? "https://api.hivemind.inc/graph";

// Use the Next.js proxy in development/production to avoid CORS
const PROXY_BASE = "/api/proxy";

async function apiFetch<T>(path: string): Promise<T> {
  const url = `${PROXY_BASE}?path=${encodeURIComponent(path)}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${path}`);
  }
  return res.json() as Promise<T>;
}

// ─── Feed ──────────────────────────────────────────────────────────────────

export async function fetchFeed(portfolio = 1): Promise<FeedCard[]> {
  return apiFetch<FeedCard[]>(`/api/demo/feed?portfolio=${portfolio}`);
}

// ─── Cascade ───────────────────────────────────────────────────────────────

export async function fetchCascade(entityId: string): Promise<CascadeResponse> {
  return apiFetch<CascadeResponse>(`/api/cascade/${entityId}`);
}

// ─── Entity profile ────────────────────────────────────────────────────────

export async function fetchEntity(entityId: string): Promise<EntityProfile> {
  return apiFetch<EntityProfile>(`/api/entity/${entityId}`);
}

// ─── Portfolio xray ────────────────────────────────────────────────────────

export interface PortfolioXrayResponse {
  holdings: Array<{
    ticker: string;
    weight: number;
    name: string;
  }>;
  subgraph?: {
    nodes: GraphNode[];
    edges: GraphEdge[];
  };
}

export async function fetchPortfolioXray(
  holdings: Record<string, number>
): Promise<PortfolioXrayResponse> {
  const holdingsParam = Object.entries(holdings)
    .map(([ticker, weight]) => `${ticker}:${weight}`)
    .join(",");
  return apiFetch<PortfolioXrayResponse>(
    `/api/portfolio_xray?holdings=${encodeURIComponent(holdingsParam)}`
  );
}

export { BASE_URL };
