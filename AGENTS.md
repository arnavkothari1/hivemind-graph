# AGENTS.md

## Project purpose

This repository contains a polished frontend prototype for Hivemind’s Event-Triggered Graph Exploration feature.

The product flow is:

1. User sees an event card in the daily intelligence feed
2. User clicks "See in Graph"
3. Graph explorer opens centered on the event entity
4. Affected portfolio holdings are highlighted
5. Cascade paths are visually traced
6. User can then expand into broader exploration

This repository is a demo/prototype, not a full production integration.

---

## Core technical decisions

- Framework: Vite + React + TypeScript
- Graph rendering: D3
- Styling: Tailwind CSS
- Visual test/screenshot loop: Playwright
- Data source: seeded local sample data first
- No backend required for initial phases

Use React for:
- state
- layout
- controls
- panels
- orchestration

Use D3 for:
- graph rendering
- simulation/layout behavior
- SVG/canvas manipulation if needed

Do not let D3 take over app-level state or the full UI.

---

## Product priorities

Optimize for:
1. clarity
2. polish
3. deterministic screenshots
4. fast review cycles
5. code organization

De-prioritize:
- production backend wiring
- complex routing
- generic admin/dashboard features
- breadth over quality

The graph must feel like an explanation engine, not just a network chart.

---

## UX principles

- The entry state must make the causal story obvious.
- The event node should be visually dominant.
- Affected portfolio holdings should be immediately distinguishable.
- Cascade paths should read clearly.
- Nonessential graph context should be visually receded.
- Avoid overly dense initial graph states.
- Support progressive exploration after the initial explanation is clear.

Default bias:
- guided event-centered clarity first
- full exploration second

---

## Visual direction

Target aesthetic:
- dark
- premium
- sparse but confident
- intelligence-product feel
- strong hierarchy
- subtle motion
- restrained color palette

Avoid:
- rainbow category colors
- cluttered panels
- thin unreadable typography
- excessive glow effects
- generic analytics dashboard styling

---

## Development workflow

Always work in small phases.

For each meaningful phase:
1. implement
2. run the app
3. run build
4. run visual tests/screenshots
5. inspect results
6. refine
7. summarize changes

Prefer vertical slices over scattered partial work.

---

## Screenshot / visual iteration rules

The screenshot loop is part of the development process.

Requirements:
- Use Playwright
- Keep stable routes or app states for capture
- Save screenshots to predictable paths
- Capture:
  - full page
  - graph canvas
  - event panel
- Stabilize graph layout before screenshot capture

Important:
- Free-running force simulations can make screenshots inconsistent.
- Prefer deterministic layout for screenshot states.
- If simulation is used, cool or stop it before capture.

---

## File organization

Preferred structure:

src/
  app/
  components/
  hooks/
  lib/
  types/

tests/
  visual/

screenshots/

Keep:
- sample data in lib
- transforms in lib
- types in types
- graph rendering in GraphCanvas
- orchestration in GraphExplorer

---

## Code style

- Use TypeScript strictly
- Keep components focused
- Avoid giant files
- Prefer explicit types over vague objects
- Keep transformation logic separate from rendering logic
- Write readable code over clever code
- Comment only where reasoning is non-obvious

---

## Commits

Use small, meaningful commits such as:
- chore: scaffold vite react ts app
- chore: add tailwind and playwright
- feat: add event graph shell
- feat: render deterministic cascade graph
- feat: add screenshot-driven visual test
- fix: improve graph readability and panel layout

---

## What not to do

Do not:
- add backend integrations too early
- add unnecessary dependencies
- over-engineer architecture
- build advanced graph features before the core story works
- make destructive refactors without clear benefit

If unsure, choose the simplest option that preserves polish and momentum.