# SpawnKit API Documentation

SpawnKit provides a comprehensive REST API for managing agents, missions, channels, and the execution environment. The API server runs on port 8765 by default and serves both static files and API endpoints.

## Quick Reference

| Method | Path | Auth | Description |
|---------|------|------|-------------|
| POST | `/api/auth/validate` | No | Validate session token |
| POST | `/api/auth/google` | No | Google OAuth login |
| GET | `/api/auth/user` | No | Get current user info |
| POST | `/api/auth/logout` | No | Logout |
| GET | `/api/oc/agents` | Bearer | List all agents |
| POST | `/api/oc/agents/create` | Bearer | Create new agent |
| DELETE | `/api/oc/agents/:agentId` | Bearer | Delete agent |
| POST | `/api/oc/agents/:agentId/chat` | Bearer | Chat with specific agent |
| GET | `/api/oc/mcp` | Bearer | List MCP tools |
| POST | `/api/oc/mcp` | Bearer | Add MCP tool |
| DELETE | `/api/oc/mcp/:id` | Bearer | Remove MCP tool |
| GET | `/api/oc/agents/config` | Bearer | Get agent config |
| POST | `/api/oc/agents/config` | Bearer | Update agent config |
| POST | `/api/oc/agents/message` | No | Send message between agents |
| GET | `/api/oc/agents/:agentId/messages` | No | Get agent messages |
| POST | `/api/oc/agents/register` | No | Register agent |
| GET | `/api/oc/agents/active` | No | List active agents |
| POST | `/api/oc/agents/broadcast` | No | Broadcast to all agents |
| POST | `/api/oc/agents/dialogue` | No | Initiate spontaneous agent dialogue |
| POST | `/api/oc/channels/verify` | Bearer | Verify channel connection |
| GET | `/api/oc/channels/status` | Bearer | Get all channel statuses |
| POST | `/api/oc/channels/save` | Bearer | Save channel config |
| DELETE | `/api/oc/channels/:channelId` | Bearer | Delete channel |
| POST | `/api/brainstorm` | Bearer | Brainstorm question |
| POST | `/api/oc/chat` | Bearer | Send chat message to CEO agent |
| GET | `/api/oc/chat/transcript` | Bearer | Get chat transcript |
| GET | `/api/deploy/assets/:name` | No | Get deploy asset |
| POST/GET | `/api/deploy/*` | Bearer/Origin | Deployment operations |
| GET | `/api/oc/version` | No | Get current version |
| POST | `/api/oc/update` | Bearer | Trigger update |
| GET | `/api/fleet/peers` | No | List fleet peers |
| GET | `/api/fleet/status` | Bearer | Fleet relay status |
| GET | `/api/fleet/mailbox` | Bearer | Get fleet mailbox messages |
| GET | `/api/remote/offices` | Bearer | Remote office status |
| POST | `/api/fleet/invite` | Bearer | Generate fleet invite |
| POST | `/api/fleet/pair` | Bearer | Pair with fleet peer |
| DELETE | `/api/fleet/peer/:peerId` | Bearer | Disconnect peer |
| POST | `/api/remote/*` | Bearer | Remote office commands |
| * | `/api/arena/*` | Bearer | Proxied to arena service |
| GET | `/api/logs/agents` | Bearer | List agents with log info |
| GET | `/api/logs/agent/:agentId/history` | Bearer | Agent log history |
| POST | `/api/logs/agent/:agentId/simulate` | Bearer | Simulate agent log entry |
| GET | `/api/logs/stats` | Bearer | Log statistics |
| GET | `/api/memory` | Bearer | List all shared memory stores |
| GET | `/api/memory/:storeId` | Bearer | Get specific memory store |
| POST | `/api/memory/:storeId` | Bearer | Write to memory store |
| PUT | `/api/memory/:storeId/merge` | Bearer | Merge into memory store |
| GET | `/api/metrics/usage` | Bearer | Get usage metrics |
| GET | `/api/oc/missions` | No | List all missions |
| POST | `/api/oc/missions` | Origin | Create mission (simple) |
| POST | `/api/oc/missions/create` | Origin | Create mission (full) |
| GET | `/api/oc/missions/:missionId` | No | Get mission details |
| PATCH | `/api/oc/missions/:missionId` | Origin | Update mission |
| DELETE | `/api/oc/missions/:missionId` | Origin | Delete mission |
| PATCH | `/api/oc/missions/:missionId/tasks/:taskId` | Origin | Update specific task |
| POST | `/api/oc/missions/:missionId/activate` | Origin | Activate mission |
| GET | `/api/oc/missions/:missionId/status` | No | Get mission status |
| POST | `/api/oc/missions/:missionId/chat` | Origin | Post to mission chat |
| GET | `/api/oc/missions/:missionId/chat` | No | Get mission chat history |
| GET | `/api/notifications` | Bearer | List notifications |
| GET | `/api/notifications/unread` | Bearer | Unread counts by type |
| POST | `/api/notifications/mark-read` | Bearer | Mark as read |
| POST | `/api/notifications` | Bearer | Create notification |
| POST | `/api/oc/skills/create` | Bearer | Install skill into workspace |
| POST | `/api/oc/crons` | Bearer | Create cron job |
| POST | `/api/oc/tasks` | Bearer | Create task |
| GET | `/api/themes` | No | List all installed themes |
| GET | `/api/themes/:themeId` | No | Get specific theme manifest |
| GET | `/api/oc/*` | Bearer | Catch-all proxy to OpenClaw gateway |
| GET | `/api/agents` | Bearer | List persistent agents |
| GET | `/api/setup/status` | No | Aggregate setup status |
| GET | `/api/setup/cliproxy` | No | CLIProxy status |
| POST | `/api/setup/cliproxy/login` | No | CLIProxy login |
| GET | `/api/setup/gateway` | No | Gateway status |
| GET | `/api/setup/fleet` | No | Fleet status |
| POST | `/api/setup/test` | No | Test setup step |
| GET | `/api/wizard/providers` | No | List LLM providers |
| POST | `/api/wizard/providers/setup` | No | Configure provider |
| POST | `/api/wizard/providers/test` | No | Test provider connection |
| GET | `/api/wizard/blueprints` | No | List blueprints |
| GET | `/api/wizard/blueprint/:blueprintId` | No | Get blueprint details |
| POST | `/api/wizard/apply` | No | Apply wizard configuration |
| GET | `/api/wizard/status` | No | Wizard completion status |
| POST | `/api/spawn-subagent` | Bearer | Spawn sub-agent for arena |
| POST | `/api/subagent-status` | Bearer | Get sub-agent status |
| GET | `/api/oc/village` | Bearer | Load village data for user |
| POST | `/api/oc/village` | Bearer | Save village data for user |
| POST | `/webhooks/lemonsqueezy` | No | Payment webhook handler |
| * | `/api/dashboard/*` | No | Dashboard-specific endpoints |

