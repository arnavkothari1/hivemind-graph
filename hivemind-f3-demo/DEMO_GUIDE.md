# Hivemind Feature 3 — Demo Guide

**Feature 3: Event-Triggered Graph Exploration**

This demo shows how a live signal card in the daily feed can instantly open the supply-chain graph explorer pre-configured around the event, letting an investor understand impact before they even start navigating.

---

## Running locally

```bash
cd hivemind-f3-demo
npm install
npm run dev
# → http://localhost:3000
```

Requires Node 18+. No `.env` is needed to view the demo — mock data is the default. To enable the UI validation script, add your Gemini key:

```
# .env.local
GEMINI_API_KEY=AIza...
```

---

## The two demo scenarios

### 1. TSMC Production Delay (`article_id: 1001`)
- **Event**: TSMC reports 3-week outage at Fab 18 — CoWoS advanced packaging capacity down 30%
- **Event source node**: TSM (red, pulsing, centered)
- **Cascade targets**:
  | Holding | Signal | Hop | Edge |
  |---------|--------|-----|------|
  | NVDA    | 97.5%  | 1   | SUPPLIED_BY critical — CoWoS packaging |
  | AMD     | 87.5%  | 1   | SUPPLIED_BY critical — 5nm dies |
  | AVGO    | 70%    | 1   | SUPPLIED_BY important — Custom ASICs |
  | INTC    | 46%    | 1   | PARTNER_JV notable |
- **Additional subgraph nodes**: SMCI, QCOM, NXPI, ARM (non-cascade, dimmed at 25% opacity in cascade mode)

### 2. Supermicro Regulatory (`article_id: 1002`)
- **Event**: SMCI co-founder indicted for chip smuggling; NVDA GPU allocations under OFAC review
- **Event source node**: SMCI (red, pulsing)
- **Cascade targets**:
  | Holding | Signal | Hop | Edge |
  |---------|--------|-----|------|
  | SMCI    | 92%    | 0   | Event source itself |
  | NVDA    | 82%    | 1   | SUPPLIES_TO critical — H100/H200 server integration |

---

## Panel layout

```
┌────────────────────────┬───────────────────────────────────────────────────┐
│  Event Feed (380px)    │  Graph Explorer (flex-1)                          │
│                        │                                                   │
│  ┌─ FeedCard ────────┐ │ ┌─ EventContextPanel ─┐  [D3 force graph]        │
│  │ TSMC delay        │ │ │ NEGATIVE  CRITICAL   │  ● TSM (event source)   │
│  │ 4 holdings hit    │ │ │ Headline …           │  ● NVDA 97.5%           │
│  │ [See in Graph →]  │ │ │ ── Signal bars ────  │  ● AMD  87.5%           │
│  └───────────────────┘ │ │ NVDA ████████ 97%   │  ● AVGO 70%             │
│  ┌─ FeedCard ────────┐ │ │ AMD  ███████  87%   │  ● INTC 46%             │
│  │ SMCI indictment   │ │ │ ── Graph Legend ──── │  ○ QCOM (dimmed)        │
│  │ 2 holdings hit    │ │ │ [Back to Feed]       │  ○ NXPI (dimmed)        │
│  └───────────────────┘ │ └─────────────────────┘                          │
│                        │ [CASCADE MODE 4 paths ×] [Cascade] [+] [-] [⊡] [↺]│
└────────────────────────┴───────────────────────────────────────────────────┘
```

---

## What each panel does

### Left — Event Feed
- Fetches live cards from `/api/demo/feed?portfolio=1` via the Next.js proxy route
- Falls back to `lib/mockData.ts` if the API is unreachable
- Color-coded left border: red = critical/major NEGATIVE, amber = moderate, green = POSITIVE
- Clicking **See in Graph** triggers the graph explorer with that event's data
- Active card shows "Currently Viewing" badge and animated red→amber gradient border

### Right — Graph Explorer
- D3.js force-directed graph (`d3.forceSimulation`)
- Pre-warms 300 synchronous ticks on mount for immediate stable layout
- Nodes bounded within canvas (60px padding) to prevent off-screen nodes
- **Event source node**: 36px radius, transparent fill, pulsing red border + red glow filter
- **Portfolio cascade targets**: radius scales with portfolio weight; signal arc shows strength as colored ring (amber → red); hop 2 nodes are 4px smaller and 85% opacity
- **Non-cascade nodes**: 14px radius, dark grey, 25% opacity in cascade mode
- **Cascade edges**: 2px base colored line + 1px white marching-ants overlay (D3 timer, 0.8px/frame)
- **Non-cascade edges**: 1px `#2A2F38`, 12% opacity in cascade mode

### Event Context Panel (left edge of graph)
- Slides in from the left when an event is loaded (Framer Motion spring)
- Collapsible to 24px strip with chevron + vertical "EVENT CONTEXT" label
- Shows: signal direction/magnitude badges, full headline, source + time, per-holding signal bars with "Via: EDGE_TYPE → significance", collapsible graph legend, Back to Feed button
- Hovering a ticker chip highlights that node in the D3 graph
- Clicking a ticker chip pans the graph to center on that node

