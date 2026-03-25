# AutoEvolve Program — mission-desk.js

## What this file does
`mission-desk.js` is the core UI controller for SpawnKit's Executive Office. It manages:
- Team grid rendering (6 agent cards + Add Agent button)
- Chat interface (send messages, display thread)
- Task management (today's missions, add tasks)
- Connectivity checking (demo vs connected mode)
- User avatar and navigation

## What the metric measures
Composite score (0-1):
- **40% Code quality**: ESLint errors (0 = perfect), function complexity, dead code
- **30% Syntax safety**: node --check pass, no unguarded getElementById patterns
- **30% Code hygiene**: duplication ratio, function length distribution, comment density

## Strategies to try
1. **Extract repeated patterns** — esc(), $(), timeNow() are used everywhere. Check for inline duplicates.
2. **Reduce function complexity** — renderTeamGrid and renderTodayTasks are large. Break into smaller functions.
3. **Remove dead code** — look for commented-out blocks, unused variables, unreachable paths.
4. **Improve error handling** — add try/catch around DOM operations.
5. **Consolidate event listeners** — use delegation instead of per-element listeners.
6. **Fix any remaining unguarded getElementById** patterns.

## Constraints
- Do NOT change the visual output or behavior
- Do NOT remove any public API (window.MissionDesk exports)
- Do NOT add external dependencies
- Keep the IIFE structure
