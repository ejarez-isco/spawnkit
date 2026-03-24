# SpawnKit Executive Office — Frontend Architecture v1.77.0

> **Date:** 2026-03-24  
> **Current URL:** https://app.spawnkit.ai/office-executive/
> **Version:** 1.82.3 (V2 Phase 3 Complete)
> **Total Files:** 36 JS + 3 CSS + 1 HTML

---

## 1. File Inventory

### 1.1 HTML
| File | Lines | Purpose |
|------|-------|---------|
| `index.html` | 837 | Main entry point. Active overlays, SVG avatars, onboarding wizard, inline scripts |

### 1.2 CSS (4 files, ~215KB total)
| File | Size | Purpose |
|------|------|---------|
| `styles.css` | 159KB | Main stylesheet — all overlay, grid, animation, agent, room styles |
| `mission-desk.css` | 25KB | Landing page, chat view, team grid, task list, channel cards |
| `mc-layout.css` | 22KB | Mission Control 3-column layout (largely unused post v1.76) |
| `unified-panel.css` | 9KB | v1.75+ design system — brainstorm-style overlay harmonization |

### 1.3 JavaScript (25 loaded files)

#### Core Framework (7 files)
| File | Lines | Purpose | Exports |
|------|-------|---------|---------|
| `auth.js` | 246 | Authentication, token management, API URL detection | `window.SpawnKit.auth` |
| `app.js` | 762 | App initialization, OcStore data management, SDK bridge | `window.SpawnKit`, `window.OcStore` |
| `main.js` | 801 | Legacy grid view, `closeAllPanels()`, agent detail, status bar | `window.closeAllPanels`, `window.openAgentDetail` |
| `overlay-manager.js` | 45 | Overlay z-index stack management | `window.OverlayManager` |
| `panel-controller.js` | 274 | Panel open/close coordination, ESC handling, history | `window.PanelController` |
| `demo-mode-patch.js` | 73 | Patches various modules for demo mode | Sets `window.__skDemoMode` |
| `panel-fixes.js` | 484 | Runtime fixes for panel behavior, demo fallbacks, cron/daily brief patching | Various patches |

#### Landing Page (1 file)
| File | Lines | Purpose | Exports |
|------|-------|---------|---------|
| `mission-desk.js` | 1,173 | Landing page IIFE — hero, chat, team grid, tasks, quick actions, channels, agent bar, panel routing | `window.MissionDesk` |

#### Modules — Overlays (9 files)
| File | Lines | Purpose | Trigger | Style | Exports |
|------|-------|---------|---------|-------|---------|
| `modules/overlays.js` | 1,372 | Cron, Memory, Detail, TODO, Remote overlays + Daily Brief | Legacy status bar, user menu | Slide-right | `window.openCronPanel`, `openMemoryPanel`, `openDetailPanel`, `openTodoForAgent`, `openDailyBriefPanel` |
| `modules/brainstorm.js` | 527 | Brainstorm / Boardroom — full-screen overlay with AI team debate | Quick Action "Brainstorm" | Full-screen glassmorphism | `window.openMeetingPanel`, `window.closeMeetingPanel` |
| `modules/active-missions.js` | 366 | **NEW v1.76.2** Active Missions — brainstorm-style mission list/detail | Quick Action "Active Missions" | Full-screen glassmorphism | `window.openActiveMissions`, `window.ActiveMissions` |
| `modules/settings.js` | 214 | Settings panel — API config, model selection, creator profile link | User menu → Settings | Slide-right | `window.openSettingsPanel`, `window.closeSettingsPanel` |
| `modules/marketplace.js` | 100 | Skill marketplace browser | Deprecated route | Slide-right | `window.openMarketplace` |
| `modules/skills-catalog.js` | 116 | Skills catalog / browser | Settings (v1.76+) | Slide-right | `window.openSkills` |
| `modules/creator-profile.js` | 134 | Creator profile editor | Settings → Profile | Slide-right | `window.openCreatorProfile` |

#### Mission Control (DELETED v1.77.3)
All Mission Control files deleted from disk. Replaced entirely by Active Missions module.

