# SpawnKit

**Your AI team, visualized.**

Package version: `1.83.0`

Watch your AI agents work, collaborate, and complete missions in a living virtual office. Multiple cinematic themes. One powerful engine.

## Quick Start

```bash
cd /home/apocyz_runner/spawnkit
node server/server.js  # Starts on port 8765
# Visit http://localhost:8765
```

## Architecture Overview

SpawnKit is a full-stack AI agent orchestration platform that visualizes agent workflows in immersive themed environments. Built with vanilla Node.js and modern web technologies, it provides real-time collaboration, mission management, and multi-dimensional agent interaction.

## Architecture Tree (key paths)

```
spawnkit/
├── server/                          # Backend + all themes (production)
│   ├── server.js                    # Main HTTP server (Express-like, vanilla Node.js) with route "/agent-management" for agent dashboard
│   ├── mission-orchestrator.js      # Mission lifecycle management
│   ├── dashboard-api.js             # Dashboard REST endpoints  
│   ├── agent-templates.js           # Agent configuration templates
│   ├── channel-verifier.js          # Channel verification logic
│   ├── provision-server.js          # Server provisioning
│   ├── agent-demo-data.js           # Demo/seed data for agents
│   ├── ecosystem.config.js          # PM2 configuration
│   │
│   ├── routes/                      # API route modules (all follow same pattern)
│   │   ├── agents.js                # /api/oc/agents — CRUD, chat, config
│   │   ├── agent-communication.js   # /api/oc/agents/message — F013 inter-agent messaging
│   │   ├── auth.js                  # /api/auth/* — Google OAuth, session validation
│   │   ├── autoevolve.js            # /api/autoevolve — autoevolve session management
│   │   ├── channels.js              # /api/oc/channels — verify, save, delete channels
│   │   ├── chat.js                  # /api/oc/chat, /api/brainstorm — LLM chat + brainstorm
│   │   ├── deploy.js                # /api/deploy — asset serving, git deploy
│   │   ├── f011-test-routes.js      # /api/f011 — request routing test endpoints
│   │   ├── fleet.js                 # /api/fleet, /api/arena, /api/remote — fleet relay
│   │   ├── logs-routes.js           # /api/logs — F002 live log streaming
│   │   ├── memory.js                # /api/memory — F009 shared memory CRUD
│   │   ├── metrics-routes.js        # /api/metrics — F003 usage metrics
│   │   ├── missions.js              # /api/oc/missions — full mission CRUD + chat
│   │   ├── notifications.js         # /api/notifications — F005 notification system
│   │   ├── oc-data.js               # /api/oc/* — skills, crons, tasks (catch-all)
│   │   ├── persistent-agents.js     # /api/agents — F010 persistent agent roles
│   │   ├── setup.js                 # /api/setup, /api/wizard — onboarding wizard
│   │   ├── skill-proposals.js       # /api/skill-proposals — AI-generated skill suggestions
│   │   ├── skills.js                # /api/skills — skill assignment CRUD + sync
│   │   ├── subagent.js              # /api/spawn-subagent — arena sub-agent spawning
│   │   ├── village.js               # /api/oc/village — U4 village persistence
│   │   ├── themes.js                # /api/themes — theme auto-discovery + selector API
│   │   └── webhooks-lemonsqueezy.js # LemonSqueezy payment webhooks
│   │
│   ├── lib/                         # Shared libraries (backend + frontend)
│   │   ├── oc-reader.js             # OpenClaw filesystem/config readers
│   │   ├── proxy-client.js          # HTTP proxy helpers, CORS utilities
│   │   ├── routines.js              # Agent routine engine (theme-agnostic behaviors)
│   │   ├── kpi-engine.js            # Agent KPI calculator (mood/energy metrics)
│   │   ├── memory-manager.js        # F009 shared memory atomic operations
│   │   ├── agent-bootstrapper.js    # Agent directory bootstrapper (Phase 1)
│   │   ├── agent-lifecycle.js       # F010 persistent agent session management
│   │   ├── shared-context-manager.js # Shared context linking across agents
│   │   ├── skill-distributor.js     # Role-based skill symlink distribution
│   │   ├── skill-proposer.js        # AI-powered skill proposal engine
│   │   ├── intent-classifier.js     # F011 keyword-based request routing
│   │   ├── request-router.js        # F011 request routing middleware
│   │   ├── model-config.js          # Model configuration and identity mapping
│   │   ├── mission-websocket.js     # F012 real-time mission WebSocket
│   │   ├── websocket-logs.js        # F002 WebSocket log streaming
│   │   ├── notification-store.js    # F005 in-memory notification aggregator
│   │   ├── analytics.js             # Landing page analytics API
│   │   ├── autoevolve-engine.js     # Autoevolve iteration engine
│   │   ├── autoevolve-scheduler.js  # Autoevolve scheduling manager
│   │   ├── autoevolve-scorers.js    # Autoevolve fitness scoring functions
│   │   ├── task-pattern-tracker.js  # Task pattern detection and tracking
│   │   ├── activity-bubbles.js      # Frontend: agent activity bubble animations
│   │   ├── agent-drag.js            # Frontend: drag-and-drop agent positioning
│   │   ├── kanban-board.js          # Frontend: kanban board component
│   │   ├── theme-auth.js            # Frontend: auth token management
│   │   ├── theme-chat.js            # Frontend: chat widget component
│   │   ├── theme-customize.js       # Frontend: theme customization panel
│   │   ├── theme-feedback.js        # Frontend: toast notifications + loading states
│   │   ├── spawnkit-sdk.js          # ★ Unified data layer (replaces data-bridge + OcStore)
│   │   └── demo-data.js            # Centralized demo data with theme extension hooks
│   │
│   ├── shared/                      # Shared frontend modules (theme-agnostic)
│   │   ├── setup-wizard-unified.js  # Unified setup wizard (all themes)
│   │   ├── scene-store.js           # Flat node dictionary with dirty tracking + CRUD
│   │   ├── scene-registry.js        # O(1) nodeId→Object3D mapping for instant lookups
│   │   ├── spatial-grid.js          # Cell-based collision detection for object placement
│   │   └── event-bus.js             # Typed event emitter for decoupled scene communication
│   │
│   ├── shared-memory/               # Runtime shared memory files (JSON)
│   │   ├── communications.json
│   │   ├── missions.json
│   │   ├── preferences.json
│   │   └── roster.json
│   │
│   ├── auth/                        # Authentication service
│   │   ├── auth.js                  # Main auth module
│   │   ├── billing.js               # LemonSqueezy billing integration
│   │   ├── login.html               # Login page
│   │   └── patch-auth.js            # Auth patches
│   │
│   ├── dashboard/                   # Dashboard UI
│   │   ├── index.html               # Dashboard entry point
│   │   ├── dashboard-init.js        # Initialization
│   │   ├── data-store.js            # Client-side data store
│   │   ├── panel-agents.js          # Agent panel
│   │   ├── panel-metrics.js         # Metrics panel
│   │   └── panel-missions.js        # Missions panel
│   │
│   ├── plugins/                     # Plugin system
│   │   └── plugins-server.js        # Plugin server
│   │
│   ├── data/                        # Static data files
│   │   └── villages/                # Village template data
│   │
│   ├── blueprints/                  # Agent blueprints (OpenClaw configs)
│   │   ├── lord-commander/          # Lord Commander blueprint
│   │   └── personal-assistant/      # Personal Assistant blueprint
│   │
│   ├── skills/                      # Agent skills (15 skills)
│   │   ├── ROUTING.md               # Skill routing documentation
│   │   ├── deep-research/           # Deep research skill
│   │   ├── data-analysis/           # Data analysis skill
│   │   ├── investment-analyst/      # Investment analysis
│   │   ├── due-diligence/           # Due diligence
│   │   ├── strategy-consultant/     # Strategy consulting
│   │   ├── journalist/              # Journalism/writing
│   │   ├── blog-to-podcast/         # Blog to podcast conversion
│   │   ├── meeting-notes/           # Meeting notes
│   │   ├── web-scraper/             # Web scraping
│   │   ├── travel-planner/          # Travel planning
│   │   ├── cli-anything/            # CLI tool wrapping
│   │   ├── rag-anything/            # RAG (retrieval augmented gen)
│   │   ├── rag-diligence/           # RAG for due diligence
│   │   ├── lightrag/                # Lightweight RAG
│   │   └── deepcode-loop/           # Deep code iteration loop
│   │
│   ├── office-executive/            # Executive theme (production) ✅
│   │   ├── index.html               # Main entry point
│   │   ├── app.js                   # Config, utils, onboarding
│   │   ├── main.js                  # Core logic, panels
│   │   ├── agents.js                # Agent wizard
│   │   ├── mission-desk.js          # Mission desk UI
│   │   ├── mission-control.js       # CEO mission control
│   │   ├── oc-data-store.js         # Client data store (legacy — replaced by spawnkit-sdk.js)
│   │   ├── orchestration.js         # Orchestration panel
│   │   ├── modules/                 # Feature modules
│   │   │   ├── brainstorm.js        # Brainstorm UI
│   │   │   ├── chat.js              # Chat module
│   │   │   ├── missions.js          # Missions module
│   │   │   ├── settings.js          # Settings module
│   │   │   ├── overlays.js          # Overlay system
│   │   │   ├── marketplace.js       # Skill marketplace
│   │   │   ├── skills-catalog.js    # Skills catalog
│   │   │   ├── creator-profile.js   # Creator profile
│   │   │   └── mission-control.js   # MC module
│   │   └── src/
│   │       └── data-bridge.js       # OpenClaw API bridge (legacy — replaced by spawnkit-sdk.js)
│   │
│   ├── office-medieval/             # Medieval theme (production) ✅
│   │   ├── index.html               # Main entry (Three.js 3D world)
│   │   ├── medieval-game-engine.js  # Core 3D game engine
│   │   ├── medieval-world.js        # World/scene management
│   │   ├── medieval-scene.js        # Scene rendering
│   │   ├── medieval-castle-fixed.js # Castle 3D model
│   │   ├── medieval-characters-v2.js # Character sprites
│   │   ├── medieval-arena.js        # Arena battle system
│   │   ├── medieval-mission-houses.js # 3D mission buildings
│   │   ├── medieval-hotbar.js       # Hotbar UI
│   │   ├── medieval-panels.js       # Panel system
│   │   ├── medieval-royal-court.js  # Royal court UI
│   │   ├── village-customizer.js    # Village editor
│   │   ├── personalities/           # Agent personality configs
│   │   ├── assets/                  # 3D assets (castle, characters, textures)
│   │   └── src/
│   │       └── data-bridge.js       # OpenClaw API bridge (legacy — replaced by spawnkit-sdk.js)
│   │
│   ├── office-city/                 # City theme (production) ✅
│   │   ├── index.html               # Main entry (Three.js 3D city)
│   │   ├── city-cinematic.js        # Camera tour system
│   │   ├── city-context-menu.js     # Right-click menus
│   │   ├── city-hotbar.js           # Bottom toolbar
│   │   ├── city-map-editor.js       # Object placement system for city customization
│   │   ├── city-minimap.js          # Top-down city overview
│   │   ├── city-mission-buildings.js # Dynamic 3D mission buildings
│   │   ├── city-mobile.js           # Mobile responsive optimizations
│   │   ├── city-notifications.js    # Notification log system
│   │   └── personalities/           # Agent personality configs
│   │
│   └── office-medieval-v2/          # Medieval v2 theme (in progress) 🔄
│       ├── index.html
│       ├── medieval-engine.js
│       ├── medieval-renderer.js
│       ├── medieval-map.js
│       └── medieval-personalities.js
│
├── test/                            # Test suite
│   ├── e2e/                         # Playwright E2E tests
│   ├── unit/                        # Node.js unit tests
│   ├── smoke/                       # API smoke tests
│   ├── integration/                 # Integration tests
│   └── csl/                         # Consciousness/village tests
│
├── scripts/                         # Utility scripts
│   ├── lint.js                      # Custom linter
│   ├── port-feature.sh              # Feature porting script
│   └── validate-port.sh             # Port validation script
│
├── arena/                           # Agent Arena (battle/sparring system)
│   ├── src/                         # Arena source code
│   ├── templates/                   # Battle templates
│   └── data/                        # Arena data
│
├── landing/                         # Marketing landing page
│   ├── index.html                   # Production landing page
│   └── screenshots/                 # Landing page screenshots
│
├── _archive/                        # Archived/legacy themes
│   ├── office-gameboy-color/
│   ├── office-cyberpunk/
│   ├── office-sims/
│   ├── office-green-iso/
│   └── office-modern-v2/
│
├── docs/                            # Documentation
│   ├── ARCHITECTURE.md              # Technical architecture (dependency graph)
│   ├── API.md                       # API reference (80+ endpoints)
│   ├── DEPLOYMENT.md                # Deployment architecture (repo → live server flow)
│   ├── ROADMAP.md                   # Product roadmap
│   ├── USER-GUIDE.md                # User guide
│   └── plans/                       # Design/plan documents
│
├── .github/workflows/               # CI/CD
│   ├── ci.yml                       # Test runner
│   ├── deploy.yml                   # Auto-deploy
│   ├── deploy-hetzner.yml.disabled  # Hetzner deploy workflow, currently disabled
│   └── pr-check.yml                 # PR checks
│
├── deploy.sh                        # Production deploy script
├── playwright.config.js             # Playwright config
└── package.json                     # Project manifest (includes ws dependency for WebSocket support)
```

