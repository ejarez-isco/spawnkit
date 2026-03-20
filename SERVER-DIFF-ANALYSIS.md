# SpawnKit Server.js Diff Analysis

**Analysis Date:** March 20, 2026  
**Source:** git diff ba7f5e7..backup-v1.71.2-agent -- server/server.js  
**Purpose:** Document exact server.js integration requirements per feature

---

## Complete Server.js Diff Breakdown

### Line-by-Line Changes

#### 1. Port Configuration Change
```diff
- const PORT = parseInt(process.env.PORT || '8765');
+ const PORT = parseInt(process.env.PORT || "8767");
```
**Impact:** Changes default port from 8765 to 8767  
**Features:** Global change (not feature-specific)  
**Risk:** Could break production if hardcoded references exist  
**Action:** **SKIP** - Keep production port 8765

---

#### 2. Import Section Changes (Lines 49-58)

**Original imports:**
```javascript
const authRoutes = require('./routes/auth');
const fleetRoutes = require('./routes/fleet');
const deployRoutes = require('./routes/deploy');
const channelRoutes = require('./routes/channels');
const agentRoutes = require('./routes/agents');
const chatRoutes = require('./routes/chat');
const missionRoutes = require('./routes/missions');
const setupRoutes = require('./routes/setup');
const ocDataRoutes = require('./routes/oc-data');
const subagentRoutes = require('./routes/subagent');
```

**Modified imports:**
```javascript
const authRoutes = require('./routes/auth');
const fleetRoutes = require('./routes/fleet');
const deployRoutes = require('./routes/deploy');
const channelRoutes = require('./routes/channels');
const chatRoutes = require('./routes/chat');
const missionRoutes = require('./routes/missions');
const setupRoutes = require('./routes/setup');
const ocDataRoutes = require('./routes/oc-data');
const subsubagentRoutes = require('./routes/subagent');  // F010: Rename
const memoryRoutes = require("./routes/memory");  // F009: Add
const persistentAgentRoutes = require("./routes/agents");  // F010: Add
const f011Routes = require("./routes/f011-test-routes");  // F011: Add
const { handleAgentCommunication } = require('./routes/agent-communication');  // F013: Add
const LogStreamManager = require("./lib/websocket-logs");  // F002: Add

const logsRoutes = require("./routes/logs-routes");  // F002: Add
const metricsRoutes = require("./routes/metrics-routes");  // F003: Add
```

**Feature Mapping:**
- **F009:** `const memoryRoutes = require("./routes/memory");`
- **F010:** 
  - `const subsubagentRoutes = require('./routes/subagent');` (rename)
  - `const persistentAgentRoutes = require("./routes/agents");` (replace)
- **F011:** `const f011Routes = require("./routes/f011-test-routes");`
- **F013:** `const { handleAgentCommunication } = require('./routes/agent-communication');`
- **F002:** 
  - `const LogStreamManager = require("./lib/websocket-logs");`
  - `const logsRoutes = require("./routes/logs-routes");`
- **F003:** `const metricsRoutes = require("./routes/metrics-routes");`

---

#### 3. Request Logging Addition (Line 112)
```diff
const server = http.createServer(async (req, res) => {
+  console.log("[SERVER] Request:", req.method, req.url);
  cors(res);
```
**Impact:** Adds request logging  
**Features:** Global debugging (not feature-specific)  
**Risk:** Could increase log noise in production  
**Action:** **OPTIONAL** - Add if debugging needed

---

#### 4. Route Handler Changes (Lines 152-174)

**Original route handlers:**
```javascript
if (req.url.startsWith('/api/oc/agents') ||
    req.url.startsWith('/api/oc/mcp'))     { if (await agentRoutes(req, res, ctx) !== false) return; }
if (req.url.startsWith('/api/spawn') ||
    req.url.startsWith('/api/subagent'))   { if (await subagentRoutes(req, res, ctx) !== false) return; }
```

