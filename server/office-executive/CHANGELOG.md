# SpawnKit Changelog


## v1.86.0 — 2026-03-27 22:55
### Added
- 4-step Agent Creation Wizard (Name → Role → Model → Skills assignment)
- Skills Assignment step with role-based recommendations and max-3 counter
- Agent Management Dashboard at /agent-management with real-time monitoring
- Fleet overview, system health bars, service status, activity feed
- Auto-refresh every 5 seconds from /api/dashboard/snapshot
- Debug logging with [AgentWizard] and [AgentDashboard] prefixes
### Changed
- Upgraded wizard from 3 steps to 4 steps with progress indicator
- Added emoji grid picker with 12 options
- Agent creation now sends skills array to API
## v1.76.0 — 2026-03-26 05:52
### Fixed — QA Bug Fix Sprint (4 Critical Bugs)
- **BUG #1 (MEDIUM):** Fixed onboarding "Continue →" button staying disabled
  - **Modified:** `onboarding.js` line 1105 (`initBeat2` function)
  - Added missing input event listeners to enable button when both name and CEO fields are filled
  - Added click handler to call `saveConfig` and advance to beat 15
  - Debug logging: `[Onboarding] Initializing beat 2 - Setup form`

- **BUG #2 (MEDIUM):** Removed duplicate provider cards in onboarding 
  - **Modified:** `onboarding.js` lines 772-826
  - Deleted duplicate hardcoded HTML cards (Anthropic, OpenAI, Google, Ollama)
  - Kept only the dynamically generated cards via `.map()` + first Ollama card

- **BUG #3 (MEDIUM):** Fixed agent creation not refreshing Mission Desk team grid
  - **Modified:** `agents.js` line ~260 (`createNewAgent` function)
  - Fixed function call from `window.MissionDesk.refreshTeam()` to `window.refreshMissionDeskTeam()`
  - Debug logging: `[Agents] Refreshing Mission Desk team grid after agent creation`

- **BUG #4 (HIGH):** Fixed Active Missions panel being empty
  - **Modified:** `mission-desk.js` line 383 (`panelRoutes.missions` function)
  - Added `window.openActiveMissions()` call as first check before MissionControl fallback
  - Script tag for `modules/active-missions.js` was already present in `index.html`
  - Debug logging: `[MissionDesk] Opening Active Missions panel`

# SpawnKit Changelog

## v1.82.3 — 2026-03-24 23:55
### Added — Model Config in Settings (Phase 3, Feature 14)
- **Modified:** `server/office-executive/modules/settings.js` — AI Models section with config display + Test Connection button
- Shows current model config from `GET /api/setup/models`
- Test connection button validates model API connectivity