## Dependency Flow

### Downward (Entry point → Dependencies)
```
server.js (entry point)
  ├── mission-orchestrator.js
  ├── dashboard-api.js
  ├── lib/oc-reader.js
  ├── lib/proxy-client.js
  └── routes/*  (23 route modules)
        └── lib/* (shared utilities)

Themes (standalone frontends, loaded as static files):
  office-executive/index.html → app.js → main.js → modules/* → lib/spawnkit-sdk.js → API
  office-medieval/index.html → medieval-scene.js → medieval-world.js → medieval-game-engine.js → lib/spawnkit-sdk.js → API
  office-city/index.html → city-scene.js → city-game-engine.js → city-world.js → lib/spawnkit-sdk.js → API
```

### Upward (What depends on what)
```
lib/proxy-client.js       ← server.js, all route modules
lib/oc-reader.js          ← server.js, routes/oc-data.js
lib/memory-manager.js     ← routes/memory.js
lib/agent-lifecycle.js    ← routes/persistent-agents.js
lib/intent-classifier.js  ← lib/request-router.js
lib/request-router.js     ← routes/f011-test-routes.js
lib/websocket-logs.js     ← server.js (WebSocket init)
lib/mission-websocket.js  ← server.js (WebSocket init)
lib/notification-store.js ← routes/notifications.js
mission-orchestrator.js   ← server.js, routes/missions.js
```

