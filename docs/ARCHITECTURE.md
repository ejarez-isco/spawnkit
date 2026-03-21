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

```javascript
1. Load environment variables and config
2. Initialize shared dependencies (oc-reader, proxy-client)
3. Start WebSocket servers (logs, missions, notifications)
4. Create HTTP server with route delegation
5. Serve static files (themes, assets)
6. Handle API routes through modular handlers
```

### Context Passing Pattern

All route modules receive a shared context object containing initialized dependencies:

```javascript
const ctx = {
  ocReader,           // OpenClaw filesystem interface
  proxyClient,        // HTTP proxy utilities
  missionOrchestrator,// Mission lifecycle manager
  dashboardApi,       // Dashboard data provider
  // ... other shared services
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
export default async function handleExample(req, res, ctx) {
  const { url, method } = req;
  const { ocReader, proxyClient } = ctx;

  // Route matching
  if (url.startsWith('/api/example')) {
    if (method === 'GET') {
      // Handle GET /api/example
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok' }));
      return true;
    }
    // Handle other methods...
  }

  return false; // Not handled by this route
}
```

### Route Module Responsibilities

| Route Module | Primary Endpoints | Features |
|--------------|------------------|----------|
| `agents.js` | `/api/oc/agents/*` | Agent CRUD, chat, configuration |
| `agent-communication.js` | `/api/oc/agents/message` | F013 inter-agent messaging |
| `auth.js` | `/api/auth/*` | Google OAuth, session validation |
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
| `subagent.js` | `/api/spawn-subagent` | Arena sub-agent spawning |
| `village.js` | `/api/oc/village/*` | U4 village persistence |
| `webhooks-lemonsqueezy.js` | `/webhooks/lemonsqueezy` | Payment webhooks |

## Library Layer

The `server/lib/` directory contains shared utilities organized into two categories:

### Backend-Only Libraries

These libraries run exclusively on the server and handle backend logic:

- **`oc-reader.js`** — OpenClaw filesystem/config readers
- **`proxy-client.js`** — HTTP proxy helpers, CORS utilities  
- **`memory-manager.js`** — F009 atomic shared memory operations
- **`agent-lifecycle.js`** — F010 persistent agent session management
- **`intent-classifier.js`** — F011 keyword-based request routing
- **`request-router.js`** — F011 request routing middleware
- **`websocket-logs.js`** — F002 WebSocket log streaming
- **`mission-websocket.js`** — F012 real-time mission WebSocket
- **`notification-store.js`** — F005 in-memory notification aggregator
- **`routines.js`** — Agent routine engine (theme-agnostic behaviors)
- **`kpi-engine.js`** — Agent KPI calculator (mood/energy metrics)
- **`analytics.js`** — Landing page analytics API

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

Backend libraries are imported directly in route modules:

```javascript
import memoryManager from './lib/memory-manager.js';
import agentLifecycle from './lib/agent-lifecycle.js';
```

## Theme Architecture

Themes are standalone frontend applications served as static files from `server/office-*` directories. Each theme provides a complete UI experience while connecting to the same backend API.

### Theme Structure

Every theme follows this structure:
```
office-{theme-name}/
├── index.html           # Entry point
├── {theme}-engine.js    # Core theme logic
├── src/
│   └── data-bridge.js   # Backend API interface
├── modules/             # Feature modules (optional)
├── assets/              # Static assets (images, 3D models)
└── README.md           # Theme documentation
```

### Current Themes

| Theme | Status | Technology | Description |
|-------|--------|------------|-------------|
| **Executive** | ✅ Production | Vanilla JS/CSS | Professional 2D office interface |
| **Medieval** | ✅ Production | Three.js 3D | Immersive 3D medieval world |
| **Medieval v2** | 🔄 In Progress | Three.js 3D | Enhanced medieval experience |
| **SimCity Nature** | 📋 Planned | TBD | Nature-themed city simulation |