## Authentication

SpawnKit uses multiple authentication methods:

- **Bearer Token**: For most API endpoints, use `Authorization: Bearer <token>` header
- **Origin-based**: Some mission endpoints check for same-origin requests
- **No Auth**: Public endpoints like version, status, and some setup routes

The main authentication token is stored in `OC_TOKEN` environment variable or read from OpenClaw configuration.

---

## Auth Routes

### POST /api/auth/validate
Validate session token and gateway connection.

**Auth Required:** No

**Request Body:**
```json
{
  "url": "http://localhost:18789",
  "token": "optional-bearer-token"
}
```

**Response:**
```json
{
  "ok": true,
  "gateway": "http://localhost:18789",
  "health": { ... }
}
```

### POST /api/auth/google
Google OAuth login with ID token verification.

**Auth Required:** No

**Request Body:**
```json
{
  "credential": "google-id-token"
}
```

**Response:**
```json
{
  "ok": true,
  "user": {
    "email": "user@example.com",
    "name": "User Name",
    "picture": "https://...",
    "sub": "google-user-id",
    "emailVerified": true
  }
}
```

### GET /api/auth/user
Get current user profile.

**Auth Required:** No

**Response:**
```json
{
  "ok": true,
  "user": {
    "email": "user@example.com",
    "name": "User Name",
    "picture": "https://...",
    "sub": "google-user-id",
    "emailVerified": true
  }
}
```