## v1.82.2 — 2026-03-24 23:53
### Changed — HTML Cleanup (Phase 3, Feature 13)
- **Modified:** `server/office-executive/index.html`
  - Added CDN tags: marked.js, highlight.js, highlight.js github-dark CSS
  - Added `markdown.css` stylesheet
  - Added all Phase 3 script tags: lib/*.js, components/*.js, pages/*.js
  - Removed `mc-layout.css` link (unused since v1.77.3)
  - Removed all `<!-- REMOVED -->` comments
  - Added `AppShell.init()` call on page load
  - Updated version badge to v1.82.2
  - Proper script load order: CDN → libs → components → pages → app-shell

## v1.82.1 — 2026-03-24 23:52
### Changed — CSS Consolidation (Phase 3, Feature 12)
- Removed `mc-layout.css` from HTML (1,052 lines of dead CSS)
- Result: 3 CSS files — `styles.css` (main) + `unified-panel.css` (design system) + `markdown.css` (renderer)

## v1.82.0 — 2026-03-24 23:50
### Added — Auto-Skill Suggestion UI (Phase 3, Feature 11)
- **New file:** `server/office-executive/components/skill-suggestions.js` (~100 LOC)
  - "💡 Suggested Skills" card for Mission Desk
  - Shows pending proposals with confidence scores
  - Accept/Dismiss actions via `GET /api/skill-proposals`

## v1.81.9 — 2026-03-24 23:48
### Added — AutoEvolve Dashboard (Phase 3, Feature 10)
- **New file:** `server/office-executive/pages/autoevolve-dashboard.js` (~200 LOC)
  - Morning banner: "N skills improved overnight"
  - Target list with score bars and history charts (CSS bar chart)
  - Actions: Run Now, Register New Target, Remove
  - Uses autoevolve REST API

## v1.81.8 — 2026-03-24 23:46
### Added — Skill Manager Page (Phase 3, Feature 9)
- **New file:** `server/office-executive/pages/skill-manager.js` (~170 LOC)
  - 3 tabs: Installed (with per-agent assignment matrix), Marketplace, Create
  - Per-skill expand with assigned agents, add/remove buttons
  - Uses `GET /api/skills` and `POST/DELETE /api/skills/assign`

## v1.81.7 — 2026-03-24 23:44
### Added — Agent Detail Page (Phase 3, Feature 8)
- **New file:** `server/office-executive/pages/agent-detail.js` (~280 LOC)
  - Full-screen agent detail view with 5 tabs: Chat | Skills | Memory | TODO | Activity
  - Per-agent chat using existing chat API
  - Skills tab with SkillBadge component, add/remove
  - Memory tab with MemoryViewer component
  - TODO tab with TodoWidget component
  - Activity tab showing recent sessions

## v1.81.6 — 2026-03-24 23:42
### Added — Component Library (Phase 3, Feature 7)
- **New file:** `server/office-executive/components/agent-card.js` (~80 LOC) — Agent card with avatar, name, role, status, skill count
- **New file:** `server/office-executive/components/skill-badge.js` (~60 LOC) — Skill pill with name, install/remove action
- **New file:** `server/office-executive/components/memory-viewer.js` (~120 LOC) — File tree sidebar + markdown content pane
- **Modified:** `server/office-executive/unified-panel.css` — Added component CSS: AgentCard, SkillBadge, MemoryViewer

## v1.81.5 — 2026-03-24 23:41
### Added — App Shell (Phase 3, Feature 6)
- **New file:** `server/office-executive/lib/app-shell.js` (~180 LOC)
  - Unified app initialization: `AppShell.init()`
  - Hash-based routing: `#brainstorm`, `#missions`, `#agent/:id`, `#skills`, `#autoevolve`, `#settings`, `#schedule`
  - Navigation with back/forward support
  - Default route registration for all panels

## v1.81.4 — 2026-03-24 23:40
### Added — State Manager (Phase 3, Feature 5)
- **New file:** `server/office-executive/lib/state-manager.js` (~160 LOC)
  - `window.AppState` — single source of truth for app data
  - Methods: `load(key)`, `refresh(key)`, `subscribe(key, callback)`, `get(key)`, `set(key, value)`
  - Reactive: subscribers notified on data change
  - API-backed keys: agents, skills, missions, autoevolve, memory, models
  - localStorage fallback for brainstorms and offline missions


## v1.80.6 — 2026-03-24 23:36
### Added — Skill Proposals API + Chat Integration (Phase 2, Feature 7) 🟢 Medium
- **New file:** `server/routes/skill-proposals.js` (~137 LOC)
  - `GET /api/skill-proposals` — list pending proposals
  - `POST /api/skill-proposals/:id/accept` — accept and create skill
  - `POST /api/skill-proposals/:id/dismiss` — dismiss proposal
  - `POST /api/skill-proposals/analyze` — trigger pattern analysis + proposal generation
- **Modified:** `server/server.js` — registered skill-proposals routes
- **Modified:** `server/routes/chat.js` — integrated fire-and-forget task tracking
  - Tracks brainstorm, persona chat, and default chat interactions
  - Non-blocking: errors silently caught to never affect chat response times

## v1.80.5 — 2026-03-24 23:34
### Added — Skill Proposer (Phase 2, Feature 6) 🟡 High
- **New file:** `server/lib/skill-proposer.js` (~296 LOC)
  - `SkillProposer` class: LLM-powered skill proposal generation
  - `propose()`: generate skill proposal from detected pattern (name, description, triggerPhrases, full SKILL.md)
  - `listProposals()`: list pending proposals from `.skill-proposals/` directory
  - `accept()`: create skill directory + SKILL.md from accepted proposal
  - `dismiss()`: remove rejected proposal
  - Fallback SKILL.md generation when LLM output is unparseable
  - Proper YAML frontmatter, sections, and agent-native structure

## v1.80.4 — 2026-03-24 23:32
### Added — Task Pattern Tracker (Phase 2, Feature 5) 🟡 High
- **New file:** `server/lib/task-pattern-tracker.js` (~275 LOC)
  - `TaskPatternTracker` class: lightweight interaction pattern tracking
  - `track()`: fire-and-forget interaction logging to rolling JSONL (30 days)
  - `analyze()`: detect repetitive patterns with frequency threshold (5/7days)
  - `categorize()`: keyword-based message classification (8 categories: code, research, writing, data, scheduling, communication, admin, creative)
  - No LLM calls during tracking — only during analysis
  - Rolling window cleanup of old entries

## v1.80.3 — 2026-03-24 23:30
### Added — AutoEvolve REST API (Phase 2, Feature 4) 🟡 High
- **New file:** `server/routes/autoevolve.js` (~220 LOC)
  - `GET /api/autoevolve/targets` — list registered targets with stats
  - `POST /api/autoevolve/register` — register target with type and iterations
  - `DELETE /api/autoevolve/:targetId` — unregister target
  - `POST /api/autoevolve/run` — trigger nightly run for all targets
  - `POST /api/autoevolve/run/:targetId` — run single target now
  - `GET /api/autoevolve/history/:targetId` — parsed results.tsv history
  - `GET /api/autoevolve/report` — latest nightly report
- **Modified:** `server/server.js` — registered autoevolve routes

## v1.80.2 — 2026-03-24 23:28
### Added — AutoEvolve Scheduler (Phase 2, Feature 3) 🟡 High
- **New file:** `server/lib/autoevolve-scheduler.js` (~260 LOC)
  - `AutoEvolveScheduler` class: manages nightly evolution targets and cron
  - `register()`: add targets with type, eval script, max iterations
  - `unregister()`: remove by path or ID
  - `listTargets()`: list with last run stats
  - `runNightly()`: execute all targets with auto-generated eval/program.md
  - `setupCron()`: configure cron schedule and timezone
  - Persistent storage in `.autoevolve-targets.json`

## v1.80.1 — 2026-03-24 23:25
### Added — AutoEvolve Scorers (Phase 2, Feature 2) 🔴 Critical
- **New file:** `server/lib/autoevolve-scorers.js` (~210 LOC)
  - `skillCompletenessScorer()`: 30 binary criteria across 6 categories (Structure, Clarity, Actionability, Completeness, Best Practices, Agent-Native)
  - `soulClarityScorer()`: 20 binary criteria for SOUL.md persona files
  - `genericFileScorer()`: 10 basic quality criteria for any file
  - All return float 0.0-1.0 with `[AutoEvolveScorers]` prefixed logging
## v1.80.0 — 2026-03-24 23:20
### Added — AutoEvolve Engine (Phase 2, Feature 1) 🔴 Critical
- **New file:** `server/lib/autoevolve-engine.js` (~280 LOC)
  - `AutoEvolveEngine` class: core ratchet loop for iterative file improvement
  - `runIteration()`: single evolution cycle (LLM → modify → eval → keep/discard)
  - `evolve()`: full loop with stop conditions (consecutive discards, plateau, eval crash)
  - `generateEval()`: LLM-powered eval script generation for skills
  - `generateProgram()`: LLM-powered program.md generation
  - `parseScore()`: robust last-line float parsing from eval stdout
  - Git operations: branch creation, keep (commit), discard (checkout)
  - Error handling: eval timeouts, non-numeric output, git failures


## v1.78.3 — 2026-03-24 22:45
### Added — V2 Progress Tracker (Phase 0, Feature 4)
- **New file:** `server/office-executive/docs/v2-progress.md`
  - Tracks all Phase 0-3 features with status, version, commit hash
  - Phase 0: 4/4 features complete ✅
  - Summary of deliverables with LOC estimates

## v1.78.2 — 2026-03-24 22:40
### Added — Theme API Documentation (Phase 0, Feature 3)
- **New file:** `docs/THEME-API.md` — comprehensive REST API reference for theme builders
  - Documents all endpoints grouped by domain: Auth, Agents, Chat, Memory, Missions, Skills, Setup, Channels, Themes, Fleet, Notifications, Logs, Metrics, Wizard
  - Request/response examples for every major endpoint
  - "How to build your own theme" guide with theme.json schema

## v1.78.1 — 2026-03-24 22:35
### Added — Auth Flow Polish (Phase 0, Feature 2)
- **Backend:** `GET /api/auth/onboarding-status` — returns `{ authenticated, modelsConfigured, channelsConfigured, nextStep }`
- **Backend:** Google OAuth response now includes `modelsConfigured` flag
- **Frontend:** `auth.js` checks onboarding status after auth resolves

## v1.78.0 — 2026-03-24 22:30
### Added — Model Configuration Onboarding (Phase 0, Feature 1)
- **Backend:** `server/lib/model-config.js` — ModelConfig class with encrypted API key storage, fallback chain, provider validation
- **API Routes** added to `server/routes/setup.js`: GET/POST models, POST validate
- **Frontend:** New onboarding Beat 15 "Configure Your AI" in `onboarding.js` with provider cards, key input, test connection

## v1.77.3 — 2026-03-24 15:10 — Phase 7: Final Cleanup — Navigation Redesign Complete
### Removed
- Deleted 12 orphan JS files from disk (mc-sidebar-left/center/right, exec-chat-widget, upgrade-integration, smart-notifications, swarm-ui, task-queue-manager, modules/chat.js, mc-core.js, modules/missions.js, modules/mission-control.js, mission-control.js.dead)
- JS files on disk now matches exactly what's loaded (25 files)

### Updated
- ARCHITECTURE.md updated to reflect final v1.77.3 state
- Navigation Redesign phases 1-7 all marked complete

### Stats (v1.75.1 → v1.77.3)
- HTML: 1,185 → 837 lines (-29%)
- JS files: 43 loaded → 25 loaded (-42%)
- JS on disk: 43 → 25 (zero orphans)
- Overlays: 18 → 12 (8 full-screen + 1 slide-right + 3 center modals)
- Quick Actions: 6 → 3
- Dead code removed: ~6,600 lines

## v1.77.2 — 2026-03-24 15:00 — Phase 5-6: Full Panel Harmonization
### Changed
- Settings overlay: slide-right (440px) → full-screen brainstorm-style
- Agent Detail overlay: slide-right → full-screen brainstorm-style
- Memory View: fixed conversion (was missed in v1.77.1)
- Orchestration: fixed class conversion
- Skills section remains inside Settings (canonical location since v1.76.0)
- CSS z-index rule updated for meeting-overlay class
- Total: 8 overlays now use meeting-overlay pattern

### Panel Inventory (post-cleanup)
- **meeting-overlay (full-screen):** Brainstorm, Active Missions, Cron, Memory, Remote, Orchestration, Settings, Agent Detail
- **todo-overlay (slide-right):** Agent TODO — keeps agent avatar/name header
- **chat-history-overlay (center modal):** Chat History, Add Agent Wizard
- **theme-picker-overlay (center modal):** Theme Picker
- **dialog (native):** Onboarding Wizard

## v1.77.1 — 2026-03-24 14:50 — Phase 5: Panel Consistency
### Changed
- ALL overlays now use brainstorm-style full-screen (meeting-overlay class)
- Cron/Scheduled Tasks: slide-right → full-screen glassmorphism
- Memory View: slide-right → full-screen glassmorphism
- Remote Offices: slide-right → full-screen glassmorphism
- Orchestration: slide-right → full-screen glassmorphism
- "Executive Boardroom" renamed → "Brainstorm"
- Consistent back button (← in rounded square) across all overlays
- Content area: max-width 900px, centered, scrollable

## v1.77.0 — 2026-03-24 14:10 — Deep Cleanup: Dead Code Removal
### Removed — HTML (348 lines removed, 1185 → 837)
- `chatOverlay` — legacy CEO Chat overlay (replaced by chat view)
- `mailboxOverlay` — CEO Communications / Mailbox (Kira: no value)
- `missionsOverlay` — legacy Missions panel (replaced by Active Missions)
- `missionControlOverlay` — 3-column Mission Control (replaced by Active Missions)
- `gridView` — legacy office grid with 7 rooms (display:none since v1.74)
- `hierarchyView` — legacy org chart (empty, display:none)
- Status bar stubs (missionsBtn, cronBtn, memoryBtn, etc.)

### Removed — JS Files Stopped Loading (6 scripts, ~180KB)
- `mc-core.js` — MC overlay initialization (MC removed)
- `modules/mission-control.js` — MC overlay logic (superseded)
- `modules/missions.js` — legacy missions panel (superseded by Active Missions)
- `modules/chat.js` — CEO Communications mailbox (removed feature)
- `swarm-ui.js` — cosmetic swarm animation (no external refs)
- `task-queue-manager.js` — task queue display (no external refs)

### Removed — Dead Files from Disk
- `config.js` (0 bytes, empty)
- `feature-toolbar.js` (zero references anywhere)
- `log-stream-ui.js` (self-contained, never loaded)
- `oc-data-store.js` (replaced by spawnkit-sdk)
- `usage-metrics-ui.js` (self-contained, never loaded)
- `mission-control.js` (root-level duplicate of modules/)
- 6 `.bak`/`.backup` files

### Fixed — Dangling References
- `mission-desk.js`: boardroom route → brainstorm, communications route → no-op
- `overlays.js`: CEO click → no longer routes to Mission Control
- `panel-controller.js`: MC open/close → redirects to Active Missions

### Stats
- HTML: 1,185 → 837 lines (-29%)
- JS loaded: 34 → 28 files (-18%)
- Dead files deleted: 12

## v1.76.3 — 2026-03-24 14:00 — Mission Task List: Drag-to-Reorder + Sequential Execution
### Changed
- "Today's Tasks" → "Today's Missions" with enhanced UX
- Drag-to-reorder tasks with HTML5 drag API (grab cursor, visual feedback)
- Sequential task execution: next task unlocked only when previous is done/started
- Task actions: ▶ Start (creates mission), ✓ Complete, ≡ Drag handle
- Visual states: ⬜ queued, 🔄 started, ✅ completed
- Next task gets prominent "▶ Start" button, others get smaller "▶"
- Hover reveals action buttons (opacity transition)

### Added
- Task state management in localStorage ('spawnkit-mission-tasks')
- createMissionFromTask(): ▶ button → opens Active Missions with new mission
- 4 demo tasks showing sequential workflow
- Disabled state for tasks blocked by incomplete predecessors

### Removed
- Old TODO.md parsing from OcStore (replaced by mission task system)
- Legacy API task fetching (simplified to localStorage-first approach)

## v1.76.2 — 2026-03-24 13:50 — Active Missions: Brainstorm-style Full-Screen Overlay
### Added
- New Active Missions overlay (modules/active-missions.js) — full-screen brainstorm-style UI
- Mission list view: Active / Queued / Completed with progress bars
- Mission detail view: TODO list, agents, chat, files in unified interface
- Demo mode: 3 sample missions with realistic data
- Interactive TODOs: click ✅/⬜ to toggle, auto-recalculates progress
- File context panel showing md files, reports, logs per mission
- Click mission card → expands to detail view in same overlay
- ESC or back button → returns to mission list

### Changed
- Quick Action 🎯 Missions → routes to new Active Missions overlay (not old Mission Control)
- Mission routing in mission-desk.js updated to prioritize new module
- Replaces complex Mission Control 3-column layout with simple single-page flow

## v1.76.1 — 2026-03-24 13:35 — Chat Refactor: Multi-Agent Chat
### Changed
- Agent click on landing page → opens chat WITH that agent (not Mission Control)
- Chat title dynamically shows "Chat with [Agent] ([Role])"
- Agent bar at top of chat view with active indicator (blue glow)
- Click any agent in bar → switch conversation thread
- Per-agent chat history stored separately in localStorage
- Demo mode: role-specific simulated responses per agent (Forge=code, Echo=marketing, etc.)
- Chat avatars match the selected agent (not hardcoded CEO)

## v1.76.0 — 2026-03-24 13:20 — Navigation Redesign Phase 1: Prune & Clean
### Removed
- exec-chat-widget.js — floating chat widget (redundant with main input)
- upgrade-integration.js — "Upgrade to Pro" CTA everywhere
- smart-notifications.js — auto-open notifications that fight other panels
- mc-sidebar-left.js, mc-sidebar-right.js, mc-center.js — old Mission Control 3-column layout
- "Communications" quick action (CEO Communications page has no value)
- "Skills" quick action (moved to Settings)
- "Daily Briefing" quick action (accessible via chat)
- Chat resume button (next to user avatar)

### Changed
- Quick Actions: 6 → 3 (Active Missions, Brainstorm, Scheduled Tasks)
- "Missions" label → "Active Missions" with updated hint text
- "Connect Anywhere" → "Connected Channels" (display-only in demo mode)
- Channel clicks disabled in demo mode (display features, no action)
- ~100KB JS no longer loaded on page

## v1.75.0 — 2026-03-24 09:25
### Added
- Version badge click opens changelog popup (Executive style, same pattern as Medieval)
- Popup styled with Apple design language: blur backdrop, rounded panel, close button
- Fetches changelog from /api/oc/version API, renders all entries

### Changed
- version.json updated to v1.74.0 -> v1.75.0 with v1.74.0 + v1.73.7 changelog entries
- Version badge no longer opens theme picker (changelog popup instead)
- Tested: Browser — click version badge, popup shows 19 changelog entries

## v1.74.0 — 2026-03-24 07:00
### Added
- **UnifiedPanel v1.0 Design System** (Approach B — UI Harmonization)
  - NEW: unified-panel.css — shared design system for all overlay panels
  - Missions & Orchestration panels now use full-screen slide-up pattern (matching brainstorm)
  - All panel headers, close buttons, and titles harmonized with consistent sizing/spacing
  - Reusable component classes: up-card, up-badge, up-btn-primary, up-btn-secondary, up-empty
  - Responsive: all panels go full-width on mobile (<768px)
  - Dark mode support for unified components

### Fixed
- **DEMO-001: Chat widget shows personal agent name in demo mode**
  - Root cause: Hardcoded Sycopa as first agent in exec-chat-widget.js
  - Fix: Check  localStorage; show "Your AI" with 🤖 emoji in demo mode
  - Debug log: ChatWidget Demo mode detected using generic agent name
  - Tested: Browser — pill shows "💬 Chat with Your AI" in demo mode

- **DEMO-002: "Your Team" section appears empty/dimmed in demo mode**
  - Root cause: isTemplate check dimmed all template agents regardless of demo state
  - Fix: Only apply template dimming when isConnected is true (real connected mode)
  - Debug log: ChatWidget Demo mode detected using generic agent name
  - Tested: Browser — 6 agents visible with full opacity + proper avatars

- **PAY-001: Two different payment providers (Stripe + Lemon Squeezy)**
  - Root cause: upgrade-integration.js linked to lemonsqueezy.com, deploy-wizard.js used Stripe
  - Fix: Unified to /deploy?plan=pro route (single internal checkout flow)
  - Tested: Browser — Upgrade button routes to deploy page

### Changed
- Missions panel: right-slide → full-screen slide-up (brainstorm pattern)
- Orchestration panel: right-slide → full-screen slide-up (brainstorm pattern)
- All close buttons: harmonized 32px, rounded, hover state
- All panel titles: 17px, weight 700, consistent icon+text gap

## v1.73.7 — 2026-03-23 22:00
### Fixed
- **BUG-016: Add Task replaces demo tasks instead of appending**
  - Root cause: renderTodayTasks added demo tasks AFTER localStorage check, localStorage used unshift instead of push
  - Fix: Add demo tasks first (if empty in demo mode), then append localStorage tasks with push()
  - Tested: Browser — 3 demo tasks + 1 new task = 4 total tasks visible

## v1.73.6 — 2026-03-23 21:58
### Fixed
- **ONB-003: Onboarding beat transition flicker when user clicks after auto-advance**
  - Root cause: goToBeat(n) from beat n to beat n caused CSS animation conflict
  - Fix: Idempotent guard — early return if currentBeat === target beat
  - Debug log: Already on beat N — skipping
  - Tested: Browser — beat 2 stays active after late click on continue button

## v1.73.5 — 2026-03-23 21:55
### Fixed
- **BUG-007: Multiple overlays open simultaneously (brainstorm + mission control)**
  - Root cause: PanelController closeAll() didn't handle missionControl's extra classes (open + visible + display)
  - Fix: Force-close missionControl overlay in closeAll() by removing both classes + resetting inline display
  - mc-core.js: Removed duplicate closeAllPanels() call
  - Cache-bust: panel-controller.js?v=17350, mc-core.js?v=17350
  - Tested: Browser — brainstorm opens alone, no missionControl stacking

---

## v1.73.3 — 2026-03-23 20:00
### Fixed
- **MIS-001: Missions panel "Loading missions..." never resolves in demo mode**
  - Root cause: PanelController overwrites openMissionsPanel without calling renderMissions()
  - Fix: PanelController now calls window._renderMissions() on open; added 2s timeout fallback
  - Debug log: [Missions] Demo mode: showing sample missions
  - Tested: Browser — missions panel shows 1 active + 3 completed demo missions

## v1.73.2 — 2026-03-23 19:55
### Fixed
- **DEPLOY: All patches applied to wrong directory**
  - Root cause: PM2 serves from /mnt/HC_Volume.../spawnkit/server/, not /home/apocyz_runner/spawnkit-server/
  - Fix: Copied all patched files to correct production directory, restarted PM2
  - Cache-busted: overlays.js?v=17300, missions.js?v=17300, panel-fixes.js?v=17300

## v1.73.1 — 2026-03-23 19:45
### Fixed
- **BUG-015: Add Task fails with "Invalid JSON" error**
  - Root cause: readBody() returns parsed object, oc-data.js called JSON.parse() again (double parse)
  - Fix: typeof body === "string" ? JSON.parse(body) : body
  - Debug log: existing [fetch] logs cover the request path
  - Tested: curl POST returns 201 with valid task data (auth-gated, localStorage fallback works)

## v1.73.0 — 2026-03-23 19:40
### Fixed
- **CRON-001: Cron panel stuck on "Loading cron jobs..." / empty in demo mode**
  - Root cause 1: panel-fixes.js checked window.SK_DEMO_MODE but auth.js sets window.__skDemoMode
  - Root cause 2: overlays.js renderCronJobs() had no demo data fallback — showed empty state
  - Fix 1: panel-fixes.js isDemo checks all 3 flags (SK_DEMO_MODE, __skDemoMode, SpawnKit.authMode)
  - Fix 2: panel-fixes.js catch block falls back to displayDemoCrons() instead of displayCronError()
  - Fix 3: overlays.js adds fallback #5 with 4 sample cron jobs before empty state check
  - Debug log: [Overlays] Demo mode: using sample cron data
  - Tested: Browser — cron panel shows "Daily morning briefing", "Check fleet health", etc.

- **MIS-001 + BUG-011: Missions panel always shows empty "All Clear" in demo mode**
  - Root cause: No demo missions fallback — only shows data from live OcStore sessions
  - Fix: Added demo mode branch with 1 active mission (65% progress) + 3 completed missions
  - Debug log: [Missions] Demo mode: showing sample missions
  - Tested: Browser — missions panel populated in demo mode

---

## v1.73.0 — 2026-03-23 19:45
### Fixed
- **CRON-001: Cron panel stuck on "Loading cron jobs..." in demo mode**
  - Root cause: panel-fixes.js checked wrong demo flag; overlays.js had no demo fallback
  - Fix: Unified demo detection across panel-fixes.js + overlays.js; added 4 sample cron jobs
  - Tested: Cron panel shows demo scheduled jobs in demo mode

- **BUG-015: Add Task fails with "Invalid JSON" error**
  - Root cause: readBody() returns parsed object, but oc-data.js called JSON.parse() again
  - Fix: Smart parse with type check
  - Tested: API returns 201 with valid task data

- **MIS-001 + BUG-011: Missions panel always shows empty "All Clear" in demo mode**
  - Root cause: No demo missions fallback — only shows data from live OcStore sessions
  - Fix: Added demo mode branch with 1 active mission + 3 completed missions
  - Tested: Missions panel populated in demo mode

### Changed
- Version bump: v1.72.2 -> v1.73.0

---

# SpawnKit Executive Office — CHANGELOG

## v1.72.0 — 2026-03-23 15:30
### Fixed
- **BLK-001: Overlay Management System** — All 13+ overlays were visible simultaneously on page load
  - Root cause: CSS display:none was overridden by later rules setting display:flex/block with opacity:0
  - Fix: Unified overlay hiding — all overlays use display:none !important as default
  - Fix: All .open state rules now use display:block !important; opacity:1 !important; pointer-events:auto !important
  - Fix: .theme-picker-overlay removed display:flex from default state (was overriding display:none)
  - Fix: .cron-overlay removed redundant opacity:0; pointer-events:none from default
  - Fix: Invalid CSS selector #.theme-picker-overlay-disabled replaced with .theme-picker-overlay
  - Tested: All overlays hidden by default, only appear when .open class is added

### Changed
- Version bump: v1.71.6-F005 → v1.72.0

---

## v1.71.6-F005 — Previous
- Last known version before QA audit

## v1.72.1 — 2026-03-23 16:15  
### Added
- **Panel Controller v1.0** — Complete overlay management system (`panel-controller.js`)
  - Global open/close functions for all 15 panels (openCronPanel, openMissionsPanel, etc.)
  - Single-panel rule: opening panel A closes panel B first
  - Escape key handler, backdrop click handler, close button handlers
  - Debug logging with [PanelCtrl] prefix
  - Exposed window.PanelCtrl for debugging
- Panel wiring: All quick action buttons now functional

### Changed  
- Version bump: v1.72.0 → v1.72.1
- HTML: Added panel-controller.js script include

## v1.72.2 — 2026-03-23 16:10
### Fixed
- **ONB-001: Onboarding wizard not triggering for first-time visitors**
  - Root cause: skAuthResolved event never dispatched in demo mode (no auth gate resolution)
  - Root cause: Fallback only triggered for users WITH a token (returning users), not new visitors
  - Fix 1: Auth safety fallback (3s timeout) now dispatches skAuthResolved event for demo mode
  - Fix 2: Added demo mode fallback in onboarding.js for users without token AND not onboarded
  - Debug logs: [Auth Safety] Dispatched skAuthResolved for demo mode
  - Debug logs: [Onboarding] Demo mode detected — scheduling onboarding after auth safety
  - Tested: Fresh visit (localStorage cleared) shows onboarding wizard at full screen after ~4s

### Changed
- Version bump: v1.72.1 → v1.72.2