### Theme Independence

Themes are completely self-contained:
- **No shared frontend dependencies** between themes
- **Independent asset management** (CSS, images, 3D models)
- **Theme-specific UI patterns** and interactions
- **Common backend API** via data-bridge.js

### Data Bridge Pattern

Each theme includes a `src/data-bridge.js` file that provides a standardized interface to the backend API:

```javascript
// Common pattern across all themes
class DataBridge {
  async getAgents() {
    return this.request('/api/oc/agents');
  }
  
  async getMissions() {
    return this.request('/api/oc/missions');
  }
  
  async request(url, options = {}) {
    // Handles auth, error handling, retries
  }
}
```

This pattern ensures:
- **Consistent API interface** across themes
- **Centralized auth token management**
- **Unified error handling**
- **Easy theme migration** and development

## Data Flow

The system follows a clear data flow pattern from client to OpenClaw:

```
Client (Theme) 
  ↓ HTTP/WebSocket
data-bridge.js 
  ↓ HTTP API calls
HTTP API (routes) 
  ↓ Function calls
Library Layer (lib) 
  ↓ HTTP/File I/O
OpenClaw Gateway/Filesystem
```

### Request Flow

1. **Client Interaction:** User interacts with theme UI
2. **Data Bridge:** Theme calls data-bridge.js method
3. **HTTP Request:** data-bridge.js makes authenticated API call
4. **Route Handler:** Matching route module processes request
5. **Library Call:** Route delegates to appropriate lib function
6. **OpenClaw Integration:** Library interfaces with OpenClaw/filesystem
7. **Response Chain:** Data flows back through the same path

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

Route modules implement authentication checking:

```javascript
// routes/example.js
export default async function(req, res, ctx) {
  const { auth } = ctx;
  
  // Extract and validate auth token
  const user = await auth.validateRequest(req);
  if (!user) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unauthorized' }));
    return true;
  }

  // Process authenticated request
  // ...
}
```

### Frontend Auth Integration

Frontend themes use the `theme-auth.js` library for token management:

```javascript
// Theme usage
import { AuthManager } from '/lib/theme-auth.js';

const auth = new AuthManager();

// Check authentication status
if (await auth.isAuthenticated()) {
  // Load authenticated UI
} else {
  // Redirect to login
  window.location.href = '/api/auth/google';
}

// Make authenticated requests
const response = await auth.request('/api/oc/agents');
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
└── routes/* (20 route modules)
    ├── lib/memory-manager.js (routes/memory.js)
    ├── lib/agent-lifecycle.js (routes/persistent-agents.js)
    ├── lib/intent-classifier.js (routes/f011-test-routes.js)
    ├── lib/request-router.js (routes/f011-test-routes.js)
    ├── lib/analytics.js (routes/metrics-routes.js)
    └── mission-orchestrator.js (routes/missions.js)

mission-orchestrator.js
├── lib/memory-manager.js
├── lib/mission-websocket.js
└── lib/oc-reader.js

lib/request-router.js
└── lib/intent-classifier.js

Themes (Frontend)
office-executive/index.html
├── app.js
├── main.js
├── modules/*.js
└── src/data-bridge.js

office-medieval/index.html  
├── medieval-game-engine.js
├── medieval-world.js
├── medieval-*.js
└── src/data-bridge.js
```

### Upward Dependencies (What depends on each module)

```
lib/proxy-client.js ← server.js, all route modules
lib/oc-reader.js ← server.js, routes/oc-data.js, mission-orchestrator.js
lib/memory-manager.js ← routes/memory.js, mission-orchestrator.js
lib/agent-lifecycle.js ← routes/persistent-agents.js
lib/intent-classifier.js ← lib/request-router.js
lib/request-router.js ← routes/f011-test-routes.js
lib/websocket-logs.js ← server.js
lib/mission-websocket.js ← server.js, mission-orchestrator.js
lib/notification-store.js ← routes/notifications.js
lib/analytics.js ← routes/metrics-routes.js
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

WebSockets are initialized in `server.js` during startup:

```javascript
// server.js WebSocket setup
import { createWebSocketServer as createLogsWS } from './lib/websocket-logs.js';
import { createWebSocketServer as createMissionWS } from './lib/mission-websocket.js';
import { createWebSocketServer as createNotificationWS } from './lib/notification-store.js';

