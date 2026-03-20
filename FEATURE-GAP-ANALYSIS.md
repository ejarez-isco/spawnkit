# SpawnKit Feature Gap Analysis: v1.70.4 → v1.71.2

**Analysis Date:** March 20, 2026  
**Target:** Identify features F005-F014 from backup-v1.71.2-agent branch for safe porting  
**Current Production:** v1.70.4 (commit ba7f5e7) - https://app.spawnkit.ai/office-medieval/  

## Executive Summary

**Total Changes:** 83,036 insertions, 720 deletions across 585 files  
**Features Identified:** F005-F014 (10 major features)  
**Risk Assessment:** Mixed - some low-risk additions, some high-risk core modifications  

---

## Complete Commit History (ba7f5e7..backup-v1.71.2-agent)

```
ec534a2 version: bump to 1.71.2-agent
93acaa0 Add enriched interactive features for Agent Orchestration and MLOps sections
c375318 Add Section 8: Production Deployment & MLOps + fix navigation
c7552d6 feat: F012 Real-Time Mission Dashboards + F013 Wrapper
1d27908 fix: restructure medieval chat menu to preserve FleetKit
abe0471 fix: correct readBody import in agent communication
d0a1ff9 feat: F013 Agent-to-Agent Communication System
096a224 fix: correct medieval hotbar duplicate keys and Summon integration
98c6193 fix: correct subagent routes import name
949eb70 fix: F004/F005 integration - add missing medieval scripts + API route
39ee513 feat: F004 agent management UI + F005 real-time notifications (#2)
07eda01 feat: Complete Telegram Mission Integration
1daa298 feat: Complete Mission UX Pattern implementation
1513b4a feat: F002 & F003 - Live Logs + Metrics UI + Phantom process fix
4d8f226 Add Section 7: AI Agents & Orchestration to AI Engineering course
d25d5c1 F011 PROGRESS: Intent routing system created
2d8a422 F010 COMPLETE: Persistent Agent Roles
ad5108c Final updates
f444e72 Add interactive Section 6: Vector Databases & Embeddings
735b70c Update server config
9f0666c Add interactive Section 5: Language Models & APIs
b40364b F010 COMPLETE: Persistent Agent Roles
15b3064 Add agent lifecycle management
3a4d6a2 Add interactive Section 4: AI vs AGI
254cd6d Add interactive Section 3: AI Engineer vs ML Engineer
584d6f0 RELEASE v1.71.0: F009 Shared Memory System Complete
0840052 Fix server conflicts and add course improvements
b712d26 Add interactive Section 2: What is an AI Engineer?
ec65034 F009: Add shared memory API routes (/api/memory endpoints)
d2cc791 CHERRY-PICK: v1.70.5-fixed - subagent routes sans casser 3D village
```

---

## Feature Breakdown by ID

### F005 - Real-Time Notifications System
**Commit:** 39ee513  
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** SpawnKit notifications backend

**Files Changed:**
- `server/shared/spawnkit-notifications.js` (new)
- `server/office-executive/index.html` (notification UI)
- `server/office-medieval/index.html` (notification integration)

**Functionality:**
- Real-time notification system for SpawnKit events
- WebSocket-based notification delivery
- UI integration for both Executive and Medieval themes
- Notification history and management

**Breaking Risk:** Low - self-contained notification system

---

### F006-F008 - AI Engineering Course Platform
**Commits:** ec65034, b712d26, 254cd6d, 3a4d6a2, f444e72, 9f0666c, 4d8f226, c375318, 93acaa0  
**Risk Level:** 🟢 LOW  
**Dependencies:** None (standalone course system)

**Files Added (major):**
```
course/
├── README.md
├── index.html (main course interface)
├── course.js (course engine)
├── interactive.css (course styling)
├── section2.js (What is an AI Engineer?)
├── section3-ai-vs-ml.js (AI vs ML Engineer)
├── section4-ai-vs-agi.js (AI vs AGI)
├── section5-language-models.js (LLMs & APIs)
├── section6-vectors-embeddings.js (Vector DBs)
├── section7-agents-orchestration.js (Agent Systems)
├── section8-mlops.js (MLOps & Deployment)
├── comparison.js (role comparisons)
├── composition.js (content composition)
├── day-simulator.js (workday simulation)
├── playground.js (interactive examples)
├── quiz.js (assessment system)
├── salary-explorer.js (career progression)
├── skills-assessment.js (skill evaluation)
└── styles.css (theme styling)
```

**Functionality:**
- Complete 8-section AI Engineering course
- Interactive demos and simulations
- Skill assessments and career guidance
- Role comparison tools
- Salary exploration features

**Breaking Risk:** None - completely isolated course system

---

### F009 - Shared Memory System
**Commits:** ec65034, 584d6f0  
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** New API routes, shared memory storage

