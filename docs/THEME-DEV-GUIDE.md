# How to Build a SpawnKit Theme

Step-by-step guide to creating a new theme from scratch. Target: working theme in under 30 minutes.

## Prerequisites

- Node.js 18+
- SpawnKit repo cloned (`~/spawnkit`)
- Server running: `node server/server.js` (port 8765)

## 1. Scaffold Your Theme

```bash
./scripts/new-theme.sh my-theme "My Theme Name"
```

This creates `server/office-my-theme/` with:
- `theme.json` — Theme manifest
- `index.html` — Entry point (loads SDK + your scripts)
- `styles.css` — Starter dark theme styles
- `app.js` — Starter logic (renders agents, missions, crons)
- `README.md` — Theme documentation

## 2. Understanding the Architecture

```
Your theme (office-my-theme/)
    │
    │  loads via <script> tags
    ▼
SpawnKit SDK (lib/spawnkit-sdk.js)
    │
    │  fetches data via HTTP + WebSocket
    ▼
SpawnKit Server (server.js)
    │
    │  proxies to
    ▼
OpenClaw Gateway (localhost:18789)
```

Your theme is a **static frontend**. It loads the SDK, which handles:
- Authentication (token management)
- Data fetching (agents, missions, crons, memory, etc.)
- Real-time updates (polling + WebSocket)
- Demo mode fallback (when no live server is connected)

You just render the data.

## 3. Theme Manifest (`theme.json`)

Every theme must have a `theme.json` at its root:

```json
{
  "id": "office-my-theme",
  "name": "My Theme Name",
  "version": "0.1.0",
  "description": "What this theme does",
  "icon": "🎨",
  "entryPoint": "index.html",
  "engine": "vanilla-js",
  "features": ["agents", "missions", "chat", "crons", "memory", "fleet"],
  "sdkVersion": "1.0",
  "author": "Your Name",
  "minServerVersion": "1.72.7"
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `id` | Yes | Must match folder name: `office-<id>` |
| `name` | Yes | Human-readable display name |
| `version` | Yes | Semver version of your theme |
| `entryPoint` | Yes | Main HTML file (usually `index.html`) |
| `engine` | Yes | `vanilla-js`, `three-js`, `react`, etc. |
| `features` | Yes | Array of SDK features your theme uses |
| `sdkVersion` | Yes | SDK compatibility version |
| `icon` | No | Emoji icon for theme selector |
| `minServerVersion` | No | Minimum SpawnKit server version |

## 4. Script Loading Order

In your `index.html`, scripts must load in this order:

```html
<!-- 1. Auth (handles token overlay) -->
<script src="../lib/theme-auth.js"></script>

<!-- 2. Demo data (fallback for demo mode) -->
<script src="../lib/demo-data.js"></script>

<!-- 3. SpawnKit SDK (the core) -->
<script src="../lib/spawnkit-sdk.js"></script>

<!-- 4. Optional shared libs -->
<script src="../lib/theme-chat.js"></script>
<script src="../lib/theme-feedback.js"></script>
<script src="../lib/theme-customize.js"></script>
<script src="../lib/activity-bubbles.js"></script>

<!-- 5. Your theme scripts (last) -->
<script src="app.js"></script>
```

**Why this order matters:**
- `theme-auth.js` sets up `window.ThemeAuth` and shows the auth overlay if needed
- `demo-data.js` provides `window.SpawnKitDemoData` for the SDK's demo mode
- `spawnkit-sdk.js` creates `window.SpawnKit` and auto-initializes
- Your scripts run after the SDK is ready

## 5. Using the SDK

### Reading Data

After the SDK initializes, `SpawnKit.data` contains:

```javascript
SpawnKit.data.agents       // [{id, name, role, status, emoji, currentTask, model, ...}]
SpawnKit.data.subagents    // [{id, name, agentOSName, parentAgent, status, task, ...}]
SpawnKit.data.missions     // [{id, name, status, progress, assignedAgents, ...}]
SpawnKit.data.crons        // [{id, name, schedule, status, emoji, nextRun, ...}]
SpawnKit.data.metrics      // {tokensToday, apiCallsToday, sessionsActive, ...}
SpawnKit.data.memory       // {lastUpdated, fileCount, totalSize, ...}
SpawnKit.data.sessions     // Raw session objects from OpenClaw
SpawnKit.data.tasks        // [{id, name, status, priority, assignedTo}]
SpawnKit.data.skills       // [{id, name, version, status}]
```

### Subscribing to Updates

```javascript
// Called every time data refreshes (every 10-30s)
SpawnKit.on('data:refresh', function(data) {
    renderAgents(data.agents);
    renderMissions(data.missions);
});

// Agent status changed (active → idle, etc.)
SpawnKit.on('agent:status', function(event) {
    // event: {agentId, name, oldStatus, newStatus, currentTask}
});

// New sub-agent spawned
SpawnKit.on('subagent:spawn', function(event) {
    // event: {subagentId, name, parentAgent, task}
});

// New mission created
SpawnKit.on('mission:new', function(event) {
    // event: {missionId, title, assignedTo, priority}
});

// Cron job triggered
SpawnKit.on('cron:trigger', function(event) {
    // event: {cronId, name, owner, lastStatus}
});
```

### Making API Calls

```javascript
// Get fresh session data
var result = await SpawnKit.api.getSessions();
// result: {sessions: [...]}