#### Standalone Feature Modules (10 files)
| File | Lines | Purpose | Status |
|------|-------|---------|--------|
| `onboarding.js` | 1,272 | 3-step onboarding wizard (Welcome → Connect → Enter) | ✅ Active |
| `deploy-wizard.js` | 481 | Deploy-to-cloud wizard for SpawnKit instances | ✅ Active |
| `channel-onboarding.js` | 1,295 | Full channel setup flow (Telegram, WhatsApp, etc.) | ✅ Active (disabled in demo v1.76) |
| `orchestration.js` | 900 | Orchestration overlay — tabbed view (Agents/Skills/Sessions/Missions/Setup) | ✅ Active (legacy) |
| `agents.js` | 305 | Agent data loader, real agent discovery from API | ✅ Active |
| `skill-forge.js` | 314 | Skill creation/editing interface | ✅ Active |
| `use-case-explorer.js` | 238 | Use case browser — discover what SpawnKit can do | ✅ Active |
| `skill-marketplace.js` | 182 | Marketplace browser for installing skills | ✅ Active |
| `exec-agent-pulse.js` | 147 | Agent pulse animation (status dots) | ✅ Active |
| `enhanced-agent-panel.js` | 364 | Enhanced agent detail with skills, TODO, activity | ✅ Active |

#### Deleted from Disk (15 files — v1.76.0 through v1.77.3)
All removed files have been deleted from disk. No orphan JS files remain.
Files: exec-chat-widget, upgrade-integration, smart-notifications, mc-core, mc-sidebar-left/center/right, mission-control (root + module), missions, chat (mailbox), swarm-ui, task-queue-manager, config, feature-toolbar, log-stream-ui, oc-data-store, usage-metrics-ui

#### Shared Libraries (3 files in `../lib/`)
| File | Purpose |
|------|---------|
| `../lib/theme-feedback.js` | Theme switching, dark/light mode |
| `../lib/demo-data.js` | Demo mode data provider |
| `../lib/spawnkit-sdk.js` | SpawnKit SDK — API client, auth, WebSocket |

---

## 2. Page / View Architecture

### 2.1 Landing Page (`md-landing`)

The main view. Displayed when `body.md-state-idle`.

```
┌──────────────────────────────────────────────────────┐
│ HEADER                                               │
│ ┌─────────────────────────────────────────────┬────┐ │
│ │ SpawnKit [Beta]                             │[👤]│ │
│ └─────────────────────────────────────────────┴────┘ │
│                                                      │
│ HERO                                                 │
│ ┌──────────────────────────────────────────────────┐ │
│ │ Hello! Your assistant is ready ✨                │ │
│ │ Ask me anything, or pick a quick action below.   │ │
│ └──────────────────────────────────────────────────┘ │
│                                                      │
│ CONNECT BANNER (hidden, shows when not connected)    │
│                                                      │
│ INPUT BAR                                            │
│ ┌────────────────────────────────────────────┬────┐  │
│ │ Type a message or ask a question...        │ [→]│  │
│ └────────────────────────────────────────────┴────┘  │
│                                                      │
│ SUGGESTION CHIPS                                     │
│ [☀️ Weather] [📰 News] [⏰ Reminder] [💡 What can?] │
│                                                      │
│ YOUR TEAM                                            │
│ [👑 CEO] [Atlas] [Forge] [Hunter] [Echo] [Sentinel]  │
│ [+ Add Agent]                                        │
│                                                      │
│ TODAY'S MISSIONS                            [+ Add]  │
│ ┌──────────────────────────────────────────────────┐ │
│ │ ⬜ Deploy navigation redesign v1.76    [▶ Start] │ │
│ │ ⬜ Revenue validation phase prep         [▶ ≡]   │ │
│ │ ✅ Fix UX accessibility issues           [✓ ≡]   │ │
│ │ ⬜ Beta launch planning                  [▶ ≡]   │ │
│ └──────────────────────────────────────────────────┘ │
│                                                      │
│ QUICK ACTIONS                                        │
│ [🎯 Active Missions] [🧠 Brainstorm]                │
│ [📅 Scheduled Tasks]                                 │
│                                                      │
│ CONNECTED CHANNELS                                   │
│ [✈️ Telegram ✓] [💬 WhatsApp ✓] [🔒 Signal]        │
│ [🎮 Discord] [🍎 iMessage] [📡 Slack]               │
│                                                      │
│ VERSION BADGE (bottom-right, fixed)                  │
│ v1.76.3 — Click for changelog                        │
└──────────────────────────────────────────────────────┘
```

#### Landing Page Elements Detail