**Files Changed:**
- `server/lib/memory-manager.js` (new)
- `server/routes/memory.js` (new)
- `server/shared-memory/` (new directory)
  - `communications.json`
  - `missions.json` 
  - `preferences.json`
  - `roster.json`
- `server/server.js` (route integration)

**Functionality:**
- Cross-agent memory pools
- Persistent storage for agent communications
- Mission state sharing
- Agent roster management
- `/api/memory` endpoints for CRUD operations

**Breaking Risk:** Medium - new API routes, could conflict with existing memory management

---

### F010 - Persistent Agent Roles
**Commits:** 2d8a422, b40364b, 15b3064  
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** Agent lifecycle system, OpenClaw session integration

**Files Changed:**
- `server/lib/agent-lifecycle.js` (new)
- `server/routes/agents.js` (enhanced)
- `server/shared-memory/roster.json` (agent definitions)
- Agent roster with predefined roles:
  - Chief of Staff (coordination)
  - QA Agent (quality assurance)
  - CFO Agent (financial)

**Functionality:**
- Persistent agent roster with specialized roles
- Agent lifecycle management
- OpenClaw session integration
- API endpoints: `/api/agents`, `/api/agents/:id/spawn`, `/api/agents/:id/message`

**Breaking Risk:** Medium - modifies existing agent routes, could conflict with current agent system

---

### F011 - Request Routing System
**Commits:** d25d5c1  
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** Intent classifier, routing logic

**Files Changed:**
- `server/lib/intent-classifier.js` (new)
- `server/lib/request-router.js` (new/modified)
- `server/routes/f011-simple.js` (new)
- `server/routes/f011-test-routes.js` (new)

**Functionality:**
- Intelligent request routing to specialized agents
- Intent classification system
- Route testing framework
- Request delegation logic

**Breaking Risk:** Medium - could interfere with existing request handling

---

### F002 & F003 - Live Logs + Metrics UI
**Commit:** 1513b4a  
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** WebSocket logging, metrics collection

**Files Changed:**
- `server/lib/websocket-logs.js` (new)
- `server/routes/logs-routes.js` (new)
- `server/routes/metrics-routes.js` (new)
- `server/office-executive/log-stream-ui.js` (new)
- `server/office-executive/usage-metrics-ui.js` (new)
- `server/mission-orchestrator.js` (modified)

**Functionality:**
- Real-time log streaming via WebSockets
- Live metrics dashboard
- Usage analytics UI
- Performance monitoring

**Breaking Risk:** Medium - modifies mission orchestrator, could affect mission system

---

### F012 - Real-Time Mission Dashboards
**Commit:** c7552d6  
**Risk Level:** 🟠 HIGH  
**Dependencies:** Mission WebSocket system, existing 3D mission houses

**Files Changed:**
- `server/lib/mission-websocket.js` (new)
- `server/routes/missions.js` (enhanced)
- `server/shared/mission-realtime-client.js` (new)
- Integration with existing Sycopa mission system

**Functionality:**
- WebSocket mission streaming at `/api/missions/stream`
- Real-time mission updates (<2 second latency)
- Auto-reconnection for mission status
- Integration with 3D mission houses

**Breaking Risk:** High - modifies core mission system that's working in production

---

### F013 - Agent-to-Agent Communication (Simplified)
**Commits:** d0a1ff9, c7552d6  
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** Agent communication API, WebSocket integration

**Files Changed:**
- `server/routes/agent-communication.js` (new)
- `server/shared/agent-communication-client.js` (new)
- `server/agent-demo-data.js` (new)
- UI integration in both Executive and Medieval themes
- Medieval: 'Council' button (key 8) in hotbar
- Executive: 'Agent Chat' button in Quick Actions

**Functionality:**
- Full messaging API with broadcast channels
- Agent registration and active status tracking
- Real-time communication panel UI
- Demo agents with sample conversations
- **Note:** F013 simplified as UI wrapper for OpenClaw sessions_send

**Breaking Risk:** Medium - new hotbar integration could conflict with existing controls

---

### F004 - Agent Management UI + 3D Assets
**Commit:** 39ee513  
**Risk Level:** 🟠 HIGH  
**Dependencies:** Massive 3D asset library, UI overhauls

**Files Added (massive):**
- `office-medieval/assets/castle/` (100+ GLB/PNG files)
- `office-medieval/assets/graveyard/` (100+ GLB/PNG files) 
- `office-medieval/assets/characters/` (18 characters + textures)
- `office-medieval/assets/emoticons/` (6 emoticon assets)
- 50+ medieval-*.js modules for 3D engine
- Complete UI overhaul for both themes

