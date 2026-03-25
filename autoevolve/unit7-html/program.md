# AutoEvolve Program — index.html

## What this file does
Main HTML entry point for SpawnKit Executive Office (835 LOC). Loads all CSS/JS, defines semantic structure, meta tags, and inline critical elements.

## What the metric measures
Composite (0-1): 40% accessibility (aria labels, alt text, semantic tags), 30% best practices (meta tags, script loading), 30% cleanliness (no inline styles, no deprecated attrs).

## Strategies
1. Add missing `aria-label` attributes to interactive elements
2. Replace `<div>` with semantic HTML5 tags (`<main>`, `<nav>`, `<section>`, `<header>`)
3. Add `alt` text to any `<img>` tags
4. Move inline `<style>` blocks to external CSS where possible
5. Add `loading="lazy"` to non-critical scripts/images
6. Ensure proper `<meta>` tags (viewport, description, theme-color)
7. Add `role` attributes where semantic HTML isn't possible

## Constraints
- Do NOT change script loading order (dependencies matter)
- Do NOT remove any `<script>` or `<link>` tags
- Do NOT change element IDs (JS relies on them)
- Keep the overall page structure intact