| Element | ID | Behavior | Click Action |
|---------|-----|----------|-------------|
| **Logo** | — | Static "SpawnKit" + "Beta" badge | — |
| **User Avatar** | `mdUserMenu` | Shows initials or avatar image | Opens dropdown menu |
| **Hero Title** | `heroTitle` | "Hello! Your assistant is ready ✨" | — |
| **Hero Subtitle** | `heroSubtitle` | "Ask me anything..." | — |
| **Connect Banner** | `mdConnectBanner` | Hidden by default, shows in live mode when disconnected | "Connect" button |
| **Input Bar** | `missionDeskInput` | Text input for chatting with CEO agent | Enter → activates chat view |
| **Send Button** | `missionDeskSend` | Arrow icon, visible when input has text | Sends message, opens chat |
| **Suggestion Chips** | `missionDeskSuggestions` | 4 preset prompts | Click → fills input + sends |
| **Team Grid** | `missionDeskTeam` | 6 agent cards + "Add Agent" | Agent click → opens chat with that agent |
| **Add Agent** | (in team grid) | "+" card | Opens `addAgentOverlay` wizard |
| **Add Task** | `mdAddTaskBtn` | "+ Add Task" link | Inline form: input + Add button → appends task |
| **Task List** | `missionDeskTasks` | Drag-to-reorder mission tasks | Status toggle (⬜/🔄/✅), ▶ Start, ≡ drag, ✓ check |
| **Quick Action: Missions** | `data-action="missions"` | "🎯 Active Missions" | `openActiveMissions()` → full-screen overlay |
| **Quick Action: Brainstorm** | `data-action="boardroom"` | "🧠 Brainstorm" | `openMeetingPanel()` → full-screen overlay |
| **Quick Action: Schedule** | `data-action="schedule"` | "📅 Scheduled Tasks" | `openCronsPanel()` → slide-right overlay |
| **Channel Cards** | `missionDeskChannels` | 6 channel cards with connected/available status | Demo: no action. Live: channel config/status |
| **Version Badge** | `sk-version` | Fixed bottom-right, "v1.76.3" | Click → changelog popup overlay |

#### User Menu Dropdown (from avatar click)
| Item | Action |
|------|--------|
| ⚙️ Settings | `openSettingsPanel()` |
| 🎨 Themes | Opens `themePickerOverlay` |
| 🚀 Deploy | `DeployWizard.open()` |
| ↗️ Docs | Opens docs.openclaw.ai |
| 🔓 Logout | Clears tokens, reloads |

---

### 2.2 Chat View (`chatExpanded`)

Displayed when `body.md-state-chat`. Replaces landing page with slide transition.

```
┌──────────────────────────────────────────────────────┐
│ [←] Chat with Forge (CTO)                    [● On] │
│                                                      │
│ CHAT THREAD                                          │
│ ┌──────────────────────────────────────────────────┐ │
│ │ You: How's the deploy going?                     │ │
│ │                                                  │ │
│ │ [Forge avatar] Build is at 92%. Running          │ │
│ │ final tests now.                                 │ │
│ │                                                  │ │
│ │ You: Great, let me know when ready.              │ │
│ │                                                  │ │
│ │ [Forge avatar] Tests are passing. Ready for      │ │
│ │ deployment review.                               │ │
│ └──────────────────────────────────────────────────┘ │
│                                                      │
│ AGENT BAR (switchable)                               │
│ [CEO] [Atlas] [Forge●] [Hunter] [Echo] [Sentinel]   │
│                                                      │
│ INPUT                                                │
│ ┌────────────────────────────────────────────┬────┐  │
│ │ Follow up...                               │ [→]│  │
│ └────────────────────────────────────────────┴────┘  │
└──────────────────────────────────────────────────────┘
```

| Element | ID | Behavior |
|---------|-----|----------|
| **Back Button** | `chatBackBtn` | Returns to landing (`deactivate()`) |
| **Chat Title** | `mdChatTitle` | Dynamic: "Chat with {Agent} ({Role})" |
| **Status Dot** | `chatStatusDot` | Green dot + "Connected" label |
| **Chat Thread** | `mdChatThread` | Scrollable message list, auto-scroll to bottom |
| **Agent Bar** | `chatAgentBar` | Horizontal agent avatars. Active = blue glow. Click = switch agent |
| **Chat Input** | `mdChatInput` | Text input for follow-up messages |
| **Send Button** | `mdChatSend` | Sends message to current agent |

**Chat Behavior:**
- Messages stored per-agent: `localStorage['spawnkit-chat-{agentId}']`
- Demo mode: role-specific simulated responses with 0.8-2s typing delay
- Live mode: `POST /api/oc/chat` with `{ message, agent }` body
- AI messages show agent-specific SVG avatar
- User messages right-aligned, AI messages left-aligned with avatar

---

### 2.3 Overlays / Panels (Full Inventory)

#### FULL-SCREEN OVERLAYS (brainstorm-style glassmorphism)