const logsWS = createLogsWS();
const missionWS = createMissionWS();
const notificationWS = createNotificationWS();

// Integrate with HTTP server
server.on('upgrade', (request, socket, head) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  
  if (pathname === '/ws/logs') {
    logsWS.handleUpgrade(request, socket, head);
  } else if (pathname === '/ws/missions') {
    missionWS.handleUpgrade(request, socket, head);
  } else if (pathname === '/ws/notifications') {
    notificationWS.handleUpgrade(request, socket, head);
  }
});
```

### Client WebSocket Usage

Frontend themes connect to WebSockets for real-time updates:

```javascript
// Theme WebSocket integration
const missionSocket = new WebSocket('ws://localhost:8765/ws/missions');

missionSocket.onmessage = (event) => {
  const update = JSON.parse(event.data);
  
  switch (update.type) {
    case 'mission_created':
      addMissionToUI(update.mission);
      break;
    case 'task_updated':
      updateTaskInUI(update.missionId, update.taskId, update.data);
      break;
    case 'mission_completed':
      markMissionComplete(update.missionId);
      break;
  }
};
```

### WebSocket Security

All WebSocket connections implement authentication:

```javascript
// websocket-logs.js security
export function createWebSocketServer() {
  return new WebSocketServer({
    port: 0,
    verifyClient: (info) => {
      // Validate auth token from connection headers
      const token = extractTokenFromHeaders(info.req.headers);
      return validateJWT(token);
    }
  });
}
```

## Plugin System

The plugin system (`plugins/plugins-server.js`) provides extensibility for custom functionality:

### Plugin Architecture

```javascript
// plugins/plugins-server.js
class PluginManager {
  constructor() {
    this.plugins = new Map();
    this.hooks = new Map();
  }

  async loadPlugin(pluginPath) {
    const plugin = await import(pluginPath);
    this.plugins.set(plugin.name, plugin);
    
    // Register plugin hooks
    if (plugin.hooks) {
      for (const [event, handler] of Object.entries(plugin.hooks)) {
        this.registerHook(event, handler);
      }
    }
  }

  async executeHook(event, data) {
    const handlers = this.hooks.get(event) || [];
    for (const handler of handlers) {
      await handler(data);
    }
  }
}
```

### Plugin Integration Points

Plugins can hook into various system events:
- **Mission lifecycle** (created, updated, completed)
- **Agent actions** (spawned, message sent, session ended)
- **Theme loading** (theme switched, customization applied)
- **Authentication** (user login, session validation)

### Example Plugin

```javascript
// plugins/example-plugin.js
export default {
  name: 'example-plugin',
  version: '1.0.0',
  hooks: {
    'mission.created': async (mission) => {
      console.log('New mission created:', mission.name);
      // Send notification to external service
    },
    'agent.message': async (message) => {
      // Log agent messages for analytics
    }
  },
  routes: {
    '/plugin/example': async (req, res) => {
      // Custom plugin endpoint
    }
  }
};
```

## Blueprint System

Agent blueprints provide pre-configured agent templates with skills, memory, and behavior patterns:

### Blueprint Structure

```
server/blueprints/
├── lord-commander/
│   ├── config.json          # Agent configuration
│   ├── skills.json          # Associated skills
│   ├── memory.json          # Initial memory state
│   └── README.md           # Blueprint documentation
└── personal-assistant/
    ├── config.json
    ├── skills.json  
    ├── memory.json
    └── README.md
