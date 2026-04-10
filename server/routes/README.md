# Route Modules

This directory contains HTTP route handlers for the SpawnKit server. Each route module follows a common pattern and exports an async function that handles incoming requests.

## Route Pattern

Each file exports an async function with this signature:
```javascript
async function(req, res, ctx)
```

- **Returns**: `false` if no route matched, or handles the response directly
- **ctx**: Shared context object with dependencies and utilities

## Context Object (ctx)

The `ctx` parameter contains shared dependencies available to all routes:

**Configuration:**
- `OC_GATEWAY` — OpenClaw gateway URL
- `OC_TOKEN` — OpenClaw authentication token
- `WORKSPACE` — OpenClaw workspace directory
- `PORT` — Server port
- `UPDATE_TOKEN` — Update authentication token

**File Paths:**
- `SESSIONS_FILE` — Sessions JSON file path
- `MISSIONS_FILE` — Missions JSON file path

**Utilities:**
- `readBody(req)` — Parse request body
- `proxyRequest(options)` — HTTP proxy helper
- `proxyFetch(url, options)` — Fetch with proxy support
- `readJSON(filepath)` — Read and parse JSON file

**Data Access:**
- `missionOrch` — Mission orchestration system
- `getAgents()` — Get OpenClaw agents
- `getSessions()` — Get active sessions
- `getMemory()` — Get shared memory
- `getChat()` — Get chat history
- `getConfig()` — Get OpenClaw configuration
- `getCrons()` — Get scheduled tasks
- `getTasks()` — Get task queue
- `getSkills()` — Get available skills

**Version Management:**
- `getLocalVersion()` — Get current version
- `getLatestVersion()` — Check for updates
- `performUpdate()` — Execute update

## Route Files

Routes are loaded in order, so more specific prefixes must come first:

**Core Agent APIs:**
- `agents.js` → `/api/oc/agents` — Agent CRUD, chat, MCP tools, config. Uses nvm node v22.16.0+ for OpenClaw version compatibility. Supports identity-based naming (name/emoji from config).
- `agent-communication.js` → `/api/oc/agents/message|register|active|broadcast|dialogue` — F013 inter-agent messaging + spontaneous dialogue initiation

**Authentication & Setup:**
- `auth.js` → `/api/auth/*` — Google OAuth, session validation
- `setup.js` → `/api/setup, /api/wizard` — Setup wizard, provider config

**Chat & Communication:**
- `channels.js` → `/api/oc/channels` — Channel verification, config
- `chat.js` → `/api/oc/chat, /api/brainstorm` — LLM chat + brainstorm
- `notifications.js` → `/api/notifications` — F005 notification system + WebSocket

**Mission & Task Management:**
- `missions.js` → `/api/oc/missions` — Mission lifecycle CRUD + chat + 3D houses
- `village.js` → `/api/oc/village` — U4 village persistence

**Data & Memory:**
- `memory.js` → `/api/memory` — F009 shared memory CRUD
- `persistent-agents.js` → `/api/agents` — F010 persistent agent roles

**System Operations:**
- `deploy.js` → `/api/deploy` — Asset serving, git deploy, version
- `logs-routes.js` → `/api/logs` — F002 live log streaming
- `metrics-routes.js` → `/api/metrics` — F003 usage metrics

**Fleet & Remote:**
- `fleet.js` → `/api/fleet, /api/arena, /api/remote` — Fleet relay, arena proxy
- `subagent.js` → `/api/spawn-subagent` — Arena sub-agent spawning

**Testing & Development:**
- `f011-test-routes.js` → `/api/f011` — F011 request routing test endpoints

**Webhooks & Integrations:**
- `webhooks-lemonsqueezy.js` → `/webhooks/lemonsqueezy` — Payment webhooks

**Themes & UI:**
- `themes.js` → `/api/themes` — Theme auto-discovery and manifest API

**Catch-all:**
- `oc-data.js` → `/api/oc/*` — Skills install, crons, tasks, gateway proxy catch-all

## Route Priority

**Order matters!** Routes are processed sequentially. More specific prefixes must be registered before generic ones. For example:

1. `/api/oc/agents/message` (specific)
2. `/api/oc/agents` (general)
3. `/api/oc/*` (catch-all)

The routing system stops at the first match, so placing generic routes before specific ones will prevent the specific routes from ever being reached.