## Themes

| Theme | Path | Status | Engine |
|-------|------|--------|--------|
| Executive | `server/office-executive/` | ✅ Production | Vanilla JS, CSS |
| Medieval | `server/office-medieval/` | ✅ Production | Three.js 3D |
| City | `server/office-city/` | ✅ Production | Three.js 3D |
| Medieval v2 | `server/office-medieval-v2/` | 🔄 In progress | Three.js 3D |
| SimCity Nature | `server/office-simcity-nature/` | 📋 Planned (placeholder directory) | — |

### Creating a New Theme

```bash
./scripts/new-theme.sh my-theme "My Theme"
# Creates server/office-my-theme/ with SDK integration ready
```

See [`docs/THEME-DEV-GUIDE.md`](docs/THEME-DEV-GUIDE.md) for the full guide.

## Tech Stack

- **Backend:** Node.js (vanilla http, no Express)
- **Frontend:** Vanilla JS, no build step, no bundler
- **3D Engine:** Three.js (Medieval and City themes)
- **Auth:** Google OAuth + Bearer token
- **Payments:** LemonSqueezy
- **Deployment:** PM2 + Caddy reverse proxy
- **Tests:** Playwright (E2E) + Node.js test runner (unit/integration)
- **CI/CD:** GitHub Actions