##### 2.3.1 Active Missions (`activeMissionsOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Quick Action "🎯 Active Missions" or task ▶ Start |
| **JS** | `modules/active-missions.js` |
| **Open** | `window.openActiveMissions()` |
| **Close** | Backdrop click, ← button, ESC |
| **Style** | `meeting-overlay` class (full-screen, glassmorphism backdrop) |
| **Sub-views** | Mission List → Mission Detail (in-page navigation) |

**Mission List View:**
```
┌─────────────────────────────────────────────────────┐
│ [←] 🎯 Active Missions                             │
│                                                     │
│ 🔴 ACTIVE (1)                                      │
│ ┌─────────────────────────────────────────────────┐ │
│ │ QA Sprint: Landing Page Redesign         65%    │ │
│ │ Forge, Sentinel • 12m ago • 📄 3 files         │ │
│ │ ████████████████░░░░░░░░                        │ │
│ └─────────────────────────────────────────────────┘ │
│                                                     │
│ ⏳ QUEUED (1)                                       │
│ ┌─────────────────────────────────────────────────┐ │
│ │ Revenue Dashboard Analytics             Queued  │ │
│ │ Hunter, Atlas • 📄 1 file                      │ │
│ └─────────────────────────────────────────────────┘ │
│                                                     │
│ ✅ COMPLETED TODAY (1)                              │
│ ┌─────────────────────────────────────────────────┐ │
│ │ Deploy v1.75 to production              ✓ Done  │ │
│ │ Forge, Sentinel • 1.5h ago • 📄 2 files        │ │
│ └─────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

**Mission Detail View (click on a mission):**
```
┌─────────────────────────────────────────────────────┐
│ [←] QA Sprint: Landing Page Redesign    [🟢 Active] │
│                                                     │
│ Progress ─────────────────────────────── 65%        │
│ ████████████████████░░░░░░░░░░░                     │
│                                                     │
│ ┌─── 📝 LIVE TODO ──────────────────────────────┐  │
│ │ ✅ Run test suite on all pages                 │  │
│ │ ✅ Fix navigation accessibility                │  │
│ │ ⬜ Browser compatibility check                 │  │
│ │ ⬜ Performance audit (Lighthouse)              │  │
│ └────────────────────────────────────────────────┘  │
│                                                     │
│ ┌─── 🤖 ACTIVE AGENTS ──────────────────────────┐  │
│ │ [Forge avatar] Forge — CTO • 🟢 Active        │  │
│ │ [Sentinel avatar] Sentinel — QA • 🟢 Active   │  │
│ └────────────────────────────────────────────────┘  │
│                                                     │
│ ┌─── 💬 MISSION CHAT ───────────────────────────┐  │
│ │ Forge • 12m ago                                │  │
│ │ Test suite passing — 94% coverage.             │  │
│ │                                                │  │
│ │ Sentinel • 8m ago                              │  │
│ │ Found 2 accessibility issues. Patching now.    │  │
│ └────────────────────────────────────────────────┘  │
│                                                     │
│ ┌─── 📁 FILES ──────────────────────────────────┐  │
│ │ 📄 qa-report.md                      4.2 KB   │  │
│ │ 📄 test-results.json                 12 KB    │  │
│ │ 📄 accessibility-audit.md            2.1 KB   │  │
│ └────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

##### 2.3.2 Brainstorm / Boardroom (`meetingOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Quick Action "🧠 Brainstorm" |
| **JS** | `modules/brainstorm.js` |
| **Open** | `window.openMeetingPanel()` |
| **Close** | Backdrop click, ← button, ESC |
| **Style** | `meeting-overlay` class (full-screen, glassmorphism backdrop) |

**Empty State:**
```
┌─────────────────────────────────────────────────────┐
│ [←] 🏛️ Executive Boardroom                         │
│                                                     │
│              🧠 Brainstorm Room                     │
│   Your AI team debates ideas together.              │
│                                                     │
│   ┌───────────────────────────────────────────┐     │
│   │ What should your team work on?            │     │
│   │ ┌───────────────────────────────────────┐ │     │
│   │ │ e.g. What is the best stablecoin...   │ │     │
│   │ └───────────────────────────────────────┘ │     │
│   │ 📎 Attach file                            │     │
│   │ Complexity: [⚡ Quick] [🔍 Deep] [🔬]    │     │
│   │ [Start Brainstorm →]                      │     │
│   └───────────────────────────────────────────┘     │
│                                                     │
│   📡 Echo researches → 🔬 Forge verifies →          │
│   😈 Sentinel challenges → 🎯 CEO synthesizes       │
│                                                     │
│   ── Previous Sessions ──                           │
│   (list of past brainstorms)                        │
└─────────────────────────────────────────────────────┘
```

