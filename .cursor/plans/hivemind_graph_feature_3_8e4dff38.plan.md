---
name: Hivemind Graph Feature 3
overview: Build the full Hivemind Graph Explorer from scratch (React + Vite + TypeScript + D3.js), encompassing Feature 1 (event feed), Feature 2 (force-directed graph explorer), and Feature 3 ("See in Graph" bridge that opens the graph pre-configured from a feed card).
todos:
  - id: scaffold
    content: Scaffold Vite + React + TypeScript project, install D3, Tailwind, configure vite.config.ts
    status: pending
  - id: types
    content: "Define all TypeScript types: FeedCard, CascadeSummary, SubgraphData, GraphNode, GraphEdge, GraphViewState in src/types/"
    status: completed
  - id: api
    content: "Build API client layer: base client, feed.ts, cascade.ts"
    status: pending
  - id: feature1
    content: "Build Feature 1: EventFeed container, FeedCard component with signal badge and 'See in Graph' button"
    status: pending
  - id: feature2
    content: "Build Feature 2: useForceGraph hook + ForceGraph D3 SVG component in free-explore mode with zoom/pan"
    status: pending
  - id: feature3-sidebar
    content: "Build Feature 3 GraphSidebar: event context panel showing title, signal magnitude, affected holdings with signal bars"
    status: pending
  - id: feature3-graph
    content: "Build Feature 3 graph pre-configuration: center on event entity, highlight cascade edges with directional flow animation"
    status: pending
  - id: app-wiring
    content: "Wire App.tsx: split-panel layout, graphViewState transitions from null (free) to event-driven, compose all components"
    status: pending
isProject: false
---

# Hivemind Graph — Feature 3 Build Plan

## What We're Building

A React + Vite + TypeScript single-page app with three integrated features:

- **Feature 1** — Daily event feed: cards sourced from `/api/demo/feed?portfolio=1`
- **Feature 2** — D3 force-directed graph explorer: free-roam supply chain graph
- **Feature 3** — "See in Graph" bridge: clicking a feed card opens the graph pre-configured around that event (centered entity, highlighted cascade paths, event sidebar)

## Architecture

```
src/
  api/
    client.ts       # base URL + fetch wrapper
    feed.ts         # GET /api/demo/feed?portfolio=1
    cascade.ts      # GET /api/cascade/:ticker
  types/
    feed.ts         # FeedCard, CascadeSummary, SubgraphData
    graph.ts        # GraphNode, GraphEdge, GraphViewState
  components/
    EventFeed/
      EventFeed.tsx       # feed container + polling
      FeedCard.tsx        # card with "See in Graph" button
      SignalBadge.tsx     # signal_magnitude pill
    GraphExplorer/
      GraphExplorer.tsx   # graph container, manages D3 lifecycle
      ForceGraph.tsx      # D3 SVG canvas + simulation
      GraphSidebar.tsx    # event context panel (Feature 3)
      NodeTooltip.tsx     # hover detail
  hooks/
    useFeed.ts            # fetch + refresh feed data
    useForceGraph.ts      # D3 simulation + zoom ref hook
  App.tsx                 # root; holds graphViewState (null = free explore)
  main.tsx
```

## Key State: GraphViewState

This is the core of Feature 3. Null means the graph is in free-explore mode; populated means it was launched from a feed card.

```typescript
interface GraphViewState {
  centeredEntity: string;          // e.g. "TSM"
  highlightedPaths: string[][];    // e.g. [["TSM","NVDA"], ["TSM","AMD"]]
  eventContext: {
    title: string;
    signal_type: string;
    signal_direction: string;
    signal_magnitude: string;
    holdings_affected: HoldingHit[];
  };
  subgraph: {
    nodes: GraphNode[];
    edges: GraphEdge[];
  };
}
```

## Data Flow (Feature 3)

```mermaid
flowchart LR
  FeedAPI["/api/demo/feed?portfolio=1"] --> FeedCard
  FeedCard -->|"onClick: See in Graph"| AppState["App graphViewState"]
  AppState --> GraphExplorer
  GraphExplorer --> ForceGraph["ForceGraph (D3)"]
  GraphExplorer --> GraphSidebar["GraphSidebar (event context)"]
  ForceGraph -->|"centers TSM, animates edges"| SVGCanvas
  CascadeAPI["/api/cascade/TSM"] -.->|"optional: load full neighborhood"| ForceGraph
```

## Graph Visual Spec

Node colors:
- Event source (TSM): red/rose
- Portfolio holdings (NVDA, AMD, AVGO, INTC): gold/amber
- Normal nodes: slate

Edge rendering:
- Cascade paths (SUPPLIED_BY edges in `subgraph`): highlighted stroke + `stroke-dashoffset` CSS animation for directional flow
- Normal edges: muted gray, thinner

## API Layer

Base: `https://api.hivemind.inc/graph`

- `GET /api/demo/feed?portfolio=1` — returns array of FeedCard
- `GET /api/cascade/TSM` — returns `{ source_entity, supply_disruption: [...] }`

## Scaffold & Dependencies

```
npm create vite@latest . -- --template react-ts
npm install d3 @types/d3 tailwindcss @tailwindcss/vite
```

## Layout

Split-panel: left ~380px event feed, right fills graph canvas. When `graphViewState` is set, the sidebar slides in from the right edge of the graph panel showing event context + affected holdings list with signal bars.

## Implementation Sequence

1. Scaffold Vite project, configure Tailwind
2. Define all TypeScript types (`types/feed.ts`, `types/graph.ts`)
3. Build API client layer
4. Build Feature 1: `EventFeed` + `FeedCard` (with "See in Graph" button, wired to set App state)
5. Build Feature 2: `ForceGraph` hook + D3 SVG component (free-explore mode)
6. Build Feature 3: `GraphSidebar` + pre-configured graph state (centering, path highlighting, animation)
7. Wire `App.tsx` to compose everything + handle `graphViewState` transitions