**Functionality:**
- Advanced 3D asset library for castle building
- Character system with 18 medieval characters
- Graveyard theme assets
- Map editor functionality
- Village customizer enhancements
- Agent management UI

**Breaking Risk:** High - massive 3D asset changes, could destabilize working 3D engine

---

## Missing Routes Analysis

**Current routes (v1.70.4):**
```
agents.js, auth.js, channels.js, chat.js, deploy.js, 
fleet.js, missions.js, oc-data.js, setup.js, subagent.js, webhooks-lemonsqueezy.js
```

**Added routes (v1.71.2):**
```
+ agent-communication.js (F013)
+ chat.js.backup (backup)
+ f011-simple.js (F011)
+ f011-test-routes.js (F011)
+ logs-routes.js (F002)
+ memory.js (F009)
+ metrics-routes.js (F003)
+ setup.js.backup (backup)
```

---

## Breaking Changes Identification

### High-Risk Changes:
1. **Mission System (F012)** - Modifies core mission orchestrator
2. **3D Assets (F004)** - 200+ new 3D files, could break WebGL stability
3. **Server.js Integration** - Multiple new route integrations

### Medium-Risk Changes:
1. **Agent Routes (F010)** - Modifies existing agent management
2. **Request Routing (F011)** - Could interfere with request handling
3. **Chat System** - Medieval hotbar changes for F013
4. **Memory System (F009)** - New persistent storage layer

### Low-Risk Changes:
1. **AI Course (F006-F008)** - Completely isolated
2. **Notifications (F005)** - Self-contained system
3. **Logs/Metrics UI** - Additive dashboards

---

## Dependencies Between Features

```
F009 (Shared Memory) ← F010 (Persistent Agents) ← F011 (Request Routing)
                                ↓
F004 (Agent UI) → F005 (Notifications) → F013 (Agent Comm) → F012 (Dashboards)
                                ↓
F002 (Live Logs) ← F003 (Metrics UI) ← F012 (Mission Dashboards)

Independent: F006-F008 (AI Course Platform)
```

---

## Recommended Porting Order (Safest First)

### Phase 1: Low-Risk Standalone Features
1. **F006-F008: AI Engineering Course** - Zero breaking risk, isolated system
2. **F005: Real-Time Notifications** - Self-contained, minimal integration

### Phase 2: Backend Infrastructure  
3. **F009: Shared Memory System** - Foundation for other features
4. **F002: Live Logs** - Monitoring for debugging subsequent features
5. **F003: Metrics UI** - Performance monitoring

### Phase 3: Agent System Features
6. **F010: Persistent Agent Roles** - Builds on F009
7. **F011: Request Routing** - Builds on F010 
8. **F013: Agent Communication** (UI wrapper only) - Builds on agent system

### Phase 4: High-Risk Core Features (Last)
9. **F012: Real-Time Mission Dashboards** - Modifies working mission system
10. **F004: Agent Management UI + 3D Assets** - Massive 3D changes, highest risk

---

## Risk Mitigation Recommendations

### Before Any Porting:
1. **Full backup** of current working v1.70.4
2. **Staging environment** setup matching production
3. **3D engine validation** test suite ready
4. **Rollback plan** documented

### Per-Feature Testing Protocol:
1. **Isolated testing** - Each feature in dedicated branch
2. **3D stability validation** - 30-second load test after each feature
3. **Production simulation** - Full user journey testing
4. **Performance regression** - Before/after metrics

### Critical Validation Points:
- **WebGL stability** after F004 3D asset integration
- **Mission system integrity** after F012 dashboard integration  
- **Agent communication** doesn't break existing agent spawning
- **Memory system** doesn't conflict with current state management

---

## File Change Matrix Per Feature

| Feature | Core Files | New Routes | 3D Assets | UI Changes | Breaking Risk |
|---------|------------|------------|-----------|------------|---------------|
| F005 | 3 | 0 | 0 | Executive + Medieval | 🟡 Medium |
| F006-F008 | 15+ | 0 | 0 | Isolated course | 🟢 Low |
| F009 | 4 | 1 | 0 | None | 🟡 Medium |
| F010 | 3 | 1 | 0 | Agent roster | 🟡 Medium |
| F011 | 4 | 2 | 0 | Request routing | 🟡 Medium |
| F002 | 5 | 1 | 0 | Executive logs | 🟡 Medium |
| F003 | 2 | 1 | 0 | Executive metrics | 🟡 Medium |
| F012 | 3 | 1 | 0 | Mission updates | 🟠 High |
| F013 | 5 | 1 | 0 | Hotbar + Executive | 🟡 Medium |
| F004 | 50+ | 0 | 200+ | Complete overhaul | 🟠 High |

---

**Document Status:** Complete  
**Next Action:** Begin Phase 1 with F006-F008 (AI Course) as isolated test