### Edge Detail Panel (right edge of graph)
- Appears when you click any node
- Lists all connected edges with: from→to, type badge, dependency %, switching cost pill, components/services, cascade indicator

### Graph Toolbar (floating, top-center)
| Button | Action | Keyboard |
|--------|--------|----------|
| Cascade toggle | Highlights/dims cascade paths | `T` |
| + / - | Zoom in / out | Scroll |
| ⊡ Fit | Fit all nodes in view | `F` |
| ↺ Reset | Re-scatter and re-simulate | — |
| × (CASCADE MODE pill) | Exit event mode | — |
| Escape | Deselect node (close edge panel) | `Esc` |
| Arrow keys | Pan the graph | ←↑→↓ |

---

## API endpoints

All calls go through the Next.js proxy route (`app/api/proxy/route.ts`) to avoid CORS.

| Endpoint | Description |
|----------|-------------|
| `GET /api/demo/feed?portfolio=1` | Live feed cards with subgraph data |
| `GET /api/cascade/{entity_id}` | Full cascade tree (e.g. `/api/cascade/TSM`) |
| `GET /api/entity/{entity_id}` | Entity profile |
| `GET /api/portfolio_xray?holdings=NVDA:35,AMD:25,...` | Portfolio X-ray |

**Base URL**: `https://api.hivemind.inc/graph`

If the API is unreachable, all data falls back to `lib/mockData.ts`.

---

## Mock data structure (`lib/mockData.ts`)

```typescript
MOCK_FEED: FeedCard[]          // Two demo events
feedCardToGraphPayload(card)   // Converts FeedCard → GraphInitPayload
TSM_EDGES: GraphEdge[]         // TSMC subgraph edges
SMCI_EVENT_NODES/EDGES         // Supermicro subgraph
```

The `GraphInitPayload` shape drives the entire graph explorer state:
- `center_entity_id` — which node to fix at canvas center during pre-settle
- `cascade_paths` — CascadeHit[] with signal_strength, hop, edge_detail
- `subgraph.nodes/edges` — the full subgraph to render
- `event_context` — headline, signal type/direction/magnitude, source, timestamp

---

## UI validation

```bash
# Ensure dev server is running first:
npm run dev

# In another terminal:
npm run ui-check          # takes 4 screenshots, analyzes with Gemini Vision
npm run ui-check:watch    # re-runs on every component/CSS change
```

Requires `GEMINI_API_KEY` in `.env.local`. Screenshots are saved to `screenshots/` (gitignored). The JSON report is saved to `screenshots/ui-report.json` (kept in git).

### Checks performed
1. **initial-load** — dark theme, feed panel, placeholder, header, typography
2. **after-see-in-graph-click** — D3 graph renders, EventContextPanel visible, toolbar, cascade edges
3. **cascade-toggle-off** — all nodes at full opacity, toggle button reflects OFF state
4. **context-panel-collapsed** — panel collapses to 24px strip, graph expands

---

## Key technical decisions

### D3 force simulation parameters
```typescript
charge: -500             // Strong repulsion keeps nodes from clustering
linkDistance: 130        // × 0.85 for cascade edges (pull them closer)
linkStrength: 0.9/0.65   // critical/important cascade edges pull hard
center: 0.04             // Very weak center pull (nodes can spread freely)
collide: nodeRadius + 12 // Generous collision radius prevents overlap
alphaDecay: 0.022        // Slow cooling for better settling
velocityDecay: 0.38      // Moderate friction
preWarmTicks: 300        // Synchronous — instant stable layout on mount
```

### Animation approach
- **Marching ants**: D3 `timer()` decrements `stroke-dashoffset` by 0.8px per frame on a white overlay line (`stroke-dasharray: "6 4"`). Overlay is hidden when cascade mode is toggled off.
- **Node entrance**: D3 transitions with `delay((d) => ...)` — event source at 80ms, non-cascade at 40ms, cascade targets from 200ms onward (hop 1 first, then hop 2/3).
- **Signal arc**: `d3.arc()` with `innerRadius = nodeRadius - 4`, `outerRadius = nodeRadius`. Full circle background in `#2A2F38`, foreground arc color interpolated from `#F59E0B` (0.5 signal) → `#FF4444` (1.0 signal).
- **Empty state ring**: Pure CSS `transform: rotate()` + `@keyframes ring-rotate` on an inline SVG group, rotating every 22 seconds.
- **Loading overlay**: 650ms overlay shown whenever a new event payload arrives, using a spinner + "BUILDING CASCADE VIEW..." label.

### Why `reactStrictMode: false`
D3 mounts directly into the SVG DOM. React Strict Mode double-invokes effects in development, causing D3 to render twice and leaving ghost elements. Disabled in `next.config.mjs` to prevent this.

### Fallback strategy
`useEventFeed` hook tries the live API first; if it returns empty or errors, it falls back to `MOCK_FEED` immediately — ensuring the demo always has content for presentations.
