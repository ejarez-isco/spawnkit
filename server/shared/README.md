# Shared Frontend Modules

This directory contains shared frontend modules used across all SpawnKit themes. These components provide consistent functionality regardless of the selected theme (Executive, Medieval, City, etc.).

## Files

**Setup System:**
- `setup-wizard-unified.js` — Unified setup wizard that works seamlessly across all themes

**Scene Management (ported from Pascal Editor architecture):**
- `scene-store.js` — Flat node dictionary with dirty tracking + CRUD (~256 LOC)
- `scene-registry.js` — O(1) nodeId→Object3D mapping for instant lookups (~87 LOC)
- `spatial-grid.js` — Cell-based collision detection for object placement (~155 LOC)
- `event-bus.js` — Typed event emitter for decoupled scene communication (~74 LOC)

## Purpose

The shared modules ensure that core functionality remains consistent while allowing themes to customize the visual presentation. The setup wizard provides the same configuration flow whether running in the Executive corporate theme or the Medieval fantasy theme. The scene management modules provide a unified 3D scene infrastructure used by City and other 3D themes.

## Architecture

These modules are designed to be theme-agnostic by:
- Using CSS classes that themes can style differently
- Exposing configuration hooks for theme-specific customization
- Maintaining functional consistency across different visual presentations
- Providing common APIs that themes can extend or override

## Usage

Themes include shared modules via script tags and can override default styling while preserving core functionality:

```html
<script src="/shared/setup-wizard-unified.js"></script>
<script src="/shared/scene-store.js"></script>
<script src="/shared/scene-registry.js"></script>
<script src="/shared/spatial-grid.js"></script>
<script src="/shared/event-bus.js"></script>
```

The shared modules handle the business logic while themes provide the visual layer and user experience customizations.