## Key Features

- **F002:** Real-time log streaming
- **F003:** Usage metrics and analytics
- **F005:** Notification system
- **F009:** Shared memory management
- **F010:** Persistent agent lifecycle
- **F011:** Intent classification & routing
- **F012:** Mission WebSocket streaming
- **F013:** Inter-agent communication
- **U4:** Village persistence and customization

## Key Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `1`-`0` | Trigger 3D theme hotbar actions (Medieval/City) |
| `Esc` | Close active overlays/panels |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8765` | Server port |
| `SK_API_TOKEN` | — | API authentication token |
| `OC_GATEWAY_URL` | `http://localhost:18789` | OpenClaw gateway |
| `OC_GATEWAY_TOKEN` | (from config) | Gateway auth token |
| `WORKSPACE` | `~/.openclaw/workspace` | OpenClaw workspace path |
| `SPAWNKIT_REPO` | `~/spawnkit` | Repository path for updates |
| `SPAWNKIT_API_TOKEN` | — | API authentication token alias used by protected routes |
| `PLUGINS_PORT` | `3002` | Optional plugins server port |
| `STRIPE_SECRET_KEY` | — | Required by billing manager when Stripe billing is enabled |
| `STRIPE_PRICE_ID` | — | Stripe price used by billing manager |
| `STRIPE_WEBHOOK_SECRET` | — | Stripe webhook verification secret |