**Modified route handlers:**
```javascript
// F013: Agent Communication Routes (MUST come first)
if (req.url.startsWith('/api/oc/agents/message') ||
    req.url.startsWith('/api/oc/agents/register') ||
    req.url.startsWith('/api/oc/agents/active') ||
    req.url.startsWith('/api/oc/agents/broadcast') ||
    req.url.match(/^\/api\/oc\/agents\/[^\/]+\/messages/)) { 
  if (await handleAgentCommunication(req, res, ctx) !== false) return; 
}

// Existing OC agents route (renamed to subsubagentRoutes)
if (req.url.startsWith('/api/oc/agents') ||
    req.url.startsWith('/api/oc/mcp'))     { if (await subsubagentRoutes(req, res, ctx) !== false) return; }

// F009: Memory Routes
if (req.url.startsWith("/api/memory"))     { if (await memoryRoutes(req, res, ctx) !== false) return; }

// F010: Persistent Agents Routes  
if (req.url.startsWith("/api/agents"))     { if (await persistentAgentRoutes(req, res, ctx) !== false) return; }

// F011: Request Routing Routes
if (req.url.startsWith("/api/f011"))       { if (await f011Routes(req, res, ctx) !== false) return; }

// F002: Live Logs Routes
if (req.url.startsWith("/api/logs"))       { if (await logsRoutes(req, res, ctx) !== false) return; }

// F003: Metrics Routes
if (req.url.startsWith("/api/metrics"))    { if (await metricsRoutes(req, res, ctx) !== false) return; }

// Existing subagent route (renamed to subsubagentRoutes) 
if (req.url.startsWith('/api/spawn') ||
    req.url.startsWith('/api/subagent'))   { if (await subsubagentRoutes(req, res, ctx) !== false) return; }
```

**Critical Ordering:**
1. **F013** agent communication routes MUST come before existing `/api/oc/agents` routes
2. All new routes come after channel routes but before OC data routes
3. **Route conflicts:** `/api/agents` (F010) vs `/api/oc/agents` (existing) - NO CONFLICT

---

#### 5. Error Handling Enhancement (Lines 212-214)
```diff
// Only fallback to executive index.html for extensionless paths
+ if (filePath.startsWith("/api/")) { 
+   res.writeHead(404, {"Content-Type": "application/json"}); 
+   res.end(JSON.stringify({error: "API endpoint not found"})); 
+   return; 
+ }
fs.readFile(path.join(STATIC_DIR, 'office-executive', 'index.html'), ...
```
**Impact:** Better API error handling  
**Features:** Global improvement  
**Risk:** Minimal  
**Action:** **INCLUDE** - Good practice

---

#### 6. Startup Logging Update (Line 233)
```diff
- console.log(`   Routes: ${['auth','fleet','deploy','channels','agents','chat','missions','setup','oc-data','subagent'].join(', ')}`);
+ console.log(`   Routes: ${['auth','fleet','deploy','channels','agents','chat','missions','setup','oc-data','memory','persistent-agents','subagent'].join(', ')}`);
```
**Impact:** Updates route listing  
**Features:** Informational  
**Action:** **UPDATE** per features added

---

#### 7. WebSocket Initialization (Lines 235-237)
```javascript
// F002: Initialize WebSocket log streaming
global.logStreamManager = new LogStreamManager(server);
console.log("📡 WebSocket log streaming enabled");
```
**Features:** F002 (Live Logs)  
**Dependencies:** LogStreamManager import  
**Risk:** Low

---

#### 8. Mission WebSocket Initialization (Lines 239-242)
```javascript
// F012: Initialize Mission WebSocket for real-time updates
const MissionWebSocketManager = require('./lib/mission-websocket');
global.missionWebSocketManager = new MissionWebSocketManager(server);
console.log("🎯 Mission WebSocket streaming enabled");
```
**Features:** F012 (Mission Dashboards)  
**Dependencies:** MissionWebSocketManager  
**Risk:** HIGH - affects core mission system

---

#### 9. Demo Data Setup (Lines 244-248)
```javascript
// F013: Setup demo agent data
const { setupDemoData } = require('./agent-demo-data.js');
setTimeout(() => {
  setupDemoData();
}, 2000); // Wait 2 seconds for server to be fully ready
```
**Features:** F013 (Agent Communication)  
**Dependencies:** agent-demo-data.js  
**Risk:** Low

---

## Feature Integration Summary

### F005: Real-Time Notifications
**Server.js Changes:** NONE  
**Integration:** Static file serving only

### F006-F008: AI Course Platform  
**Server.js Changes:** NONE  
**Integration:** Static file serving only

### F009: Shared Memory System
**Server.js Changes:**
```javascript
// Import
const memoryRoutes = require("./routes/memory");

// Route handler (around line 167)
if (req.url.startsWith("/api/memory")) { if (await memoryRoutes(req, res, ctx) !== false) return; }
```

