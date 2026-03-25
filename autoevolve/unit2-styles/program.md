# AutoEvolve Program — styles.css

## What this file does
Main stylesheet for SpawnKit Executive Office (5017 LOC). Controls layout, colors, typography, animations, overlays, agent cards, and responsive design.

## What the metric measures
Composite (0-1): 40% file size reduction, 30% unused rule elimination, 30% specificity/duplication health.

## Strategies
1. Remove dead CSS selectors (old grid, decommissioned components)
2. Consolidate duplicate properties across similar selectors
3. Reduce specificity chains (avoid .a .b .c .d nesting)
4. Merge duplicate @media queries
5. Remove vendor prefixes covered by modern browsers
6. Replace repeated color values with CSS variables already defined

## Constraints
- Do NOT break any existing visual appearance
- Do NOT remove CSS variables definitions (--exec-blue, --bg-primary, etc.)
- Do NOT modify mission-desk.css or unified-panel.css (separate files)
- Keep dark theme support intact
