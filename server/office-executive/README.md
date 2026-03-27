# Executive Theme

The primary production theme. 2D vanilla JS dashboard.

**Entry point:** index.html

## Architecture

**Core files:**
- `app.js` — Config, utilities, onboarding flow, live agent behaviors
- `main.js` — Core logic, panel management, navigation
- `agents.js` — 4-step Agent creation wizard (Name → Role → Model → Skills assignment)
- `agent-management-dashboard.html` — Agent Management Dashboard with fleet overview and real-time monitoring
- `auth.js` — Client-side auth gate (Bearer token check) with 3-second safety timeout + demo mode fallback
- `config.js` — Theme configuration
- `mission-desk.js` — Mission desk UI (create, view, manage missions) with demo mode agent naming, agent info helpers, chat agent state management, and role-specific demo responses
- Uses unified SpawnKit SDK (`../lib/spawnkit-sdk.js`) for all data management (replaced legacy `oc-data-store.js` + `src/data-bridge.js`)
- `orchestration.js` — Orchestration panel
- `onboarding.js` — First-time user onboarding flow with demo mode detection and returning user handling
- `overlay-manager.js` — Overlay/modal system
- `smart-notifications.js` — Notification display
- `unified-panel.css` — UnifiedPanel v1.0 design system for harmonized overlay styling

**Mission Control layout:**
- `mc-center.js`, `mc-core.js`, `mc-sidebar-left.js`, `mc-sidebar-right.js` — Mission Control layout

**Feature modules:**
- `channel-onboarding.js` — Channel setup flow
- `deploy-wizard.js` — Deploy wizard UI
- `skill-forge.js` — Skill creation UI
- `skill-marketplace.js` — Skill marketplace
- `swarm-ui.js` — Swarm visualization
- `use-case-explorer.js` — Use case explorer
- `feature-toolbar.js` — Feature toolbar
- `exec-agent-pulse.js` — Agent pulse animation
- `exec-chat-widget.js` — Chat widget with demo mode agent naming
- `enhanced-agent-panel.js` — Enhanced agent panel
- `panel-controller.js` — v1.0 overlay management system (opens/closes panels, single-panel rule, escape/backdrop handlers)
- `panel-fixes.js` — Panel bug fixes (cron/missions demo mode + unified demo flag detection)
- `task-queue-manager.js` — Task queue management
- `upgrade-integration.js` — Upgrade integration with unified /deploy checkout
- `demo-mode-patch.js` — Demo mode patches

## Modules subdirectory (modules/)

- `brainstorm.js` — Brainstorm UI (dialectical reasoning)
- `chat.js` — Chat module
- `missions.js` — Missions module with demo mode fallbacks for empty states
- `settings.js` — Settings module
- `overlays.js` — Overlay system with demo data fallbacks
- `marketplace.js` — Skill marketplace module
- `skills-catalog.js` — Skills catalog
- `creator-profile.js` — Creator profile
- `mission-control.js` — MC module

## Data layer

- Uses unified SpawnKit SDK (`../lib/spawnkit-sdk.js`) + demo data (`../lib/demo-data.js`)
- Legacy files (`src/data-bridge.js`, `oc-data-store.js`) are deprecated and no longer loaded

## Tests

- `tests/api.test.js`, `tests/modules.test.js`, `tests/static.test.js`

## Version

Current: v1.86.0 — 4-step Agent Creation Wizard with Skills Assignment, Agent Management Dashboard at /agent-management with fleet overview and real-time monitoring, auto-refresh every 5 seconds

## Dependencies

Uses lib/ files loaded via script tags from parent server directory.