### POST /api/auth/logout
Clear user profile and logout.

**Auth Required:** No

**Response:**
```json
{
  "ok": true
}
```

---

## Agent Routes

### GET /api/oc/agents
List all agents from OpenClaw gateway.

**Auth Required:** Yes (Bearer token)

**Response:**
```json
{
  "agents": [
    {
      "id": "agent-id",
      "name": "Agent Name",
      "emoji": "🤖",
      "workspace": "/path/to/workspace",
      "model": "claude-3-sonnet",
      "status": "active",
      "isDefault": false,
      "template": false
    }
  ]
}
```

**Note:** Agent names are derived from `identity.name` in config, falling back to capitalized ID. Emojis come from `identity.emoji`. Models use per-agent configuration or global defaults.

### POST /api/oc/agents/create
Create new agent.

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "name": "Agent Name",
  "template": "template-name", 
  "config": { ... }
}
```

**Response:**
```json
{
  "ok": true,
  "agent": {
    "id": "agent-id",
    "name": "Agent Name",
    "emoji": "🤖",
    "workspace": "/path/to/workspace",
    "model": "claude-3-sonnet",
    "status": "idle",
    "isDefault": false,
    "template": false
  }
}
```

**Note:** Agent creation uses nvm node v22.16.0+ for OpenClaw compatibility. Agent names and emojis are extracted from identity configuration if available.

### DELETE /api/oc/agents/:agentId
Delete agent by ID.

**Auth Required:** Yes (Bearer token)

**Response:**
```json
{
  "ok": true
}
```

### POST /api/oc/agents/:agentId/chat
Send chat message to specific agent.

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "message": "Hello agent",
  "sessionId": "optional-session-id"
}
```

### GET /api/oc/mcp
List MCP (Model Context Protocol) tools.

**Auth Required:** Yes (Bearer token)

### POST /api/oc/mcp
Add MCP tool.

**Auth Required:** Yes (Bearer token)

### DELETE /api/oc/mcp/:id
Remove MCP tool by ID.

**Auth Required:** Yes (Bearer token)

### GET /api/oc/agents/config
Get agent configuration.

**Auth Required:** Yes (Bearer token)

### POST /api/oc/agents/config
Update agent configuration.

**Auth Required:** Yes (Bearer token)

---

## Agent Communication Routes

### POST /api/oc/agents/message
Send message between agents.

**Auth Required:** No

**Request Body:**
```json
{
  "fromAgentId": "sender-id",
  "toAgentId": "recipient-id", 
  "message": "Inter-agent message",
  "type": "message-type"
}
```

### GET /api/oc/agents/:agentId/messages
Get messages for specific agent.

**Auth Required:** No

### POST /api/oc/agents/register
Register agent in the system.

**Auth Required:** No

### GET /api/oc/agents/active
List all active agents.

**Auth Required:** No

### POST /api/oc/agents/broadcast
Broadcast message to all agents.

**Auth Required:** No

---

## Channel Routes

### POST /api/oc/channels/verify
Verify channel connection and configuration.

**Auth Required:** Yes (Bearer token)

### GET /api/oc/channels/status
Get status of all configured channels.

**Auth Required:** Yes (Bearer token)

### POST /api/oc/channels/save
Save channel configuration.

**Auth Required:** Yes (Bearer token)

### DELETE /api/oc/channels/:channelId
Delete channel configuration.

**Auth Required:** Yes (Bearer token)

---

## Chat Routes