**Active Brainstorm:**
- Streaming response with agent contributions
- File attachment support (txt, md, json, csv, pdf)
- Complexity selector: Quick / Deep / Thorough
- History of past sessions in localStorage

##### 2.3.3 Mission Control (`missionControlOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Legacy routes, some agent click paths |
| **JS** | `modules/mission-control.js` + `mc-core.js` |
| **Open** | `window.MissionControl.open()` |
| **Style** | `mc-overlay` — full-screen 3-column layout |
| **Status** | ⚠️ **Partially superseded by Active Missions** — still loads, MC sidebars removed |

```
┌───────────┬─────────────────────────┬───────────┐
│ LEFT      │ CENTER                  │ RIGHT     │
│ (removed) │ Chat + Agent Select     │ (removed) │
│           │ Model Selector          │           │
│           │ Input + Send            │           │
└───────────┴─────────────────────────┴───────────┘
```
Note: `mc-sidebar-left.js`, `mc-center.js`, `mc-sidebar-right.js` no longer loaded since v1.76.0. Only `mc-core.js` still loads.

#### SLIDE-RIGHT OVERLAYS

##### 2.3.4 CEO Communications / Mailbox (`mailboxOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | **REMOVED from Quick Actions v1.76.0** — still in HTML |
| **JS** | `modules/chat.js` |
| **Open** | `window.openMailbox(tab)` |
| **Style** | `mailbox-overlay` — slide-right panel |
| **Status** | ⚠️ **Scheduled for removal** — Kira sees no value |

3 tabs: Chat (target selector + messages), Messages (inbox), Activity (feed).

##### 2.3.5 Cron / Scheduled Tasks (`cronOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Quick Action "📅 Scheduled Tasks" |
| **JS** | `modules/overlays.js` (cron section) |
| **Open** | `window.openCronsPanel()` |
| **Style** | `cron-overlay` — slide-right |

Shows cron jobs with name, schedule, status (enabled/disabled), next run.
Demo mode: 4 sample cron jobs (Morning Briefing, Backup, Health Check, Memory Cleanup).

##### 2.3.6 Legacy Missions Panel (`missionsOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Legacy status bar button |
| **JS** | `modules/missions.js` |
| **Open** | `window.openMissionsPanel()` |
| **Style** | `cron-overlay` — slide-right |
| **Status** | ⚠️ **Superseded by Active Missions** — still in HTML/JS |

Shows active subagents, sessions, + New Mission launcher.

##### 2.3.7 Memory View (`memoryOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Legacy status bar button |
| **JS** | `modules/overlays.js` (memory section) |
| **Open** | `window.openMemoryPanel()` |
| **Style** | `memory-overlay` — slide-right |

Shows MEMORY.md content from connected OpenClaw instance. Live mode only.

##### 2.3.8 Agent Detail (`detailOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Legacy grid agent click |
| **JS** | `modules/overlays.js` (detail section) + `enhanced-agent-panel.js` |
| **Open** | `window.openDetailPanel(agentId)` |
| **Style** | `detail-overlay` — slide-right |

Shows agent avatar, name, role, status, current task, skills, TODO list.

##### 2.3.9 Agent TODO (`todoOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Agent detail → TODO button |
| **JS** | `modules/overlays.js` (todo section) |
| **Open** | `window.openTodoForAgent(agentId)` |
| **Style** | `todo-overlay` — slide-right |

Shows agent-specific TODO items from OpenClaw.

##### 2.3.10 Settings (`settingsOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | User menu → Settings |
| **JS** | `modules/settings.js` |
| **Open** | `window.openSettingsPanel()` |
| **Style** | `detail-overlay` — slide-right (440px) |

API URL config, model selection, agent management, creator profile link.

##### 2.3.11 Remote Offices / Fleet (`remoteOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Legacy status bar button |
| **JS** | `modules/overlays.js` (remote section) |
| **Open** | `window.openRemotePanel()` |
| **Style** | `cron-overlay` — slide-right |

FleetKit feature — shows connected remote SpawnKit instances. Hidden in demo, key for live.

##### 2.3.12 Orchestration (`orchestrationOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Internal routing (mission-desk panel routes) |
| **JS** | `orchestration.js` |
| **Open** | Button click + tab select |
| **Style** | `cron-overlay` — slide-right (680px, 85vh) |

Tabbed view: Agents / Skills / Sessions / Missions / Setup.

