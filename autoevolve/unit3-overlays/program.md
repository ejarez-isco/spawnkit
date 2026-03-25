# AutoEvolve Program — overlays.js

## What this file does
Manages all overlay panels in SpawnKit Executive Office (1385 LOC): Agent Detail, TODO, Cron/Calendar, Memory, Remote Offices. Each overlay has open/close/render logic.

## What the metric measures
Composite (0-1): 40% code deduplication, 30% safety (null guards), 30% complexity reduction.

## Strategies
1. Extract common overlay pattern (open/close/backdrop) into a shared helper
2. All 5 overlays follow identical open/close pattern — DRY this into one function
3. Remove any remaining unguarded getElementById calls
4. Reduce render function complexity — break 100+ line renders into smaller pieces
5. Consolidate repeated DOM manipulation patterns
6. Remove dead code paths and unused variables

## Constraints
- Do NOT change overlay visual behavior
- Do NOT break window.openDetailPanel, window.openCronPanel etc. exports
- Do NOT remove the closeAllPanels function
- Keep the IIFE structure
