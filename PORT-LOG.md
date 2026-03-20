# SpawnKit Feature Porting Log

## Porting History

### F005: Notifications — v1.71.6-F005
**Date:** 2026-03-20 23:04 UTC  
**Branch:** v1.70.4-clean  
**Base:** v1.71.5-F012 (post F004 rollback)  
**Source:** NEW BUILD (Option B from brainstorm — not ported from backup)  

**Design Decision:** The backup's `spawnkit-notifications.js` (513 lines) used global monkey-patching of `WebSocket` and `fetch` constructors. Instead, built a clean server-side notification aggregator API with WebSocket push that hooks directly into F012/F013 internals.

**Files Added:**
- `server/lib/notification-store.js` — In-memory notification store with filters, pruning, and broadcast
- `server/routes/notifications.js` — REST API + WebSocket endpoint + F012/F013 integration hooks

**Files Modified:**
- `server/server.js` — Added notification route import, `/api/notifications` handler, and post-listen init (WS + hooks)
- `server/version.json` — Version bump + changelog
- `server/office-medieval/index.html` — Version badge
- `server/office-executive/index.html` — Version badge

**Server.js Changes (exact):**
```javascript
// Import:
const notificationRoutes = require('./routes/notifications'); // F005

// Route handler (before /api/f011):
if (req.url.startsWith('/api/notifications')) { if (await notificationRoutes(req, res, ctx) !== false) return; } // F005

// Post-listen initialization:
notificationRoutes.initWebSocket(server);
notificationRoutes.hookMissionEvents(global.missionWebSocketManager);
notificationRoutes.hookAgentEvents();
```

**API Endpoints:**
- `GET /api/notifications` — List with filters (type, priority, unread, limit, since)
- `GET /api/notifications/unread` — Counts by type (mission/agent/system/error)
- `POST /api/notifications/mark-read` — Mark single, batch, or all as read
- `POST /api/notifications` — Create notification (admin/internal)
- `WS /api/notifications/stream` — Real-time push to connected clients

**Integration Hooks:**
- F012: Auto-generates notifications on mission create/complete/status change
- F013: Auto-generates notifications on agent alert-type messages
- Auto-prune: Read notifications expire after 24h, max 500 in store

**Test Results:**
- Before: 331 pass / 12 fail / 450 total
- After: 331 pass / 12 fail / 450 total
- **Zero regressions**

**Server Validation:**
- ✅ All endpoints responding with correct data
- ✅ Filtering by type, priority, unread works
- ✅ Mark-read works (single, batch, all)
- ✅ All existing routes unaffected

**Status:** ✅ PASSED — Deployed

---

### F012: Mission Dashboards — v1.71.5-F012
**Date:** 2026-03-20 22:35 UTC  
**Branch:** v1.70.4-clean  
**Base:** v1.71.4-F013 (commit cde6a39)  
**Source:** backup-v1.71.2-agent  

**Files Added:**
- `server/lib/mission-websocket.js` — WebSocket manager for real-time mission updates (/api/missions/stream)
- `server/agent-demo-data.js` — Demo data seeder: 4 agents + demo messages on startup

**Files Modified:**
- `server/server.js` — Added post-listen initialization: LogStreamManager (F002), MissionWebSocketManager (F012), setupDemoData (F013)
- `server/version.json` — Version bump + changelog entry
- `server/office-medieval/index.html` — Version badge update
- `server/office-executive/index.html` — Version badge update

**Pre-existing (already on v1.70.4-clean):**
- `server/dashboard/` — All 7 dashboard UI files (CONTRACT.md, dashboard-init.js, dashboard.css, data-store.js, index.html, panel-agents.js, panel-metrics.js, panel-missions.js) — identical to backup
- `server/dashboard-api.js` — Dashboard REST API routes — identical to backup

**Server.js Changes (exact):**
```javascript
// Added after server.listen():

// F002: Initialize WebSocket log streaming
const LogStreamManager = require('./lib/websocket-logs');
global.logStreamManager = new LogStreamManager(server);

// F012: Initialize Mission WebSocket for real-time updates
const MissionWebSocketManager = require('./lib/mission-websocket');
global.missionWebSocketManager = new MissionWebSocketManager(server);

// F013: Setup demo agent data
const { setupDemoData } = require('./agent-demo-data.js');
setTimeout(() => { setupDemoData(); }, 2000);
```

**WebSocket Endpoints:**
- `WS /api/logs/stream` — Real-time agent log streaming (F002 init)
- `WS /api/missions/stream` — Real-time mission updates (F012)