### POST /api/brainstorm
Submit question for dialectical reasoning brainstorm.

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "question": "What should we build next?",
  "context": "optional context"
}
```

**Response:**
```json
{
  "research": "...",
  "verification": "...", 
  "challenge": "...",
  "recommendation": "...",
  "confidence": "🟢"
}
```

### POST /api/oc/chat
Send chat message to CEO agent.

**Auth Required:** Yes (Bearer token)

### GET /api/oc/chat/transcript
Get chat transcript history.

**Auth Required:** Yes (Bearer token)

---

## Deploy Routes

### GET /api/deploy/assets/:name
Get deployment assets (cloud-init scripts, configs).

**Auth Required:** No

**Response:** Binary/text file content

### POST/GET /api/deploy/*
Deployment operations proxied to provisioning service.

**Auth Required:** Yes (Bearer token or same-origin)

### GET /api/oc/version
Get current version information.

**Auth Required:** No

**Response:**
```json
{
  "version": "1.0.0",
  "commit": "abc123",
  "date": "2024-01-01T00:00:00Z"
}
```

### POST /api/oc/update
Trigger server update from git repository.

**Auth Required:** Yes (Bearer token)

**Response:**
```json
{
  "ok": true,
  "log": ["Pulling latest...", "Deployed commit: abc123"]
}
```

---

## Fleet Routes

### GET /api/fleet/peers
List fleet peers (public endpoint).

**Auth Required:** No

### GET /api/fleet/status
Get fleet relay status.

**Auth Required:** Yes (Bearer token)

### GET /api/fleet/mailbox
Get fleet mailbox messages.

**Auth Required:** Yes (Bearer token)

### GET /api/remote/offices
Get remote office status.

**Auth Required:** Yes (Bearer token)

### POST /api/fleet/invite
Generate fleet invite code.

**Auth Required:** Yes (Bearer token)

### POST /api/fleet/pair
Pair with fleet peer.

**Auth Required:** Yes (Bearer token)

### DELETE /api/fleet/peer/:peerId
Disconnect from fleet peer.

**Auth Required:** Yes (Bearer token)

### POST /api/remote/*
Remote office commands.

**Auth Required:** Yes (Bearer token)

### * /api/arena/*
Proxied endpoints to arena service.

**Auth Required:** Yes (Bearer token)

---

## Log Routes

### GET /api/logs/agents
List agents with log information.

**Auth Required:** Yes (Bearer token)

### GET /api/logs/agent/:agentId/history
Get log history for specific agent.

**Auth Required:** Yes (Bearer token)

**Query Parameters:**
- `limit`: Number of entries to return
- `offset`: Starting offset
- `since`: ISO date string

### POST /api/logs/agent/:agentId/simulate
Simulate agent log entry for testing.

**Auth Required:** Yes (Bearer token)

### GET /api/logs/stats
Get log statistics.

**Auth Required:** Yes (Bearer token)

---

## Memory Routes

### GET /api/memory
List all shared memory stores.

**Auth Required:** Yes (Bearer token)

**Response:**
```json
{
  "stores": [
    {
      "id": "store-id",
      "name": "Store Name", 
      "size": 1024,
      "lastUpdated": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### GET /api/memory/:storeId
Get specific memory store contents.

**Auth Required:** Yes (Bearer token)

### POST /api/memory/:storeId
Write to memory store (overwrites).

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "data": { ... }
}
```

### PUT /api/memory/:storeId/merge
Merge data into memory store.

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "data": { ... }
}
```

---

## Metrics Routes

### GET /api/metrics/usage
Get usage metrics and statistics.

**Auth Required:** Yes (Bearer token)

**Response:**
```json
{
  "requests": 1000,
  "agents": 5,
  "missions": 10,
  "uptime": 86400
}
```

---

## Mission Routes

### GET /api/oc/missions
List all missions.

**Auth Required:** No

**Response:**
```json
{
  "missions": [
    {
      "id": "mission_123",
      "name": "Build API docs",
      "status": "active",
      "tasks": [...],
      "created": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### POST /api/oc/missions
Create mission (simple format).

**Auth Required:** Yes (Origin check)

**Request Body:**
```json
{
  "missions": [...]
}
```

### POST /api/oc/missions/create
Create mission with full 3D house integration.

**Auth Required:** Yes (Origin check)

**Request Body:**
```json
{
  "name": "Mission Name",
  "description": "Mission description",
  "goal": "Mission goal",
  "tasks": [
    {
      "id": "T1",
      "text": "Task description",
      "status": "pending"
    }
  ],
  "agents": ["Sycopa"],
  "icon": "🎯",
  "source": "telegram"
}
```

**Response:**
```json
{
  "ok": true,
  "mission": {
    "id": "mission_123",
    "name": "Mission Name",
    "position": {"x": 12, "z": 18},
    "color": "#6366f1",
    ...
  }
}
```

### GET /api/oc/missions/:missionId
Get mission details by ID.

**Auth Required:** No

### PATCH /api/oc/missions/:missionId
Update mission (partial update).

**Auth Required:** Yes (Origin check)

**Request Body:**
```json
{
  "status": "completed",
  "description": "Updated description"
}
```

### DELETE /api/oc/missions/:missionId
Delete mission by ID.

**Auth Required:** Yes (Origin check)

### PATCH /api/oc/missions/:missionId/tasks/:taskId
Update specific task within mission.

**Auth Required:** Yes (Origin check)

**Request Body:**
```json
{
  "status": "completed",
  "assignedAgent": "Sycopa",
  "subtasks": [...]
}
```

### POST /api/oc/missions/:missionId/activate
Activate mission (start execution).

**Auth Required:** Yes (Origin check)

### GET /api/oc/missions/:missionId/status
Get mission status.

**Auth Required:** No

### POST /api/oc/missions/:missionId/chat
Post message to mission chat.

**Auth Required:** Yes (Origin check)

### GET /api/oc/missions/:missionId/chat
Get mission chat history.

**Auth Required:** No

---

## Notification Routes

### GET /api/notifications
List notifications with filtering.

**Auth Required:** Yes (Bearer token)

**Query Parameters:**
- `type`: Filter by notification type
- `priority`: Filter by priority level
- `unread`: Show only unread (true/false)
- `limit`: Number to return
- `since`: ISO date string

### GET /api/notifications/unread
Get unread notification counts by type.

**Auth Required:** Yes (Bearer token)

**Response:**
```json
{
  "total": 5,
  "byType": {
    "mission": 2,
    "agent": 3
  }
}
```

### POST /api/notifications/mark-read
Mark notifications as read.

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "ids": ["notif1", "notif2"]
}
```
or
```json
{
  "ids": "all"
}
```

### POST /api/notifications
Create new notification.

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "type": "mission",
  "title": "Mission Complete",
  "message": "Task finished successfully",
  "priority": "high"
}
```

---

## OC Data Routes

### POST /api/oc/skills/create
Install skill into workspace.

**Auth Required:** Yes (Bearer token)

### POST /api/oc/crons
Create cron job.

**Auth Required:** Yes (Bearer token)

### POST /api/oc/tasks
Create task.

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "title": "Task title",
  "description": "Task description",
  "priority": "high|medium|low"
}
```

**Response:**
```json
{
  "ok": true,
  "task": {
    "id": "task_123",
    "title": "Task title",
    "status": "pending",
    "created": "2024-01-01T00:00:00Z"
  }
}
```

**Error Response:**
```json
{
  "error": "Title is required"
}
```

---

## Theme Routes

### GET /api/themes
List all installed themes (auto-discovered from office-[name]/theme.json).

**Auth Required:** No

**Response:**
```json
{
  "themes": [
    {
      "id": "office-executive",
      "name": "Executive Office",
      "version": "1.0.0",
      "description": "Professional office environment",
      "icon": "🏢",
      "engine": "three.js",
      "features": ["3d", "responsive"],
      "entryPoint": "app.js",
      "sdkVersion": "1.0",
      "author": "SpawnKit Team",
      "path": "/office-executive/",
      "status": "production"
    }
  ],
  "count": 1
}
```

### GET /api/themes/:themeId
Get specific theme manifest by ID.

**Auth Required:** No

**Parameters:**
- `themeId`: Theme identifier (e.g., "executive" or "office-executive")

**Response:**
```json
{
  "id": "office-executive",
  "name": "Executive Office",
  "version": "1.0.0",
  "description": "Professional office environment",
  "icon": "🏢",
  "engine": "three.js",
  "features": ["3d", "responsive"],
  "entryPoint": "app.js",
  "sdkVersion": "1.0",
  "author": "SpawnKit Team",
  "path": "/office-executive/",
  "status": "production"
}
```

**Error Response (404):**
```json
{
  "error": "Theme not found",
  "id": "theme-id"
}
```

---

### GET /api/oc/*
Catch-all proxy to OpenClaw gateway.

**Auth Required:** Yes (Bearer token)

---

## Persistent Agent Routes

### GET /api/agents
List persistent agents.

**Auth Required:** Yes (Bearer token)

**Response:**
```json
{
  "agents": [
    {
      "id": "persistent-agent-1",
      "role": "coordinator",
      "status": "active"
    }
  ]
}
```

---

## Setup Routes

### GET /api/setup/status
Get aggregate setup status for all components.

**Auth Required:** No

**Response:**
```json
{
  "steps": [
    {
      "id": "cliproxy",
      "name": "CLIProxyAPI", 
      "status": "done",
      "details": "5 models available"
    },
    {
      "id": "gateway",
      "name": "OpenClaw Gateway",
      "status": "done",
      "details": "Gateway responding"
    }
  ]
}
```

### GET /api/setup/cliproxy
Get CLIProxyAPI status.

**Auth Required:** No

### POST /api/setup/cliproxy/login
Login to CLIProxyAPI.

**Auth Required:** No

### GET /api/setup/gateway
Get OpenClaw Gateway status.

**Auth Required:** No

### GET /api/setup/fleet
Get Fleet status.

**Auth Required:** No

### POST /api/setup/test
Test specific setup step.

**Auth Required:** No

### GET /api/wizard/providers
List available LLM providers.

**Auth Required:** No

### POST /api/wizard/providers/setup
Configure LLM provider.

**Auth Required:** No

### POST /api/wizard/providers/test
Test LLM provider connection.

**Auth Required:** No

### GET /api/wizard/blueprints
List available blueprints.

**Auth Required:** No

### GET /api/wizard/blueprint/:blueprintId
Get blueprint details.

**Auth Required:** No

### POST /api/wizard/apply
Apply wizard configuration.

**Auth Required:** No

### GET /api/wizard/status
Get wizard completion status.

**Auth Required:** No

---

## Subagent Routes

### POST /api/spawn-subagent
Spawn sub-agent for arena tasks.

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "task": "Task description",
  "runtime": "acp",
  "model": "claude-3"
}
```

### POST /api/subagent-status
Get sub-agent status.

**Auth Required:** Yes (Bearer token)

---

## Village Routes

### GET /api/oc/village
Load village data for current user.

**Auth Required:** Yes (Bearer token)

**Response:**
```json
{
  "village": {
    "buildings": [...],
    "resources": {...},
    "lastUpdated": "2024-01-01T00:00:00Z"
  }
}
```

### POST /api/oc/village
Save village data for current user.

**Auth Required:** Yes (Bearer token)

**Request Body:**
```json
{
  "village": {
    "buildings": [...],
    "resources": {...}
  }
}
```

---

## Webhooks

### POST /webhooks/lemonsqueezy
Payment webhook handler for LemonSqueezy integration.

**Auth Required:** No (webhook verification)

**Request Body:** LemonSqueezy webhook payload

---

## Dashboard API

### /api/dashboard/*
Dashboard-specific endpoints.

**Auth Required:** No

Various dashboard endpoints for UI components and data visualization.

---

## Error Responses

All endpoints return consistent error responses:

```json
{
  "error": "Error description",
  "details": "Additional error details"
}
```

Common HTTP status codes:
- `400` - Bad Request (invalid parameters)
- `401` - Unauthorized (missing/invalid auth)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error

---

## Rate Limiting

The API implements basic rate limiting and request size limits:
- Request body size limited to 500KB-1MB depending on endpoint
- Mission endpoints have CSRF protection via origin checking
- Deploy endpoints require Bearer token or same-origin validation

---

## Environment Variables

Key environment variables for API configuration:

- `PORT` - Server port (default: 8765)
- `OC_GATEWAY_URL` - OpenClaw Gateway URL (default: http://localhost:18789)
- `OC_GATEWAY_TOKEN` - OpenClaw Gateway auth token
- `WORKSPACE` - OpenClaw workspace directory
- `SK_API_TOKEN` - SpawnKit API token for updates
- `DEPLOY_ACCESS_CODE` - Server-side deploy bypass code