// Get agent details
var agent = await SpawnKit.api.getAgentInfo('forge');

// Get memory
var memory = await SpawnKit.api.getMemory();

// Send a mission
var mission = await SpawnKit.api.sendMission('Build the landing page');

// Spawn a sub-agent
var subagent = await SpawnKit.api.spawnSubagent('forge', 'CodeBuilder', 'Fix the bug');

// Force data refresh
await SpawnKit.api.forceRefresh();
```

### Checking Mode

```javascript
if (SpawnKit.mode === 'live') {
    // Connected to real OpenClaw instance
} else if (SpawnKit.mode === 'demo') {
    // Running on demo data
}

// Connection quality (live mode only)
SpawnKit.connectionQuality  // 'full' | 'partial' | 'empty' | 'offline'
```

### Authenticated Fetch

For custom API calls not covered by `SpawnKit.api`:

```javascript
// Use ThemeAuth.fetch for authenticated requests
var response = await ThemeAuth.fetch('/api/oc/missions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'My Mission', goal: 'Do something' })
});
var data = await response.json();
```

## 6. Custom Demo Data

If your theme needs theme-specific demo data:

```javascript
// In your app.js, BEFORE SpawnKit.init()
if (SpawnKit.registerDemoData) {
    SpawnKit.registerDemoData(function(baseData) {
        // Extend agents with your theme's personality
        baseData.agents.forEach(function(agent) {
            agent.myThemeField = 'custom value';
        });
        // Add theme-specific data
        baseData.myCustomData = { ... };
        return baseData;
    });
}
```

## 7. Shared Libraries Reference

These are optional — use only what your theme needs:

| Library | Global | Purpose |
|---------|--------|---------|
| `theme-auth.js` | `ThemeAuth` | Auth overlay + token management |
| `theme-chat.js` | — | Chat widget component |
| `theme-feedback.js` | — | Toast notifications + loading states |
| `theme-customize.js` | — | Theme color/layout customization panel |
| `activity-bubbles.js` | — | Agent activity bubble animations |
| `agent-drag.js` | — | Drag-and-drop agent positioning |
| `kanban-board.js` | — | Kanban board for missions |

## 8. Serving Your Theme

The server automatically serves any `server/office-*/` directory as a static route:

```
http://localhost:8765/office-my-theme/
```

No configuration needed. Just create the folder, add your files, and visit the URL.

## 9. Testing Checklist

Before shipping your theme:

- [ ] `theme.json` is valid JSON with all required fields
- [ ] `index.html` loads SDK scripts in correct order
- [ ] Theme renders in demo mode (no server connection)
- [ ] Theme renders in live mode (with OpenClaw connected)
- [ ] Agent cards display correctly
- [ ] Data refreshes without errors (check console)
- [ ] Mobile responsive (test at 375px width)
- [ ] No console errors on load
- [ ] Auth overlay appears when token is missing

## 10. Examples

### Executive Theme (2D Dashboard)
- Engine: vanilla-js
- Location: `server/office-executive/`
- Features: Full dashboard with mission control, brainstorm, skill marketplace
- ~30 JS files, production-grade

### Medieval Theme (3D World)
- Engine: three-js
- Location: `server/office-medieval/`
- Features: 3D castle with agent characters, arena battles, village editor
- ~60 JS files, Three.js powered

Both themes use the same SDK (`spawnkit-sdk.js`) and the same backend API. The only difference is how they render the data.

## Resources

- [Architecture Overview](ARCHITECTURE.md) — Full system architecture
- [API Reference](API.md) — All 80+ API endpoints
- [Deployment Guide](DEPLOYMENT.md) — How to deploy
- [Theme Template README](../server/theme-template/README.md) — Template docs

---

## Appendix: Build a Minimal Theme (5 Minutes)

The absolute minimum to get a working theme:

### 1. Create the folder

```bash
mkdir server/office-minimal
```

### 2. Add theme.json

```json
{
  "id": "office-minimal",
  "name": "Minimal",
  "version": "0.1.0",
  "entryPoint": "index.html",
  "engine": "vanilla-js",
  "features": ["agents"],
  "sdkVersion": "1.0"
}
```

### 3. Add index.html

```html
<!DOCTYPE html>
<html><head><title>Minimal</title></head>
<body style="background:#111;color:#fff;font-family:system-ui;padding:40px">
  <h1>My Agents</h1>
  <div id="list"></div>

  <script src="../lib/theme-auth.js"></script>
  <script src="../lib/demo-data.js"></script>
  <script src="../lib/spawnkit-sdk.js"></script>
  <script>
    setInterval(function() {
      if (!SpawnKit.data || !SpawnKit.data.agents) return;
      document.getElementById('list').innerHTML =
        SpawnKit.data.agents.map(function(a) {
          return '<p>' + a.emoji + ' <b>' + a.name + '</b> — ' + a.status + '</p>';
        }).join('');
    }, 1000);
  </script>
</body>
</html>
```

### 4. Visit it

```
http://localhost:8765/office-minimal/
```

That's it. 3 files, ~20 lines of custom code. The SDK handles auth, data fetching, and demo mode automatically.
