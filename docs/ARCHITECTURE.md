# SpawnKit Architecture

This document provides a comprehensive technical overview of SpawnKit's architecture, component relationships, and system design patterns.

## Table of Contents

1. [System Overview](#system-overview)
2. [Server Architecture](#server-architecture)
3. [Route Module Pattern](#route-module-pattern)
4. [Library Layer](#library-layer)
5. [Theme Architecture](#theme-architecture)
6. [Data Flow](#data-flow)
7. [Feature System](#feature-system)
8. [Mission System](#mission-system)
9. [Authentication Flow](#authentication-flow)
10. [Full Dependency Graph](#full-dependency-graph)
11. [WebSocket Architecture](#websocket-architecture)
12. [Plugin System](#plugin-system)
13. [Blueprint System](#blueprint-system)
14. [Shared Memory](#shared-memory)
15. [Deployment Pipeline](#deployment-pipeline)

## System Overview

SpawnKit is an AI agent orchestration platform that provides immersive, themed environments for managing and visualizing agent workflows. The system is architected as a full-stack application with clear separation of concerns:

- **Backend:** Vanilla Node.js HTTP server with modular route handlers
- **Frontend:** Multiple themed UIs served as static files
- **Real-time:** WebSocket connections for live updates
- **Integration:** OpenClaw gateway for agent management
- **Persistence:** JSON-based shared memory and file system storage

### Core Design Principles

1. **Modularity:** Route-based architecture with pluggable components
2. **Theme Independence:** Frontend themes are self-contained and interchangeable  
3. **Real-time First:** WebSocket-driven updates for responsive UX
4. **No Build Step:** Vanilla JS/CSS for fast development cycles
5. **OpenClaw Integration:** Native support for OpenClaw agent framework

## Server Architecture

### Entry Point: `server.js`

The main server file (`server/server.js`) acts as the application bootstrap and request router. It follows this initialization pattern:

```
1. Load environment variables and config (PORT, WORKSPACE, OC_GATEWAY, etc.)
2. Initialize shared dependencies (oc-reader, proxy-client, mission-orchestrator)
3. Load all route modules via require()
4. Create HTTP server with sequential route delegation
5. Initialize WebSocket servers (logs F002, missions F012, notifications F005)
6. Serve static files (themes, assets) as fallback
7. Handle special routes like "/agent-management" redirecting to executive theme dashboard
```

### Context Passing Pattern

All route modules receive a shared context object containing initialized dependencies:

```javascript
const ctx = {
  OC_GATEWAY, OC_TOKEN, WORKSPACE, SESSIONS_FILE, MISSIONS_FILE, PORT,
  readBody, proxyRequest, proxyFetch, readJSON,
  missionOrch,
  getAgents, getSessions, getMemory, getChat, getConfig, getCrons,
  getTasks, getSkills, getLocalVersion, getLatestVersion,
  performUpdate, UPDATE_TOKEN,
};
```

This pattern ensures:
- Dependency injection without globals
- Consistent service access across routes
- Easy testing through context mocking
- Clear separation of concerns

### Route Loading

Routes are loaded dynamically from the `routes/` directory. Each route module exports an async function that:
- Receives `(req, res, ctx)` parameters
- Returns `false` if the route doesn't handle the request
- Returns `true` or handles the response directly if matched
- Uses URL pattern matching for routing decisions

## Route Module Pattern

Every route module in `server/routes/` follows this standardized pattern:

```javascript
// Example: routes/example.js
module.exports = async function exampleRoutes(req, res, ctx) {
  // Route matching by URL and method
  if (req.url === '/api/example' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return; // Handled
  }

  // Pattern matching with regex
  const match = req.url.match(/^\/api\/example\/([a-zA-Z0-9_-]+)$/);
  if (match && req.method === 'DELETE') {
    const id = match[1];
    // Handle DELETE /api/example/:id
    return;
  }

  return false; // Not handled by this route
};
```

### Route Module Responsibilities

| Route Module | Primary Endpoints | Features |
|--------------|------------------|----------|
| `agents.js` | `/api/oc/agents/*` | Agent CRUD, chat, configuration |
| `agent-communication.js` | `/api/oc/agents/message` | F013 inter-agent messaging |
| `auth.js` | `/api/auth/*` | Google OAuth, session validation |
| `autoevolve.js` | `/api/autoevolve/*` | Autoevolve session management |
| `channels.js` | `/api/oc/channels/*` | Channel verification, CRUD |
| `chat.js` | `/api/oc/chat`, `/api/brainstorm` | LLM chat, brainstorming |
| `deploy.js` | `/api/deploy/*` | Asset serving, git deployment |
| `f011-test-routes.js` | `/api/f011/*` | F011 request routing tests |
| `fleet.js` | `/api/fleet/*`, `/api/arena/*` | Fleet relay, arena management |
| `logs-routes.js` | `/api/logs/*` | F002 live log streaming |
| `memory.js` | `/api/memory/*` | F009 shared memory CRUD |
| `metrics-routes.js` | `/api/metrics/*` | F003 usage metrics |
| `missions.js` | `/api/oc/missions/*` | Mission CRUD, chat, lifecycle |
| `notifications.js` | `/api/notifications/*` | F005 notification system |
| `oc-data.js` | `/api/oc/*` | Skills, crons, tasks (catch-all) |
| `persistent-agents.js` | `/api/agents/*` | F010 persistent agent roles |
| `setup.js` | `/api/setup/*`, `/api/wizard/*` | Onboarding wizard |
| `skill-proposals.js` | `/api/skill-proposals/*` | AI-generated skill suggestions |
| `skills.js` | `/api/skills/*` | Skill assignment CRUD + sync |
| `subagent.js` | `/api/spawn-subagent` | Arena sub-agent spawning |
| `village.js` | `/api/oc/village/*` | U4 village persistence |
| `themes.js` | `/api/themes/*` | Theme auto-discovery + selector |
| `webhooks-lemonsqueezy.js` | `/webhooks/lemonsqueezy` | Payment webhooks |

## Library Layer

The `server/lib/` directory contains shared utilities organized into two categories:

### Backend-Only Libraries

These libraries run exclusively on the server and handle backend logic:

**Data Access & Configuration:**
- **`oc-reader.js`** — OpenClaw filesystem/config readers with enhanced agent identity support (name/emoji from config, per-agent models)
- **`proxy-client.js`** — HTTP proxy helpers, CORS utilities  
- **`memory-manager.js`** — F009 atomic shared memory operations
- **`model-config.js`** — Model configuration and identity mapping
- **`analytics.js`** — Landing page analytics API (tracks page views, CTA clicks, checkouts, signups with conversion metrics)

**Agent Management:**
- **`agent-bootstrapper.js`** — Agent directory bootstrapper (creates dir structure, links shared context, distributes skills)
- **`agent-lifecycle.js`** — F010 persistent agent session management
- **`shared-context-manager.js`** — Shared context linking across agents (fleet/shared/ directory management)
- **`skill-distributor.js`** — Role-based skill symlink distribution (base + role skills from global pool)
- **`skill-proposer.js`** — AI-powered skill proposal engine
- **`routines.js`** — Agent routine engine (theme-agnostic behaviors)
- **`kpi-engine.js`** — Agent KPI calculator (mood/energy metrics)
- **`task-pattern-tracker.js`** — Task pattern detection and tracking

**Request Processing:**
- **`intent-classifier.js`** — F011 keyword-based request routing
- **`request-router.js`** — F011 request routing middleware

**Real-time & Communication:**
- **`websocket-logs.js`** — F002 WebSocket log streaming
- **`mission-websocket.js`** — F012 real-time mission WebSocket
- **`notification-store.js`** — F005 in-memory notification aggregator

**Autoevolve System:**
- **`autoevolve-engine.js`** — Autoevolve iteration engine (autonomous code improvement)
- **`autoevolve-scheduler.js`** — Autoevolve scheduling manager
- **`autoevolve-scorers.js`** — Autoevolve fitness scoring functions

### Frontend-Only Libraries

These libraries are served to clients and handle UI interactions:

- **`activity-bubbles.js`** — Agent activity bubble animations
- **`agent-drag.js`** — Drag-and-drop agent positioning
- **`kanban-board.js`** — Kanban board component
- **`theme-auth.js`** — Auth token management
- **`theme-chat.js`** — Chat widget component
- **`theme-customize.js`** — Theme customization panel
- **`theme-feedback.js`** — Toast notifications + loading states

### Library Access Pattern

Frontend libraries are included via script tags in theme HTML files:

```html
<script src="/lib/theme-auth.js"></script>
<script src="/lib/theme-chat.js"></script>
<script src="/lib/activity-bubbles.js"></script>
```

Backend libraries are loaded via `require()` in route modules and server.js:

```javascript
const { getAgents, getSessions } = require('./lib/oc-reader');
const { proxyRequest, cors } = require('./lib/proxy-client');
const MemoryManager = require('./lib/memory-manager');
```

## Theme Architecture

Themes are standalone frontend applications served as static files from `server/office-*` directories. Each theme provides a complete UI experience while connecting to the same backend API.

### Theme Structure

Every theme follows this structure:
```
office-{theme-name}/
├── index.html           # Entry point
├── {theme}-engine.js    # Core theme logic
├── theme.json          # Theme metadata and configuration
├── modules/             # Feature modules (optional)
├── assets/              # Static assets (images, 3D models)
└── README.md           # Theme documentation
```

### Current Themes

| Theme | Status | Technology | Description |
|-------|--------|------------|-------------|
| **Executive** | ✅ Production | Vanilla JS/CSS | Professional 2D office interface |
| **Medieval** | ✅ Production | Three.js 3D | Immersive 3D medieval world |
| **City** | ✅ Production | Three.js 3D | Low-poly urban 3D city |
| **Medieval v2** | 🔄 In Progress | Three.js 3D | Enhanced medieval experience |
| **SimCity Nature** | 📋 Planned | TBD | Nature-themed city simulation |

### Theme Independence

Themes are completely self-contained:
- **Unified data layer** via SpawnKit SDK (`../lib/spawnkit-sdk.js`)
- **Shared scene modules** via `server/shared/` (scene-store, scene-registry, spatial-grid, event-bus)
- **Independent asset management** (CSS, images, 3D models)
- **Theme-specific UI patterns** and interactions
- **Centralized demo data** with theme-specific extensions

### Shared Scene Modules (`server/shared/`)

Theme-agnostic frontend modules used across 3D themes:

- **`scene-store.js`** — Flat node dictionary with dirty tracking + CRUD operations
- **`scene-registry.js`** — O(1) nodeId→Object3D mapping for instant lookups
- **`spatial-grid.js`** — Cell-based collision detection for object placement
- **`event-bus.js`** — Typed event emitter for decoupled scene communication
- **`setup-wizard-unified.js`** — Unified setup wizard (all themes)

### SpawnKit SDK Pattern

All themes now use the unified SpawnKit SDK (`spawnkit-sdk.js`) which provides:
- **Dual mode operation:** Live data (Electron/Relay) or demo data fallback
- **Agent OS naming system:** Standardized subagent naming with v2.0 architecture
- **Event system:** Real-time updates and change detection
- **Built-in OcStore:** Replaces external OcStore for session/cron/memory polling
- **Model identity integration:** Enhanced model visualization and metadata
- **Backwards compatibility:** Maintains existing API patterns while modernizing internals

## Data Flow

The system follows a clear data flow pattern from client to OpenClaw:

```
Client (Theme) 
  ↓ SpawnKit SDK
SpawnKit SDK (spawnkit-sdk.js)
  ↓ HTTP API calls / Built-in OcStore
HTTP API (routes) 
  ↓ Function calls
Library Layer (lib) 
  ↓ HTTP/File I/O
OpenClaw Gateway/Filesystem
```

### Request Flow

1. **Client Interaction:** User interacts with theme UI
2. **SpawnKit SDK:** Theme calls SpawnKit.api.* method
3. **HTTP Request:** SDK makes authenticated API call via built-in polling or direct fetch
4. **Route Handler:** Matching route module processes request
5. **Library Call:** Route delegates to appropriate lib function
6. **OpenClaw Integration:** Library interfaces with OpenClaw/filesystem
7. **Response Chain:** Data flows back through SDK event system

### Real-time Updates

For real-time features, WebSocket connections bypass the HTTP API:

```
Client (Theme)
  ↓ WebSocket connection
WebSocket Handlers (server.js)
  ↓ Event forwarding
WebSocket Libraries (lib/websocket-*.js)
  ↓ Data streaming
Backend Event Sources
```

## Feature System

SpawnKit organizes functionality using a structured feature system with two categories:

### F-Series Features (Backend)

| Feature | Name | Route File | Library File | Description |
|---------|------|------------|--------------|-------------|
| F002 | Live Log Streaming | `logs-routes.js` | `websocket-logs.js` | Real-time log streaming |
| F003 | Usage Metrics | `metrics-routes.js` | `analytics.js` | Usage analytics and metrics |
| F005 | Notification System | `notifications.js` | `notification-store.js` | In-app notifications |
| F009 | Shared Memory | `memory.js` | `memory-manager.js` | Atomic shared memory operations |
| F010 | Persistent Agents | `persistent-agents.js` | `agent-lifecycle.js` | Agent session persistence |
| F011 | Request Routing | `f011-test-routes.js` | `intent-classifier.js`, `request-router.js` | Intelligent request routing |
| F012 | Mission WebSocket | `missions.js` | `mission-websocket.js` | Real-time mission updates |
| F013 | Inter-agent Communication | `agent-communication.js` | — | Agent-to-agent messaging |

### U-Series Features (UI)

| Feature | Name | Description |
|---------|------|-------------|
| U4 | Village Persistence | Village customization and persistence across sessions |

### Feature Development Pattern

Each feature follows this development pattern:

1. **Route Handler:** API endpoints in `routes/{feature}.js`
2. **Library Logic:** Business logic in `lib/{feature}.js`
3. **Frontend Integration:** UI components in themes
4. **Testing:** Unit tests in `test/unit/{feature}.test.js`
5. **Documentation:** Feature docs in `docs/features/`

## Mission System

Missions are the core orchestration unit in SpawnKit, managing complex agent workflows with visual representation and real-time tracking.

### Mission Orchestrator

The `mission-orchestrator.js` module manages the complete mission lifecycle:

```javascript
class MissionOrchestrator {
  async createMission(missionData) {
    // 1. Validate mission structure
    // 2. Generate unique mission ID
    // 3. Initialize task tracking
    // 4. Create 3D representation (if medieval theme)
    // 5. Store in shared memory
    // 6. Emit creation events
  }

  async updateTask(missionId, taskId, update) {
    // 1. Atomic task update
    // 2. Emit real-time events
    // 3. Update 3D visualization
    // 4. Track completion metrics
  }
}
```

### Mission Structure

Missions follow a standardized JSON schema:

```javascript
{
  "id": "mission_12345",
  "name": "Feature Development",
  "goal": "Implement user authentication",
  "description": "Build OAuth integration...",
  "tasks": [
    {
      "id": "T1",
      "text": "Design auth flow",
      "status": "pending|in_progress|completed|failed",
      "assignedAgent": "AgentName",
      "subagentSessionId": null,
      "subtasks": [
        {
          "id": "T1.1", 
          "text": "Research OAuth providers",
          "status": "completed"
        }
      ]
    }
  ],
  "agents": ["Agent1", "Agent2"],
  "icon": "🎯",
  "source": "telegram|api|ui",
  "createdAt": "2026-03-21T10:00:00Z",
  "updatedAt": "2026-03-21T10:30:00Z"
}
```

### Mission Routes

The `missions.js` route handler provides comprehensive mission management:

- **`GET /api/oc/missions`** — List all missions
- **`POST /api/oc/missions/create`** — Create new mission
- **`GET /api/oc/missions/:id`** — Get mission details
- **`PATCH /api/oc/missions/:id`** — Update mission
- **`DELETE /api/oc/missions/:id`** — Delete mission
- **`PATCH /api/oc/missions/:id/tasks/:taskId`** — Update specific task
- **`POST /api/oc/missions/:id/chat`** — Mission-specific chat

### 3D Mission Houses (Medieval Theme)

In the medieval theme, missions are represented as 3D buildings:

```javascript
// medieval-mission-houses.js
class MissionHouse {
  constructor(mission) {
    this.mission = mission;
    this.geometry = new THREE.BoxGeometry(2, 3, 2);
    this.material = this.getMaterialByStatus();
    this.mesh = new THREE.Mesh(this.geometry, this.material);
  }

  getMaterialByStatus() {
    const statusColors = {
      pending: 0x888888,      // Gray
      in_progress: 0xffa500,  // Orange  
      completed: 0x00ff00,    // Green
      failed: 0xff0000        // Red
    };
    return new THREE.MeshBasicMaterial({ 
      color: statusColors[this.mission.status] 
    });
  }

  updateStatus(newStatus) {
    this.material = this.getMaterialByStatus();
    this.mesh.material = this.material;
  }
}
```

### Real-time Mission Updates

Mission updates are streamed via WebSocket using the F012 system:

```javascript
// Client subscription
missionWebSocket.subscribe('mission_12345', (update) => {
  if (update.type === 'task_updated') {
    updateTaskUI(update.taskId, update.data);
    updateMissionHouse(update.missionId);
  }
});

// Server broadcasting
missionWebSocket.broadcast('mission_12345', {
  type: 'task_updated',
  taskId: 'T1',
  data: { status: 'completed' }
});
```

## Authentication Flow

SpawnKit implements OAuth-based authentication with JWT session management:

### Authentication Steps

1. **Initial Request:** Client redirects to `/api/auth/google`
2. **OAuth Flow:** Google OAuth consent and callback
3. **Token Generation:** Server generates JWT with user claims
4. **Client Storage:** Frontend stores JWT in localStorage
5. **Request Authentication:** Bearer token sent with API requests
6. **Server Validation:** Routes validate JWT and extract user data

### Route-level Authentication

Routes check the `Authorization: Bearer <token>` header or validate origin for CSRF protection:

```javascript
// Common auth pattern in route modules
function requireAuth(req) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.replace('Bearer ', '');
  if (!token || token !== ctx.OC_TOKEN) return false;
  return true;
}

// Usage in route handler
if (!requireAuth(req)) {
  res.writeHead(401, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Unauthorized' }));
  return;
}
```

### Frontend Auth Integration

Frontend themes use the `theme-auth.js` IIFE library for token management via localStorage:

```javascript
// theme-auth.js stores token in localStorage
var token = localStorage.getItem('spawnkit-api-token') || '';

// Themes use the token for API requests
fetch('/api/oc/agents', {
  headers: { 'Authorization': 'Bearer ' + token }
});
```

## Full Dependency Graph

### Downward Dependencies (What each module imports)

```
server.js
├── mission-orchestrator.js
├── dashboard-api.js  
├── lib/oc-reader.js
├── lib/proxy-client.js
├── lib/websocket-logs.js
├── lib/mission-websocket.js
├── lib/notification-store.js
└── routes/* (23 route modules)
    ├── lib/memory-manager.js (routes/memory.js)
    ├── lib/agent-bootstrapper.js (routes/agents.js)
    ├── lib/agent-lifecycle.js (routes/persistent-agents.js)
    ├── lib/skill-distributor.js (routes/skills.js)
    ├── lib/skill-proposer.js (routes/skill-proposals.js)
    ├── lib/intent-classifier.js (routes/f011-test-routes.js)
    ├── lib/request-router.js (routes/f011-test-routes.js)
    ├── lib/analytics.js (routes/metrics-routes.js)
    ├── lib/autoevolve-engine.js (routes/autoevolve.js)
    └── mission-orchestrator.js (routes/missions.js)

mission-orchestrator.js
├── lib/memory-manager.js
├── lib/mission-websocket.js
└── lib/oc-reader.js

lib/agent-bootstrapper.js
├── lib/shared-context-manager.js
└── lib/skill-distributor.js

lib/request-router.js
└── lib/intent-classifier.js

Themes (Frontend)
office-executive/index.html
├── app.js
├── main.js
├── modules/*.js
├── ../lib/spawnkit-sdk.js
└── ../lib/demo-data.js

office-medieval/index.html  
├── medieval-game-engine.js
├── medieval-world.js
├── medieval-*.js
├── ../lib/spawnkit-sdk.js
└── ../lib/demo-data.js (with medieval extensions)

office-city/index.html
├── city-game-engine.js
├── city-world.js
├── city-*.js
├── ../shared/scene-store.js, scene-registry.js, spatial-grid.js, event-bus.js
├── ../lib/spawnkit-sdk.js
└── ../lib/demo-data.js
```

### Upward Dependencies (What depends on each module)

```
lib/proxy-client.js ← server.js, all route modules
lib/oc-reader.js ← server.js, routes/oc-data.js, mission-orchestrator.js
lib/memory-manager.js ← routes/memory.js, mission-orchestrator.js
lib/agent-bootstrapper.js ← routes/agents.js
lib/shared-context-manager.js ← lib/agent-bootstrapper.js, routes/memory.js
lib/skill-distributor.js ← lib/agent-bootstrapper.js, routes/skills.js
lib/skill-proposer.js ← routes/skill-proposals.js
lib/agent-lifecycle.js ← routes/persistent-agents.js
lib/intent-classifier.js ← lib/request-router.js
lib/request-router.js ← routes/f011-test-routes.js
lib/websocket-logs.js ← server.js
lib/mission-websocket.js ← server.js, mission-orchestrator.js
lib/notification-store.js ← routes/notifications.js
lib/analytics.js ← routes/metrics-routes.js
lib/autoevolve-engine.js ← routes/autoevolve.js
mission-orchestrator.js ← server.js, routes/missions.js
```

### Critical Path Analysis

**Most Critical Components** (high dependency count):
1. `lib/oc-reader.js` — Core OpenClaw integration
2. `lib/proxy-client.js` — HTTP utilities used by all routes
3. `mission-orchestrator.js` — Mission system backbone
4. `server.js` — Application entry point

**Leaf Components** (no dependencies):
- Theme files (`office-*/index.html`)
- Static assets (`assets/*`, `lib/css/*`)
- Configuration files (`package.json`, `ecosystem.config.js`)

## WebSocket Architecture

SpawnKit implements real-time communication through three specialized WebSocket managers:

### WebSocket Systems

| System | Library | Purpose | Route Integration |
|--------|---------|---------|------------------|
| **Logs** | `websocket-logs.js` | F002 live log streaming | `logs-routes.js` |
| **Missions** | `mission-websocket.js` | F012 mission updates | `missions.js` |
| **Notifications** | `notification-store.js` | F005 notification system | `notifications.js` |

### WebSocket Initialization

WebSockets are initialized in `server.js` after the HTTP server starts listening:

```javascript
// server.js — WebSocket setup (after server.listen)
const LogStreamManager = require('./lib/websocket-logs');
global.logStreamManager = new LogStreamManager(server);

const MissionWebSocketManager = require('./lib/mission-websocket');
global.missionWebSocketManager = new MissionWebSocketManager(server);

// Notifications hook into mission + agent events
notificationRoutes.initWebSocket(server);
notificationRoutes.hookMissionEvents(global.missionWebSocketManager);
notificationRoutes.hookAgentEvents();
```

Each WebSocket manager attaches to the existing HTTP server instance (no separate ports). They handle upgrade requests internally based on URL path.

## Plugin System

The plugin system (`plugins/plugins-server.js`) provides extensibility for custom functionality:

### Plugin Architecture

The plugin system is managed by `plugins/plugins-server.js`. It provides a framework for extending SpawnKit's capabilities through modular plugins.

The plugin system is still evolving. See `server/plugins/README.md` for current implementation details.

## Blueprint System

Agent blueprints provide pre-configured agent templates with skills, memory, and behavior patterns:

### Blueprint Structure

```
server/blueprints/
├── lord-commander/
│   ├── MEMORY.md                    # Agent personality, context, behavioral instructions
│   └── skills/                      # Agent-specific skill overrides
│       ├── large-build/SKILL.md
│       ├── systematic-debugging/SKILL.md
│       ├── two-stage-review/SKILL.md
│       └── verify-before-done/SKILL.md
└── personal-assistant/
    ├── MEMORY.md
    └── skills/
        └── verify-before-done/SKILL.md
```

### Blueprint Contents

Each blueprint provides preconfigured OpenClaw agent files:

- **MEMORY.md** — Agent personality, role definition, communication style, and operational parameters (the agent reads this as its memory/context)
- **skills/** — Skill SKILL.md files that define specialized behaviors with trigger conditions

### Blueprint Integration

Blueprints are used by the setup wizard (`routes/setup.js`) to bootstrap new agents. The wizard copies blueprint files to the new agent's workspace directory, creating a ready-to-use agent configuration.

## Shared Memory

The F009 shared memory system provides atomic, persistent storage for runtime data:

### Shared Memory Files

```
server/shared-memory/
├── communications.json    # Inter-agent messages
├── missions.json         # Mission state and tasks
├── preferences.json      # User and system preferences  
└── roster.json          # Agent roster and status
```

### Memory Manager

The `memory-manager.js` library (`lib/memory-manager.js`) provides atomic JSON file operations for the shared-memory directory. It uses write-to-temp + rename pattern to prevent corruption on concurrent access.

### Memory Usage

Routes access shared memory via the memory API endpoints (`routes/memory.js`), which delegate to the memory manager for safe read/write operations on the JSON files in `shared-memory/`.

## Deployment Pipeline

### Production Deployment

SpawnKit uses a multi-stage deployment pipeline:

1. **GitHub Actions CI/CD** (`.github/workflows/`)
   - `ci.yml` — Run test suite on push/PR
   - `deploy.yml` — Auto-deploy to production
   - `deploy-hetzner.yml.disabled` — Disabled Hetzner-specific deployment
   - `pr-check.yml` — PR validation checks

2. **Deploy Script** (`deploy.sh`)
   - Branch protection (refuses non-main unless `--force`)
   - Git pull with `--ff-only`
   - Rsync from repo to live directory
   - Health check with timeout
   - Automatic backup management (max 3 backups)

3. **Process Management** (PM2)
   ```javascript
   // ecosystem.config.js
   module.exports = {
     apps: [{
       name: 'spawnkit',
       script: 'server/server.js',
       instances: 1,
       env: {
         NODE_ENV: 'production',
         PORT: 8765
       }
     }]
   };
   ```

4. **Reverse Proxy** (Caddy)
   ```
   app.spawnkit.ai {
     reverse_proxy localhost:8765
     encode gzip
     header X-Frame-Options SAMEORIGIN
   }
   ```

### Environment Configuration

| Environment | URL | Description |
|-------------|-----|-------------|
| **Development** | `localhost:8765` | Local development server |
| **Production** | `app.spawnkit.ai` | Production application (Hetzner) |

### Monitoring

Production monitoring includes:
- **PM2 monitoring** for process health (`pm2 monit`)
- **Log aggregation** via F002 log streaming
- **Error tracking** through F005 notification system
- **Usage metrics** via F003 analytics

---

This architecture documentation covers SpawnKit's design, implementation patterns, and system organization. For API endpoint details, see `docs/API.md`. For per-directory documentation, each folder contains its own `README.md`.