#### CENTER MODALS

##### 2.3.13 Chat History (`chatHistoryOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Chat panel → History button |
| **JS** | `modules/chat.js` |
| **Open** | `window.openChatHistory()` |
| **Style** | `chat-history-overlay` — center modal |

Unified chat history across all channels/targets.

##### 2.3.14 Add Agent Wizard (`addAgentOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | Team grid "+" button or inactive agent click |
| **JS** | `modules/overlays.js` |
| **Open** | `window.openAddAgentWizard()` |
| **Style** | `chat-history-overlay` — center modal (z-index: 10001) |

Agent creation: name, role, model, skills selection.

##### 2.3.15 Theme Picker (`themePickerOverlay`)
| Property | Value |
|----------|-------|
| **Trigger** | User menu → Themes |
| **JS** | Inline onclick handlers |
| **Style** | `theme-picker-overlay` — center modal |

Color themes: Default, Ocean, Forest, Sunset, Midnight, Rose, Slate.

##### 2.3.16 Activate Agent Modal (`activateAgentModal`)
| Property | Value |
|----------|-------|
| **Trigger** | Agent activation flow |
| **JS** | `enhanced-agent-panel.js` |
| **Style** | Center modal with 2 steps |

Step 1: Select skills (recommended + all, max 3). Step 2: Confirmation.

#### SPECIAL OVERLAYS

##### 2.3.17 Onboarding Wizard (`onboardingWizard`)
| Property | Value |
|----------|-------|
| **Trigger** | First visit (no `spawnkit-onboarding-done` in localStorage) |
| **JS** | `onboarding.js` |
| **Style** | `<dialog>` element — full-screen modal |

3 steps: Welcome → Connect (Claude/OpenAI) → All Set / Enter Office.

##### 2.3.18 Deploy Wizard
| Property | Value |
|----------|-------|
| **Trigger** | User menu → Deploy |
| **JS** | `deploy-wizard.js` |
| **Open** | `window.DeployWizard.open()` |
| **Style** | Custom full-screen overlay |

Multi-step deployment flow for SpawnKit instances.

##### 2.3.19 Changelog Popup
| Property | Value |
|----------|-------|
| **Trigger** | Click on version badge |
| **JS** | Inline script in index.html (line ~1145) |
| **Style** | Dynamic overlay created on click |

Shows version history from hardcoded changelog array.

##### 2.3.20 Daily Brief Panel
| Property | Value |
|----------|-------|
| **Trigger** | `window.openDailyBriefPanel()` — was Quick Action (removed v1.76) |
| **JS** | `panel-fixes.js` + `modules/overlays.js` |
| **Style** | Slide-right |

Weather, calendar, news summary. Still accessible programmatically.

---

## 3. Navigation Flow Map

```
                    ┌──────────────────┐
                    │   ONBOARDING     │
                    │   (first visit)  │
                    └────────┬─────────┘
                             │ "Enter Your Office →"
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                      LANDING PAGE                               │
│                                                                 │
│  ┌─────────┐  ┌──────────┐  ┌────────────┐  ┌──────────────┐  │
│  │ Input   │  │ Team     │  │ Tasks      │  │ Quick        │  │
│  │ Bar     │  │ Grid     │  │ List       │  │ Actions      │  │
│  └────┬────┘  └────┬─────┘  └─────┬──────┘  └──────┬───────┘  │
│       │            │              │                 │           │
│       │            │              │     ┌───────────┼──────┐   │
│       │            │              │     │           │      │   │
│       ▼            ▼              ▼     ▼           ▼      ▼   │
│    CHAT VIEW   CHAT VIEW    ACTIVE   ACTIVE    BRAINSTORM CRON │
│   (with CEO)  (with agent) MISSIONS MISSIONS   OVERLAY   OVLY │
│                              (▶)     (🎯)                      │
│                                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                     │
│  │ User     │  │ Channels │  │ Version  │                     │
│  │ Menu     │  │ (demo:   │  │ Badge    │                     │
│  └────┬─────┘  │  no-op)  │  └────┬─────┘                     │
│       │        └──────────┘       │                            │
│       │                           ▼                            │
│   ┌───┼────────────┐        CHANGELOG                          │
│   │   │            │        POPUP                              │
│   ▼   ▼       ▼    ▼                                           │
│ SETT THEMES DEPLOY DOCS                                        │
└─────────────────────────────────────────────────────────────────┘

CHAT VIEW ──────────────────────────────────
│
├── Agent Bar → switch between agents
├── Back (←) → Landing Page
└── Send message → API/demo response

ACTIVE MISSIONS ────────────────────────────
│
├── Mission List
│   ├── Click mission → Mission Detail
│   └── Back (←) → Close overlay
│
└── Mission Detail
    ├── TODO toggles (interactive)
    ├── Agent list
    ├── Mission chat
    ├── File list
    └── Back (←) → Mission List

BRAINSTORM ─────────────────────────────────
│
├── Empty state → textarea + complexity + start
├── Active → streaming AI response
├── Completed → markdown result + history
└── Back (←) → Close overlay

SETTINGS ───────────────────────────────────
│
├── API URL / Token config
├── Model selection
├── Agent management
├── Creator Profile (sub-panel)
└── Skills (moved here v1.76)
```