### F002: Live Logs
**Server.js Changes:**
```javascript
// Imports
const LogStreamManager = require("./lib/websocket-logs");
const logsRoutes = require("./routes/logs-routes");

// Route handler  
if (req.url.startsWith("/api/logs")) { if (await logsRoutes(req, res, ctx) !== false) return; }

// Initialization (end of file)
global.logStreamManager = new LogStreamManager(server);
console.log("📡 WebSocket log streaming enabled");
```

### F003: Metrics UI
**Server.js Changes:**
```javascript
// Import
const metricsRoutes = require("./routes/metrics-routes");

// Route handler
if (req.url.startsWith("/api/metrics")) { if (await metricsRoutes(req, res, ctx) !== false) return; }
```

### F010: Persistent Agent Roles
**Server.js Changes:**
```javascript
// Import changes
const subsubagentRoutes = require('./routes/subagent');  // Rename existing
const persistentAgentRoutes = require("./routes/agents");  // New persistent agents

// Route handler changes
if (req.url.startsWith('/api/oc/agents') ||
    req.url.startsWith('/api/oc/mcp')) { if (await subsubagentRoutes(req, res, ctx) !== false) return; }
if (req.url.startsWith("/api/agents")) { if (await persistentAgentRoutes(req, res, ctx) !== false) return; }
if (req.url.startsWith('/api/spawn') ||
    req.url.startsWith('/api/subagent')) { if (await subsubagentRoutes(req, res, ctx) !== false) return; }
```

### F011: Request Routing System
**Server.js Changes:**
```javascript
// Import
const f011Routes = require("./routes/f011-test-routes");

// Route handler
if (req.url.startsWith("/api/f011")) { if (await f011Routes(req, res, ctx) !== false) return; }
```

### F013: Agent-to-Agent Communication
**Server.js Changes:**
```javascript
// Import
const { handleAgentCommunication } = require('./routes/agent-communication');

// Route handler (MUST come before existing /api/oc/agents)
if (req.url.startsWith('/api/oc/agents/message') ||
    req.url.startsWith('/api/oc/agents/register') ||
    req.url.startsWith('/api/oc/agents/active') ||
    req.url.startsWith('/api/oc/agents/broadcast') ||
    req.url.match(/^\/api\/oc\/agents\/[^\/]+\/messages/)) { 
  if (await handleAgentCommunication(req, res, ctx) !== false) return; 
}

// Initialization (end of file)
const { setupDemoData } = require('./agent-demo-data.js');
setTimeout(() => {
  setupDemoData();
}, 2000);
```

### F012: Real-Time Mission Dashboards
**Server.js Changes:**
```javascript
// Import (at end due to global initialization)
const MissionWebSocketManager = require('./lib/mission-websocket');

// Initialization (end of file)
global.missionWebSocketManager = new MissionWebSocketManager(server);
console.log("🎯 Mission WebSocket streaming enabled");
```

### F004: Agent Management UI + 3D Assets
**Server.js Changes:** NONE  
**Integration:** Static asset serving only (but massive files)

---

## Integration Order & Dependencies

### Phase 1: Zero Server Changes
1. **F006-F008** (AI Course) - Static files only
2. **F005** (Notifications) - Static files only  

### Phase 2: Simple Route Additions
3. **F009** (Memory) - Single route addition
4. **F002** (Logs) - Route + WebSocket init
5. **F003** (Metrics) - Single route addition

### Phase 3: Complex Integrations  
6. **F010** (Agents) - Route rerouting required
7. **F011** (Routing) - Simple route addition (depends on F010)
8. **F013** (Communication) - Complex route ordering + demo data

### Phase 4: High-Risk Integrations
9. **F012** (Dashboards) - Mission system modification  
10. **F004** (Assets) - Static files but WebGL risk

---

## Critical Implementation Notes

### Route Ordering Requirements
- **F013** agent communication routes MUST come before existing `/api/oc/agents` routes
- All new routes should be added in same location (before OC data route)
- No conflicts between new routes identified

### WebSocket Initialization
- **F002** LogStreamManager requires server instance
- **F012** MissionWebSocketManager affects core mission system
- Both should be initialized at end of server startup

### Import Dependencies
- All route files must exist before server starts
- Missing route files will crash server on startup
- WebSocket managers require server instance to be ready

### Production Safety
- **Port change** (8765→8767) should be SKIPPED for production
- **Request logging** can be skipped to avoid log noise  
- **Error handling improvement** should be included
- All route additions are additive (no breaking changes)

---

**Analysis Complete**  
**Next Step:** Use this analysis in port-feature.sh script for exact integrations