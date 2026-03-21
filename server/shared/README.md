# Shared Frontend Modules

This directory contains shared frontend modules used across all SpawnKit themes. These components provide consistent functionality regardless of the selected theme (Executive, Medieval, etc.).

## Files

**Setup System:**
- `setup-wizard-unified.js` — Unified setup wizard that works seamlessly across all themes

## Purpose

The shared modules ensure that core functionality remains consistent while allowing themes to customize the visual presentation. The setup wizard, for example, provides the same configuration flow whether running in the Executive corporate theme or the Medieval fantasy theme.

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
```

The shared modules handle the business logic while themes provide the visual layer and user experience customizations.