---

## 4. Data Flow

### 4.1 Demo Mode
| Data | Storage | Key |
|------|---------|-----|
| Chat history per agent | localStorage | `spawnkit-chat-{agentId}` |
| Mission tasks | localStorage | `spawnkit-mission-tasks` |
| Active missions | localStorage | `spawnkit-missions` |
| Brainstorm history | localStorage | `spawnkit-brainstorm-history` |
| User name/avatar | localStorage | `spawnkit-user-name`, `spawnkit-user-avatar` |
| Demo mode flag | localStorage + URL | `spawnkit-demo-mode` or `?demo=1` |
| Onboarding done | localStorage | `spawnkit-onboarding-done` |
| Theme | localStorage | `spawnkit-theme` |
| Extra tasks (legacy) | localStorage | `spawnkit-extra-tasks` |
| API token | localStorage | `spawnkit-api-token` |

### 4.2 Live Mode
| Data | Source | Endpoint |
|------|--------|----------|
| Chat | WebSocket + REST | `POST /api/oc/chat` |
| Sessions/Missions | OcStore polling | `GET /api/oc/sessions` |
| Tasks/TODO | OcStore | `GET/POST /api/oc/tasks` |
| Agent list | REST | `GET /api/oc/agents` |
| Cron jobs | REST | `GET /api/oc/crons` |
| Memory | REST | `GET /api/oc/memory` |
| Brainstorm | REST | `POST /api/brainstorm` |
| Notifications | WebSocket | `/api/notifications/stream` |

---

## 5. Keyboard Shortcuts

| Key | Context | Action |
|-----|---------|--------|
| `ESC` | Any overlay open | Close overlay (or navigate back in Active Missions) |
| `Enter` | Input bar focused | Send message |
| `/` | Landing page | Focus input bar (if enabled) |

---

## 6. Hidden / Legacy Elements (REMOVED v1.77.0)

**All dead HTML removed in v1.77.0 cleanup:**
| Element | ID | Status | Notes |
|---------|-----|--------|-------|
| Grid View | `gridView` | **REMOVED** | Legacy office grid with 7 rooms — 348 lines deleted |
| Hierarchy View | `hierarchyView` | **REMOVED** | Legacy org chart — empty div removed |
| Status Bar stubs | `missionsBtn`, `cronBtn`, etc. | **REMOVED** | Hidden button stubs — no longer needed |
| Chat Overlay | `chatOverlay` | **REMOVED** | Legacy CEO Chat overlay — replaced by chat view |
| Mailbox Overlay | `mailboxOverlay` | **REMOVED** | CEO Communications — Kira said no value |
| Legacy Missions Overlay | `missionsOverlay` | **REMOVED** | Old missions panel — replaced by Active Missions |
| Mission Control Overlay | `missionControlOverlay` | **REMOVED** | 3-column MC layout — replaced by Active Missions |
| Chat Resume Btn | `mdChatResumeBtn` | `display:none!important` | Still present, permanently hidden |

**HTML reduction: 1,185 → 837 lines (-29%)**

---

## 7. Theme System

