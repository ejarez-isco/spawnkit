# SpawnKit Theme API Reference

> **Version:** 1.78.x | **Base URL:** `http://localhost:<PORT>` (default: 7777)

SpawnKit themes are static HTML/JS/CSS folders that call the SpawnKit REST API. Any folder matching `office-<name>/` with a valid `theme.json` is auto-discovered.

---

## How to Build Your Own Theme

1. Create a folder: `server/office-mytheme/`
2. Add `theme.json` (manifest):
   ```json
   {
     "id": "office-mytheme",
     "name": "My Custom Theme",
     "version": "1.0.0",
     "description": "A custom SpawnKit UI",
     "icon": "🎨",
     "entryPoint": "index.html",
     "engine": "vanilla-js",
     "features": ["chat", "agents", "missions"],
     "sdkVersion": "1.0",
     "author": "Your Name"
   }
   ```
3. Add `index.html` as your entry point
4. Use the REST API endpoints below to interact with SpawnKit
5. Your theme is automatically discovered at `/api/themes`

### Theme Discovery

Themes are auto-scanned from the `server/` directory. Any folder named `office-*` containing a valid `theme.json` is listed. Results are cached for 30 seconds.

---

## API Reference

### 🔐 Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/validate` | Validate gateway URL + token |
| `POST` | `/api/auth/google` | Google OAuth sign-in |
| `GET` | `/api/auth/user` | Get current user profile |
| `POST` | `/api/auth/logout` | Clear user session |
| `GET` | `/api/auth/onboarding-status` | Check onboarding progress |

#### `POST /api/auth/validate`
```json
// Request
{ "url": "http://localhost:18789", "token": "your-oc-token" }
// Response
{ "ok": true, "gateway": "http://localhost:18789", "health": {...} }
```

#### `GET /api/auth/onboarding-status`
```json
// Response
{
  "ok": true,
  "authenticated": true,
  "modelsConfigured": true,
  "channelsConfigured": false,
  "nextStep": "channels",
  "onboardingComplete": true
}
```

---

### 🤖 Agents

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/oc/agents` | List all agents |
| `GET` | `/api/oc/agents/config` | Get agent configurations |
| `POST` | `/api/oc/agents/create` | Create a new agent |
| `GET` | `/api/oc/agents/:id` | Get specific agent details |
| `GET` | `/api/agents` | List persistent agent roles |

#### `GET /api/oc/agents`
```json
// Response — proxied from OpenClaw gateway
[
  { "id": "main", "status": "active", "model": "claude-sonnet-4-6", ... }
]
```

---

### 💬 Chat

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/oc/chat` | Send message to agent |
| `GET` | `/api/oc/chat/transcript?last=N` | Get last N messages |
| `POST` | `/api/brainstorm` | Start team brainstorm session |

#### `POST /api/oc/chat`
```json
// Request
{ "message": "Hello, what are our priorities?", "agentId": "main" }
// Response (streamed via SSE or JSON)
{ "ok": true, "response": "Here are the top priorities..." }
```

---

### 🎯 Missions

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/oc/missions` | List all missions |
| `POST` | `/api/oc/missions/create` | Create a new mission |
| `GET` | `/api/oc/missions/:id` | Get mission details |
| `PUT` | `/api/oc/missions/:id` | Update mission |

#### `POST /api/oc/missions/create`
```json
// Request
{ "title": "Launch V2", "description": "Ship Phase 0", "priority": "high" }
// Response
{ "ok": true, "mission": { "id": "m_abc123", "title": "Launch V2", ... } }
```

---

### 🧠 Memory

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/memory` | List memory files |
| `GET` | `/api/memory/:filename` | Get specific memory file |

#### `GET /api/memory`
```json
// Response
{ "ok": true, "files": ["MEMORY.md", "2026-03-24.md", "LESSONS.md"] }
```

---

