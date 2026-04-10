# Shared Libraries

This directory contains shared libraries used by both backend route modules and frontend themes. The libraries are organized into two main categories based on their runtime environment.

## Backend-only Libraries (Node.js)

These modules are used by `routes/server.js` and other backend components:

**Data Access & Configuration:**
- `oc-reader.js` — Reads OpenClaw config, agents, sessions, memory, chat, crons, tasks, skills from filesystem. Enhanced workspace detection: reads from env > openclaw.json agents.defaults.workspace > fallback. Optimized cron reading via direct file access. Enhanced agent support: uses identity.name and identity.emoji from config, supports per-agent models, isDefault flag for main agents. Auto-detects built-in skills directory across platforms including nvm installations.
- `memory-manager.js` — F009 atomic JSON file operations for shared memory
- `model-config.js` — Model configuration and identity mapping
- `analytics.js` — Landing page analytics API (tracks page views, CTA clicks, signups)

**Network & Communication:**
- `proxy-client.js` — HTTP proxy helpers (proxyRequest, proxyFetch) + CORS utility
- `websocket-logs.js` — F002 WebSocket log streaming manager
- `mission-websocket.js` — F012 real-time mission WebSocket
- `notification-store.js` — F005 in-memory notification aggregator

**Agent Management:**
- `agent-bootstrapper.js` — Agent directory bootstrapper (creates dir structure, links shared context, distributes skills)
- `agent-lifecycle.js` — F010 persistent agent session management
- `shared-context-manager.js` — Shared context linking across agents (fleet/shared/ directory management)
- `skill-distributor.js` — Role-based skill symlink distribution (base + role skills from global pool)
- `skill-proposer.js` — AI-powered skill proposal engine
- `routines.js` — Theme-agnostic agent routine engine (decides WHAT agents do)
- `kpi-engine.js` — Maps OpenClaw session data to mood/energy metrics
- `task-pattern-tracker.js` — Task pattern detection and tracking

**Request Processing:**
- `intent-classifier.js` — F011 keyword-based request routing
- `request-router.js` — F011 routing middleware

**Autoevolve System:**
- `autoevolve-engine.js` — Autoevolve iteration engine (autonomous code improvement)
- `autoevolve-scheduler.js` — Autoevolve scheduling manager
- `autoevolve-scorers.js` — Autoevolve fitness scoring functions

## Frontend-only Libraries

These modules are loaded via script tags by themes and run in the browser:

**UI Components:**
- `activity-bubbles.js` — Agent activity bubble animations
- `agent-drag.js` — Drag-and-drop agent positioning
- `kanban-board.js` — Kanban board component for missions
- `theme-chat.js` — Chat widget component
- `theme-feedback.js` — Toast notifications + loading states

**Theme System:**
- `theme-auth.js` — Auth token management with demo mode support
- `theme-customize.js` — Theme customization panel (colors, layout)

**Data Bridge (unified across themes):**
- `spawnkit-sdk.js` — Unified SpawnKit SDK v1.0 with Agent OS naming, demo/live modes, event system
- `demo-data.js` — Centralized demo data with base + medieval extensions

## Static Assets

The lib directory also contains static asset directories:

- **`css/`** — Shared stylesheets and font files
- **`icons/`** — Icon sets and SVG graphics
- **`sprites/`** — Sprite sheets from Kenney assets for game-like UI elements

## Usage Patterns

**Backend modules** are imported using Node.js `require()` or `import` statements:
```javascript
const ocReader = require('./lib/oc-reader.js');
const memoryManager = require('./lib/memory-manager.js');
```

**Frontend modules** are loaded via HTML script tags in theme templates:
```html
<script src="/lib/theme-auth.js"></script>
<script src="/lib/activity-bubbles.js"></script>
```

## Cross-Platform Considerations

While most libraries are environment-specific, some shared utilities could potentially work in both Node.js and browser contexts. However, the current architecture maintains clear separation between backend and frontend code for better maintainability and security.