7 themes available via Theme Picker:
| Theme | Key | Primary Color |
|-------|-----|--------------|
| Default | `default` | iOS Blue (#007AFF) |
| Ocean | `ocean` | Deep Blue (#0066CC) |
| Forest | `forest` | Green (#2D7D46) |
| Sunset | `sunset` | Orange (#FF6B35) |
| Midnight | `midnight` | Purple (#6C5CE7) |
| Rose | `rose` | Pink (#E84393) |
| Slate | `slate` | Gray (#636E72) |

All themes use CSS custom properties defined in `styles.css`.
Dark mode support via `prefers-color-scheme` media query.

---

## 8. v1.77.0 Cleanup Summary

**Dead Code Removal:**
- **HTML:** 1,185 → 837 lines (-348 lines, -29%)
- **JS loaded:** 34 → 28 files (-6 scripts, ~180KB less)
- **Disk space:** 12 dead files deleted (backups, unused modules)
- **Overlays removed:** 7 (chat, mailbox, missions, MC, grid, hierarchy, status bar)
- **Dangling refs:** 15+ fixed across 4 JS files

**Performance impact:**
- Page load: ~180KB less JS + smaller HTML DOM
- Memory: fewer event listeners, DOM nodes, globals
- Maintenance: 6,639 lines of code removed from git history

---

## 9. Navigation Redesign — COMPLETE ✅

All 7 phases completed (v1.76.0 → v1.77.3):

| Phase | Version | Summary |
|-------|---------|---------|
| 1. Prune & Clean | v1.76.0 | Removed 6 scripts, 3 quick actions |
| 2. Chat Refactor | v1.76.1 | Multi-agent chat, role-specific demo |
| 3. Active Missions | v1.76.2 | Brainstorm-style mission list/detail |
| 4. Task List | v1.76.3 | Drag-to-reorder, sequential execution |
| 5. Panel Consistency | v1.77.1-2 | All overlays → full-screen brainstorm-style |
| 6. Skills → Settings | v1.77.2 | Skills inside Settings, Settings full-screen |
| 7. Dead Code Cleanup | v1.77.0-3 | 15 files deleted, 348 HTML lines removed |

### Future Optimizations (not blocking):
- [ ] `orchestration.js` — 900 lines, could be lazy-loaded or simplified
- [ ] `channel-onboarding.js` — 1,295 lines, could be lazy-loaded
- [ ] Consider bundling JS files for production (currently 25 separate requests)

---

## 10. V2 Phase 3 — New Files (v1.81.0 → v1.82.3)

### 10.1 Libraries (`lib/`)
| File | Lines | Purpose | Exports |
|------|-------|---------|---------|
| `lib/markdown-renderer.js` | 176 | Markdown → sanitized HTML via marked.js | `window.MarkdownRenderer` |
| `lib/todo-widget.js` | 177 | Interactive TODO checklist component | `window.TodoWidget` |
| `lib/state-manager.js` | 160 | Reactive data layer (AppState) | `window.AppState` |
| `lib/app-shell.js` | 180 | Hash routing + app init | `window.AppShell` |

### 10.2 Components (`components/`)
| File | Lines | Purpose | Exports |
|------|-------|---------|---------|
| `components/agent-card.js` | 80 | Agent card: avatar, name, role, status | `window.AgentCard` |
| `components/skill-badge.js` | 60 | Skill pill with install/remove action | `window.SkillBadge` |
| `components/memory-viewer.js` | 120 | File tree sidebar + markdown content | `window.MemoryViewer` |
| `components/skill-suggestions.js` | 100 | Suggested skills card from proposals | `window.SkillSuggestions` |

### 10.3 Pages (`pages/`)
| File | Lines | Purpose | Exports |
|------|-------|---------|---------|
| `pages/agent-detail.js` | 280 | Full agent detail: Chat/Skills/Memory/TODO/Activity | `window.AgentDetailPage` |
| `pages/skill-manager.js` | 170 | Skill management: Installed/Marketplace/Create | `window.SkillManager` |
| `pages/autoevolve-dashboard.js` | 200 | AutoEvolve targets, history, run actions | `window.AutoEvolveDashboard` |

### 10.4 CSS
| File | Size | Purpose |
|------|------|---------|
| `markdown.css` | 176 lines | Markdown rendering styles |
| `unified-panel.css` | +520 lines | Component library CSS (TodoWidget, AgentCard, SkillBadge, MemoryViewer, tabs, etc.) |

### 10.5 CDN Dependencies
| Library | Purpose |
|---------|---------|
| `marked.js` | Markdown → HTML parsing (GFM, tables, task lists) |
| `highlight.js@11` | Syntax highlighting in code blocks |

### 10.6 Hash Routes (AppShell)
| Hash | Target | Handler |
|------|--------|---------|
| `#brainstorm` | Brainstorm overlay | `openMeetingPanel()` |
| `#missions` | Active Missions | `openActiveMissions()` |
| `#settings` | Settings panel | `openSettingsPanel()` |
| `#agent/:id` | Agent Detail Page | `openAgentDetailPage(id)` |
| `#skills` | Skill Manager | `openSkillManager()` |
| `#autoevolve` | AutoEvolve Dashboard | `openAutoEvolveDashboard()` |
| `#schedule` | Scheduled Tasks | `openCronPanel()` |
