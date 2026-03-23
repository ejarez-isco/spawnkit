# SpawnKit Executive Office — CHANGELOG

## v1.72.0 — 2026-03-23 15:30
### Fixed
- **BLK-001: Overlay Management System** — All 13+ overlays were visible simultaneously on page load
  - Root cause: CSS display:none was overridden by later rules setting display:flex/block with opacity:0
  - Fix: Unified overlay hiding — all overlays use display:none !important as default
  - Fix: All .open state rules now use display:block !important; opacity:1 !important; pointer-events:auto !important
  - Fix: .theme-picker-overlay removed display:flex from default state (was overriding display:none)
  - Fix: .cron-overlay removed redundant opacity:0; pointer-events:none from default
  - Fix: Invalid CSS selector #.theme-picker-overlay-disabled replaced with .theme-picker-overlay
  - Tested: All overlays hidden by default, only appear when .open class is added

### Changed
- Version bump: v1.71.6-F005 → v1.72.0

---

## v1.71.6-F005 — Previous
- Last known version before QA audit

## v1.72.1 — 2026-03-23 16:15  
### Added
- **Panel Controller v1.0** — Complete overlay management system (`panel-controller.js`)
  - Global open/close functions for all 15 panels (openCronPanel, openMissionsPanel, etc.)
  - Single-panel rule: opening panel A closes panel B first
  - Escape key handler, backdrop click handler, close button handlers
  - Debug logging with [PanelCtrl] prefix
  - Exposed window.PanelCtrl for debugging
- Panel wiring: All quick action buttons now functional

### Changed  
- Version bump: v1.72.0 → v1.72.1
- HTML: Added panel-controller.js script include

## v1.72.2 — 2026-03-23 16:10
### Fixed
- **ONB-001: Onboarding wizard not triggering for first-time visitors**
  - Root cause: skAuthResolved event never dispatched in demo mode (no auth gate resolution)
  - Root cause: Fallback only triggered for users WITH a token (returning users), not new visitors
  - Fix 1: Auth safety fallback (3s timeout) now dispatches skAuthResolved event for demo mode
  - Fix 2: Added demo mode fallback in onboarding.js for users without token AND not onboarded
  - Debug logs: [Auth Safety] Dispatched skAuthResolved for demo mode
  - Debug logs: [Onboarding] Demo mode detected — scheduling onboarding after auth safety
  - Tested: Fresh visit (localStorage cleared) shows onboarding wizard at full screen after ~4s

### Changed
- Version bump: v1.72.1 → v1.72.2