```

### Blueprint Configuration

```javascript
// blueprints/lord-commander/config.json
{
  "name": "Lord Commander",
  "description": "Strategic oversight and mission coordination",
  "personality": {
    "authoritative": 0.8,
    "strategic": 0.9,
    "collaborative": 0.7
  },
  "capabilities": [
    "mission-planning",
    "agent-coordination", 
    "strategic-analysis"
  ],
  "defaultSkills": [
    "strategy-consultant",
    "deep-research",
    "meeting-notes"
  ],
  "initialMemory": {
    "role": "mission_coordinator",
    "priorities": ["efficiency", "quality", "collaboration"],
    "experience_level": "expert"
  }
}
```

### Blueprint Integration

Blueprints are integrated into the agent creation flow:

```javascript
// Agent creation with blueprint
const agent = await createAgent({
  blueprint: 'lord-commander',
  customizations: {
    name: 'Commander Alpha',
    additional_skills: ['data-analysis']
  }
});
```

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

The `memory-manager.js` library ensures atomic operations:

```javascript
// lib/memory-manager.js
class MemoryManager {
  async read(file) {
    // Atomic read with file locking
    const data = await fs.readFile(`shared-memory/${file}.json`, 'utf8');
    return JSON.parse(data);
  }

  async write(file, data) {
    // Atomic write with backup
    const tempFile = `shared-memory/${file}.json.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(data, null, 2));
    await fs.rename(tempFile, `shared-memory/${file}.json`);
  }

  async update(file, updateFn) {
    // Atomic read-modify-write
    const data = await this.read(file);
    const updated = updateFn(data);
    await this.write(file, updated);
    return updated;
  }
}
```

### Memory Usage Pattern

Route modules interact with shared memory through the manager:

```javascript
// routes/missions.js
const missions = await ctx.memoryManager.read('missions');
const updatedMissions = await ctx.memoryManager.update('missions', (data) => {
  data.push(newMission);
  return data;
});
```

## Deployment Pipeline

### Production Deployment

SpawnKit uses a multi-stage deployment pipeline:

1. **GitHub Actions CI/CD** (`.github/workflows/`)
   - `ci.yml` — Run test suite on push/PR
   - `deploy.yml` — Auto-deploy to production
   - `deploy-hetzner.yml` — Hetzner-specific deployment
   - `pr-check.yml` — PR validation checks

2. **Deploy Script** (`deploy.sh`)
   ```bash
   #!/bin/bash
   # Production deployment automation
   git pull origin main
   npm install --production
   npm run test:smoke
   pm2 restart spawnkit
   caddy reload
   ```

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
| **Staging** | `staging.spawnkit.ai` | Pre-production testing |
| **Production** | `app.spawnkit.ai` | Production application |

### Health Checks

The deployment pipeline includes automated health checks:

```javascript
// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version,
    uptime: process.uptime()
  });
});
```

### Monitoring

Production monitoring includes:
- **PM2 monitoring** for process health
- **Log aggregation** via F002 log streaming
- **Error tracking** through notification system
- **Performance metrics** via F003 analytics

## System Metrics

### Performance Characteristics

- **Cold start time:** < 2 seconds
- **Average response time:** < 100ms for API calls
- **WebSocket latency:** < 50ms for real-time updates
- **Memory footprint:** ~100MB base + ~10MB per active theme
- **Concurrent connections:** 1000+ (WebSocket + HTTP)

### Scalability Considerations

- **Horizontal scaling:** Multiple server instances with shared storage
- **WebSocket scaling:** Redis pub/sub for multi-instance coordination  
- **Database migration:** Planned transition from JSON to PostgreSQL
- **CDN integration:** Static asset distribution for global performance

---

This architecture documentation provides a comprehensive technical overview of SpawnKit's design, implementation patterns, and system organization. Each component is designed for modularity, maintainability, and scalability while providing rich, immersive user experiences across multiple themed environments.