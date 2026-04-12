---
name: phased-build
description: Build the prototype in controlled, reviewable phases instead of jumping ahead.
---

# Phased Build Skill

Use this skill for implementation planning and execution.

## Rules

- Only work on the current phase unless explicitly told to skip ahead.
- Finish one vertical slice before starting the next.
- Keep each phase buildable and reviewable.
- Do not mix unrelated concerns.

## Phase order

### Phase 1
Shell, sample data, screenshot loop

### Phase 2
Minimal event-centered graph rendering

### Phase 3
Controls and basic interactions

### Phase 4
Visual refinement and context expansion

### Phase 5
Demo hardening and final polish

## For each phase

1. restate the phase goal
2. implement only what is needed
3. run build
4. run visual checks
5. refine
6. summarize