### 🛠️ Skills

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/oc/skills` | List installed skills (via gateway) |
| `POST` | `/api/oc/skills/create` | Create a new skill |

---

### ⚙️ Setup & Configuration

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/setup/status` | Aggregate status of all setup steps |
| `GET` | `/api/setup/models` | Get model config (keys masked) |
| `POST` | `/api/setup/models` | Save model configuration |
| `POST` | `/api/setup/models/validate` | Validate an API key |
| `GET` | `/api/setup/cliproxy` | CLIProxyAPI status |
| `GET` | `/api/setup/gateway` | Gateway connection status |
| `GET` | `/api/setup/fleet` | Paired fleet nodes |
| `POST` | `/api/setup/test` | Run end-to-end test |

#### `GET /api/setup/models`
```json
// Response
{
  "ok": true,
  "isConfigured": true,
  "config": {
    "fallbackChain": ["anthropic", "openai", "google", "ollama"],
    "providers": {
      "anthropic": { "enabled": true, "hasKey": true, "keyMasked": "sk-ant-•••xYz9" }
    }
  },
  "providers": [
    { "id": "anthropic", "name": "Anthropic", "icon": "🟣", "keyPlaceholder": "sk-ant-..." }
  ]
}
```

#### `POST /api/setup/models`
```json
// Request
{
  "providers": {
    "anthropic": { "apiKey": "sk-ant-your-key", "enabled": true }
  },
  "fallbackChain": ["anthropic", "openai"]
}
// Response
{ "ok": true, "isConfigured": true, "activeModel": { "providerId": "anthropic" } }
```

#### `POST /api/setup/models/validate`
```json
// Request
{ "provider": "anthropic", "apiKey": "sk-ant-your-key" }
// Response
{ "valid": true, "models": [{ "id": "claude-sonnet-4-6", "name": "claude-sonnet-4-6" }] }
```

---

### 🌐 Channels

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/oc/channels/status` | List configured channels |
| `POST` | `/api/oc/channels/save` | Save channel configuration |
| `POST` | `/api/oc/channels/verify` | Verify channel connection |

---

### 🎨 Themes

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/themes` | List all installed themes |
| `GET` | `/api/themes/:id` | Get specific theme manifest |

#### `GET /api/themes`
```json
// Response
{
  "themes": [
    {
      "id": "office-executive",
      "name": "Executive Office",
      "version": "1.78.0",
      "path": "/office-executive/",
      "features": ["chat", "missions", "agents"]
    }
  ],
  "count": 1
}
```

---

### 🏢 Fleet

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/fleet/status` | Fleet overview |
| `GET` | `/api/fleet/peers` | List paired nodes |
| `POST` | `/api/fleet/invite` | Generate pairing invite |
| `POST` | `/api/fleet/pair` | Accept pairing |
| `GET` | `/api/fleet/peer/:id` | Get specific peer details |

---

### 🔔 Notifications

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/notifications` | List notifications |
| `GET` | `/api/notifications/unread` | Get unread count |
| `POST` | `/api/notifications/mark-read` | Mark notifications as read |

---

### 📊 Logs & Metrics

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/logs/agents` | List agents with logs |
| `GET` | `/api/logs/agent/:id` | Get agent logs |
| `GET` | `/api/logs/stats` | Log statistics |
| `GET` | `/api/metrics/usage` | Usage metrics |

---

### 🧙 Wizard (First-time Setup)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/wizard/providers` | List AI provider presets |
| `POST` | `/api/wizard/providers/setup` | Configure a provider |
| `POST` | `/api/wizard/providers/test` | Test provider connection |
| `GET` | `/api/wizard/blueprints` | List workspace blueprints |
| `GET` | `/api/wizard/blueprint/:id` | Get blueprint details |
| `POST` | `/api/wizard/apply` | Apply a blueprint |
| `GET` | `/api/wizard/status` | Check workspace status |

---

## Authentication Pattern

Most API endpoints proxy through to the OpenClaw gateway. Include the gateway token in the `Authorization` header:

```js
fetch('/api/oc/agents', {
  headers: { 'Authorization': 'Bearer ' + localStorage.getItem('spawnkit-token') }
})
```

The included `auth.js` provides `window.skFetch()` which handles this automatically:

```js
skFetch('/api/oc/agents')
  .then(r => r.json())
  .then(data => console.log(data));
```

## Static File Serving

Theme files are served from their directory. Example: `/office-executive/styles.css` serves `server/office-executive/styles.css`.

---

*Generated for SpawnKit v1.78.x — Phase 0 of the V2 plan.*