No `.env` or `.env.example` file is currently tracked; set required environment variables in the shell, PM2, systemd, or deployment environment.

## Production Deployment

- **URL:** https://app.spawnkit.ai
- **Repo:** `~/spawnkit/` → rsync'd to `~/spawnkit-server/` (live)
- **Reverse proxy:** Caddy (auto-HTTPS)
- **Process manager:** PM2 + systemd
- **Auto-deploy:** GitHub Actions on push to `main`
- **Manual deploy:** `./deploy.sh` (with backup + rollback)

**📖 Full deployment docs:** [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test              # Node unit + integration + CSL tests
npm run test:unit     # Unit tests only
npm run test:integration  # Integration tests
npm run test:smoke    # API smoke tests
npm run test:themes   # Theme manifest/SDK/discovery tests

# Code quality
npm run lint          # Custom linter

# Development server
npm start             # Production server
```

## Contributing

1. Read `docs/ARCHITECTURE.md` for the full dependency graph
2. Every directory has its own README explaining its contents
3. Follow the established route module pattern for API endpoints
4. Use feature flags (F001-F014) for major features
5. Write tests for all new functionality

## Skills System

SpawnKit includes 15 specialized agent skills:

- **Deep Research** — Multi-source research and analysis
- **Data Analysis** — Statistical analysis and visualization
- **Investment Analysis** — Financial market research
- **Due Diligence** — Risk assessment and compliance
- **Strategy Consulting** — Business strategy development
- **Journalism** — Content creation and editing
- **Blog to Podcast** — Audio content generation
- **Meeting Notes** — Meeting transcription and summaries
- **Web Scraping** — Automated data extraction
- **Travel Planning** — Itinerary and booking management
- **CLI Anything** — Command-line tool integration
- **RAG Anything** — General retrieval-augmented generation
- **RAG Diligence** — Due diligence with RAG
- **LightRAG** — Lightweight retrieval
- **DeepCode Loop** — Iterative code improvement

## License

Proprietary — © 2026 SpawnKit.ai