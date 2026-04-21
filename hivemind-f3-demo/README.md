# Hivemind — Feature 3: Event-Triggered Graph Exploration

A polished investor-grade demo showing how a live signal card in the daily feed opens a pre-configured supply-chain graph explorer, letting a portfolio manager understand cascade impact before navigating anywhere.

---

## Quick start

```bash
npm install
npm run dev
# → http://localhost:3000
```

## Quick start for demo presentations

```bash
npm run dev
# Open: http://localhost:3000?demo=true
```

The `?demo=true` URL parameter activates **Demo Mode** — a floating controller panel in the bottom-right corner. From there you can:

- **Switch scenarios instantly**: `[TSMC]` or `[SMCI]` buttons load each event into the graph
- **Auto-walk**: clicks "Auto-walk" to play a 26-second scripted presentation:
  - Highlights the TSMC event card
  - Opens the graph cascade
  - Pans to NVDA, opens edge detail
  - Toggles cascade off/on
  - Collapses context panel
  - Switches to SMCI scenario
  - Shows final state

---

## Two demo scenarios

### TSMC Production Delay (supply chain disruption)
**"TSMC reports 3-week production delay at Fab 18 — capacity reduction expected through Q3"**

- Event type: SUPPLY_CHAIN, NEGATIVE, **critical**
- Portfolio hits: NVDA (97.5%), AMD (87.5%), AVGO (70%), INTC (46%)
- Story: Upstream supplier disruption cascades to downstream portfolio holdings via SUPPLIED_BY edges

### SMCI Regulatory Event (reverse cascade — portfolio holding itself)
**"Supermicro co-founder charged with conspiracy to smuggle NVIDIA chips to China"**

- Event type: REGULATORY, NEGATIVE, **critical**
- Portfolio hits: SMCI direct (95%), NVDA indirect (63%) via SUPPLIES_TO edge
- Story: A portfolio holding (SMCI) is under regulatory pressure; NVDA loses ~9% revenue exposure through its GPU supply relationship

These two scenarios illustrate the two directions Feature 3 handles:
1. **Upstream supplier → your holdings** (TSMC → NVDA/AMD/AVGO/INTC)
2. **Your holding → its key supplier** (SMCI disruption → NVDA revenue exposure)

---

## Keyboard shortcuts (in graph explorer)

| Key | Action |
|-----|--------|
| `T` | Toggle cascade highlight on/off |
| `F` | Fit graph to screen |
| `Esc` | Deselect node (close edge panel) |
| `↑↓←→` | Pan the graph |

---

## Environment variables

Copy `.env.local.example` to `.env.local`:

```bash
cp .env.local.example .env.local
```

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_GRAPH_API` | `https://api.hivemind.inc/graph` | Hivemind Graph API base URL |
| `NEXT_PUBLIC_USE_MOCK_DATA` | `false` | Force mock data (offline demo) |
| `GEMINI_API_KEY` | — | For `npm run ui-check` screenshot analysis |

---

## Demo portfolios (live API)

| `portfolio` param | Name | Holdings |
|-------------------|------|----------|
| `1` | AI-Focused | NVDA 35%, AMD 25%, AVGO 20%, INTC 10%, SMCI 10% |
| `2` | Diversified Tech | NVDA 20%, AAPL 20%, MSFT 20%, INTC 15%, AMD 10%, AVGO 15% |
| `3` | Defense + Semicon | BA 25%, LMT 25%, NVDA 20%, AMD 15%, GD 15% |

---

## API endpoints

Base: `https://api.hivemind.inc/graph` (proxied via `/api/proxy` to avoid CORS)

| Endpoint | Description |
|----------|-------------|
| `GET /api/demo/feed?portfolio=1` | Live feed cards with subgraph data |
| `GET /api/cascade/{entity_id}` | Full cascade tree (e.g. `/api/cascade/TSM`) |
| `GET /api/entity/{entity_id}` | Entity profile |
| `GET /api/portfolio_xray?holdings=NVDA:35,...` | Portfolio X-ray |

If the API is unreachable, the app falls back to `lib/mockData.ts` automatically.

---

## UI validation

```bash
# Requires dev server running (npm run dev)
npm run ui-check           # 4 screenshot checks via Gemini Vision
npm run ui-check:watch     # Re-run on every component/CSS change
```

Requires `GEMINI_API_KEY` in `.env.local`. Screenshots saved to `screenshots/` (gitignored). JSON report kept at `screenshots/ui-report.json`.

---

## Tech stack

- **Next.js 14** (App Router, TypeScript, Tailwind CSS)
- **D3.js v7** — force-directed graph, zoom, drag, arc, timer
- **Framer Motion** — panel slide-ins and spring transitions
- **Playwright** — headless screenshot automation
- **Gemini Vision** — automated UI quality analysis