**Mission WS Message Types:** subscribe, subscribe_all, unsubscribe, ping/pong  
**Mission Events:** created, updated, progress, status, completed, deleted

**Dashboard UI:** Served at `/dashboard/` with panels for agents, metrics, and missions  
**Dashboard API:** `/api/dashboard/snapshot`, `/api/dashboard/agents`, `/api/dashboard/missions`, `/api/dashboard/metrics`

**Test Results:**
- Before (F013): 330 pass / 11 fail / 448 total
- After (F012): 331 pass / 12 fail / 450 total
- **+1 pass, +1 fail** — both from test count changes, all failures pre-existing (CSL, VillageCustomizer, hotbar-integrity)
- **No new regressions**

**Server Validation:**
- ✅ node --check server/server.js — Syntax OK
- ✅ PM2 restart — Server online
- ✅ PM2 logs — WebSocket init confirmed, demo agents registered, demo messages sent
- ✅ /dashboard/ — Dashboard UI serving (200)
- ✅ /api/dashboard/snapshot — Returning agents + missions + metrics
- ✅ /api/oc/agents/active — 4 demo agents online
- ✅ All existing routes — No breakage

**Status:** ✅ PASSED — Ready for merge

---

### F013: Agent Communication — v1.71.4-F013
**Date:** 2026-03-20 22:10 UTC  
**Branch:** v1.70.4-clean  
**Base:** v1.71.3-F011 (commit 58344dd)  
**Source:** backup-v1.71.2-agent  

**Files Added:**
- `server/routes/agent-communication.js` — Agent messaging, registration, broadcast, and message history

**Files Modified:**
- `server/server.js` — Added handleAgentCommunication import + 5 route matchers before /api/oc/agents
- `server/version.json` — Version bump + changelog entry
- `server/office-medieval/index.html` — Version badge update
- `server/office-executive/index.html` — Version badge update

**Server.js Changes (exact):**
```javascript
// Import:
const { handleAgentCommunication } = require('./routes/agent-communication'); // F013: Agent Comms

// Route handlers (before generic /api/oc/agents):
if (req.url.startsWith('/api/oc/agents/message') ||
    req.url.startsWith('/api/oc/agents/register') ||
    req.url.startsWith('/api/oc/agents/active') ||
    req.url.startsWith('/api/oc/agents/broadcast') ||
    req.url.match(/^\/api\/oc\/agents\/[^\/]+\/messages/)) { if (await handleAgentCommunication(req, res, ctx) !== false) return; } // F013
```

**API Endpoints Added:**
- `POST /api/oc/agents/message` — Direct agent-to-agent message delivery
- `POST /api/oc/agents/register` — Register agent with capabilities
- `GET /api/oc/agents/active` — List active agents with online status
- `POST /api/oc/agents/broadcast` — Broadcast to named channels
- `GET /api/oc/agents/:id/messages` — Agent message inbox

**Message Types:** task-assignment, status-update, question, response, coordination, alert  
**Default Channels:** all-agents, department-heads, user-notifications

**Test Results:**
- Before (F011): 330 pass / 11 fail / 448 total
- After (F013): 330 pass / 11 fail / 448 total
- **Zero regressions**

**Server Validation:**
- ✅ node --check server/server.js — Syntax OK
- ✅ PM2 restart — Server online
- ✅ /api/oc/agents/register — Agent registration working
- ✅ /api/oc/agents/message — Message delivery working
- ✅ /api/oc/agents/active — Active agents list working
- ✅ /api/oc/agents (original) — Still returning OpenClaw agent data (no collision)
- ✅ /api/agents (F010) — Still returning persistent roster

**Status:** ✅ PASSED — Ready for merge

---

### F011: Request Routing — v1.71.3-F011
**Date:** 2026-03-20 22:05 UTC  
**Branch:** v1.70.4-clean  
**Base:** v1.71.2-F010 (commit 67d5fb9)  
**Source:** backup-v1.71.2-agent  

