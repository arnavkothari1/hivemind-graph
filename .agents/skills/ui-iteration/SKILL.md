---
name: ui-iteration
description: Build, render, screenshot, inspect, and refine the UI in short loops.
---

# UI Iteration Skill

Use this skill whenever working on visual components, layouts, graph rendering, spacing, or styling.

## Goal

Do not code blind. Use screenshot feedback during implementation.

## Workflow

1. Run the app
2. Open the target route/state
3. Capture screenshots
4. Inspect screenshots for:
   - broken layout
   - weak visual hierarchy
   - overlap
   - clipping
   - unreadable labels
   - poor spacing
   - washed-out contrast
   - graph clutter
5. Make focused fixes
6. Re-run screenshots
7. Repeat until the target state is visibly improved

## Required captures

Always try to capture:
- full page
- main graph area
- side panel

## Graph-specific rules

- Keep the event-centered story readable first
- Prefer deterministic layouts for screenshot routes
- Avoid dense default states
- Fade secondary context when needed
- Ensure event node and portfolio nodes are visually distinct

## Output format

After using this skill, summarize:
- what screenshots were captured
- what issues were found
- what changes were made
- what remains weak