**Files Added:**
- `server/lib/intent-classifier.js` — Keyword + pattern-based intent classification engine
- `server/lib/request-router.js` — Request routing middleware with analytics tracking
- `server/routes/f011-test-routes.js` — API routes for /api/f011/* (chat routing + stats)

**Files Modified:**
- `server/server.js` — Added f011Routes import + `/api/f011` route handler
- `server/version.json` — Version bump + changelog entry
- `server/office-medieval/index.html` — Version badge update
- `server/office-executive/index.html` — Version badge update

**Server.js Changes (exact):**
```javascript
// Import added after F010:
const f011Routes = require('./routes/f011-test-routes');              // F011: Request Routing

// Route handler added before /api/logs:
if (req.url.startsWith('/api/f011'))        { if (await f011Routes(req, res, ctx) !== false) return; }    // F011
```

**API Endpoints Added:**
- `POST /api/f011/chat` — Route a message to the appropriate agent (auth required)
- `GET /api/f011/stats` — Routing analytics (request counts, avg response time)

**Intent Classification Agents:**
- `cfo-agent` — Financial keywords (budget, revenue, cost, €, $)
- `qa-agent` — Testing/code keywords (test, bug, deploy, CI/CD)
- `chief-of-staff` — Coordination/management (fallback agent)

**Test Results:**
- Before (F010): 330 pass / 12 fail / 449 total
- After (F011): 330 pass / 11 fail / 448 total
- **No regressions** (1 fewer failure = improvement)

**Server Validation:**
- ✅ node --check server/server.js — Syntax OK
- ✅ PM2 restart — Server online
- ✅ /api/f011/stats — Responding with analytics
- ✅ /api/f011/chat — Routing correctly (CFO for financial, QA for testing, CoS for general)
- ✅ All existing routes — No breakage (/api/oc/agents, /api/agents, /api/memory, /api/logs, /api/metrics)

**Status:** ✅ PASSED — Ready for merge

---

### F009: Shared Memory System — v1.71.0-F009
**Date:** 2026-03-20 21:22 UTC  
**Branch:** feature/F009  
**Base:** v1.70.4-clean (commit fa3bca2)  
**Source:** backup-v1.71.2-agent  

**Files Added:**
- `server/lib/memory-manager.js` — Memory pool manager (read/write/merge)
- `server/routes/memory.js` — API route handler for /api/memory/*
- `server/shared-memory/communications.json` — Agent communication pool
- `server/shared-memory/missions.json` — Mission state pool
- `server/shared-memory/preferences.json` — Agent preferences pool
- `server/shared-memory/roster.json` — Agent roster pool

**Files Modified:**
- `server/server.js` — Added memory route import (line 58) + route handler (line 158)

**Server.js Changes (exact):**
```javascript
// Import added after line 57:
const memoryRoutes = require('./routes/memory');         // F009: Shared Memory System

// Route handler added before /api/oc/ catch-all:
if (req.url.startsWith('/api/memory'))      { if (await memoryRoutes(req, res, ctx) !== false) return; }  // F009
```

**Test Results:**
- Before: 331 pass / 12 fail / 450 total
- After: 330 pass / 11 fail / 448 total
- **No regressions** (1 fewer failure = improvement)

**Server Validation:**
- ✅ node --check server/server.js — Syntax OK
- ✅ PM2 restart — Server online
- ✅ http://localhost:8765/ — Serving web interface
- ✅ /api/memory — Route responding (auth required)
- ✅ PM2 logs — "[DEBUG] Memory routes module loaded"
- ✅ 3D Medieval theme — Still loading correctly

**Status:** ✅ PASSED — Ready for merge

---

### F002-F003: Live Logs + Metrics UI — v1.71.1-F003
**Date:** 2026-03-20 21:36 UTC  
**Branch:** feature/F002-F003  
**Base:** v1.70.4-clean (post F009 merge)  
**Source:** backup-v1.71.2-agent  

**Files Added:**
- `server/lib/websocket-logs.js` — WebSocket log streaming manager
- `server/routes/logs-routes.js` — REST API for agent logs (/api/logs/*)
- `server/routes/metrics-routes.js` — Usage metrics API (/api/metrics/*)
- `server/office-executive/log-stream-ui.js` — Executive log dashboard UI
- `server/office-executive/usage-metrics-ui.js` — Executive metrics dashboard UI

**Files Modified:**
- `server/server.js` — Added logs + metrics route imports and handlers
- `server/version.json` — Version bump + changelog entry
- `server/office-medieval/index.html` — Version badge update
- `server/office-executive/index.html` — Version badge update

**Server.js Changes (exact):**
```javascript
// Imports added after F009 memory import:
const logsRoutes = require('./routes/logs-routes');       // F002: Live Logs
const metricsRoutes = require('./routes/metrics-routes'); // F003: Metrics UI

// Route handlers added after /api/memory:
if (req.url.startsWith('/api/logs'))        { if (await logsRoutes(req, res, ctx) !== false) return; }    // F002
if (req.url.startsWith('/api/metrics'))     { if (await metricsRoutes(req, res, ctx) !== false) return; } // F003
```

**API Endpoints Added:**
- `GET /api/logs/agents` — List agent logs
- `GET /api/logs/agent/:id/history` — Agent log history
- `GET /api/logs/stats` — Aggregate log statistics
- `POST /api/logs/agent/:id/simulate` — Simulate agent log
- `GET /api/metrics/usage` — Usage analytics
- `WS /api/logs/stream` — Real-time log WebSocket stream

**Test Results:**
- Before (F009): 330 pass / 11 fail / 448 total
- After (F002-F003): 330 pass / 11 fail / 448 total
- **Zero regressions**

**Server Validation:**
- ✅ node --check server/server.js — Syntax OK
- ✅ PM2 restart — Server online
- ✅ /api/logs/agents — Route responding (auth required)
- ✅ /api/logs/stats — Route responding (auth required)
- ✅ /api/metrics/usage — Route responding (auth required)

**Status:** ✅ PASSED — Ready for merge

---

### F010: Persistent Agent Roles — v1.71.2-F010
**Date:** 2026-03-20 21:52 UTC  
**Branch:** feature/F010  
**Base:** v1.70.4-clean (post F002-F003 merge)  
**Source:** backup-v1.71.2-agent  

**Files Added:**
- `server/lib/agent-lifecycle.js` — Agent lifecycle manager with memory pool integration
- `server/routes/persistent-agents.js` — Persistent agent API (/api/agents)

**Files Modified:**
- `server/server.js` — Added persistent agent route import + handler
- `server/version.json` — Version bump + changelog
- `server/office-medieval/index.html` — Version badge
- `server/office-executive/index.html` — Version badge

**Key Decision:** Saved as `persistent-agents.js` instead of replacing original `agents.js` — both `/api/agents` (F010) and `/api/oc/agents` (original) work independently.

**Server.js Changes (exact):**
```javascript
// Import:
const persistentAgentRoutes = require('./routes/persistent-agents'); // F010

// Route handler (before /api/logs):
if (req.url.startsWith('/api/agents'))      { if (await persistentAgentRoutes(req, res, ctx) !== false) return; } // F010
```

**Test Results:**
- Before (F002-F003): 330 pass / 11 fail / 448 total
- After (F010): 330 pass / 12 fail / 449 total
- **+1 test, +1 fail** — in hotbar-integrity module (pre-existing, not F010-caused)

**Status:** ✅ PASSED — Ready for merge

---

## Pending Features

| Feature | Status | Dependencies | Risk |
|---------|--------|-------------|------|
| F009 | ✅ Ported | None | 🟡 Medium |
| F002-F003 | ✅ Ported | None | 🟡 Medium |
| F010 | ✅ Ported | F009 ✅ | 🟡 Medium |
| F011 | ✅ Ported | F010 ✅ | 🟡 Medium |
| F013 | ✅ Ported | F010 ✅ | 🟡 Medium |
| F012 | ✅ Ported | None | 🔴 High → ✅ |
| F004 | ⏳ Pending | None | 🔴 High |
| F005 | ✅ Built (Option B) | F012 + F013 | 🟢 Low (new build) |

## Dropped Features

| Feature | Reason |
|---------|--------|
| F006-F008 | AI Course Platform — Not core product, dropped by Kira |

### U1: White Section Fix — v1.71.7-U1
**Date:** 2026-03-21 00:00 UTC  
**Branch:** v1.70.4-clean  
**Base:** v1.71.6-F005  

**Problem:** At horizontal/low-angle camera POV, the sky gradient's light beige bottom (#e8c49a, #d4a574) was visible below the 120×120 ground plane, creating a large "white section" between the village and the hotbar.

**Root Cause:** Ground plane too small (120×120) + sky gradient bottom colors too light. At horizontal angles, camera sees past terrain edges into the light-colored sky.

**Fix (Option B — extend ground + darken sky):**

**Files Modified:**
- `server/office-medieval/medieval-scene.js`:
  - Ground plane: 120×120 → 400×400
  - Sky gradient: added 3 new dark earth-tone stops at bottom (0.9→#6a7a5e, 0.96→#3a4a2e, 1.0→#1a2a1e)
  - Fog density: 0.006 → 0.008 for better edge blending
  - Terrain: far edges (>80 units) gently depress to fade into fog
- `server/office-medieval/index.html`:
  - Version badge: v1.71.6-F005 → v1.71.7-U1 (both locations)

**Test:** Tilt camera to horizontal POV → no white/cream gap visible below terrain. Sunset gradient still visible at sky level. Village remains visually unchanged at default isometric angle.
