# SpawnKit Feature Porting Playbook

**Version:** 1.0  
**Date:** March 20, 2026  
**Source:** v1.71.2-agent (backup-v1.71.2-agent branch)  
**Target:** v1.70.4-clean (current production baseline)  
**Production:** https://app.spawnkit.ai/office-medieval/

---

## Table of Contents
1. [Overview](#overview)
2. [Pre-Port Setup](#pre-port-setup)
3. [Feature-by-Feature Porting](#feature-by-feature-porting)
4. [Post-Port Validation](#post-port-validation)
5. [Rollback Procedures](#rollback-procedures)
6. [Sign-off Criteria](#sign-off-criteria)

---

## Overview

### Porting Order (Risk-Optimized)
```
Phase 1: Backend Infrastructure
├── F009: Shared Memory System (foundation)
├── F002: Live Logs (monitoring)
└── F003: Metrics UI (monitoring)

~~DROPPED: F006-F008 AI Course — not core product, unnecessary bloat~~
F005: Notifications ⚠️ BRAINSTORM REQUIRED (do NOT blind port, separate session)

Phase 2: Backend Infrastructure
├── F009: Shared Memory System (foundation)
├── F002: Live Logs (monitoring)
└── F003: Metrics UI (monitoring)

Phase 3: Agent System Features
├── F010: Persistent Roles (builds on F009)
├── F011: Request Routing (builds on F010)
└── F013: Agent Communication (UI wrapper)

Phase 4: High-Risk Core Features
├── F012: Mission Dashboards (modifies mission system)
└── F004: 3D Assets + Agent UI (massive 3D changes)
```

### Dependencies
```
F009 → F010 → F011
F009 → F013 → F012
F002 + F003 → F012
F005 independent
F006-F008 independent
F004 independent (but highest risk)
```

---

## Pre-Port Setup

### 1. Environment Preparation
```bash
# Working directory should be /home/apocyz_runner/spawnkit/
cd /home/apocyz_runner/spawnkit/

# Confirm clean baseline
git status
git branch --show-current  # Should be: v1.70.4-clean

# Verify backup branch exists
git branch -a | grep backup-v1.71.2-agent

# Create backup of current working state
git tag baseline-pre-port-$(date +%Y%m%d-%H%M)
```

### 2. Baseline Test Validation
```bash
# Start server
npm start &
SERVER_PID=$!

# Wait for startup
sleep 5

# Test 3D engine loads
curl -f http://localhost:8765/office-medieval/ > /dev/null
if [ $? -eq 0 ]; then
    echo "✅ 3D engine baseline working"
else
    echo "❌ 3D engine baseline FAILED"
    kill $SERVER_PID
    exit 1
fi

# Test API endpoints
curl -f http://localhost:8765/api/oc/missions > /dev/null
echo "API baseline: $?"

# Stop server
kill $SERVER_PID

# Run automated tests
npm test
BASELINE_TEST_STATUS=$?
echo "Baseline test status: $BASELINE_TEST_STATUS"
```

### 3. Scripts Setup
```bash
# Make scripts executable
chmod +x scripts/port-feature.sh
chmod +x scripts/validate-port.sh

# Test scripts exist
ls -la scripts/
```

---

## Feature-by-Feature Porting

### F006-F008: AI Engineering Course Platform
**Risk Level:** 🟢 ZERO  
**Dependencies:** None  
**Isolation:** Complete (course/ directory)

#### Files to Port
```bash
# All course files (completely isolated)
course/
├── README.md
├── index.html
├── course.js
├── interactive.css
├── section2.js
├── section3-ai-vs-ml.js
├── section4-ai-vs-agi.js
├── section5-language-models.js
├── section6-vectors-embeddings.js
├── section7-agents-orchestration.js
├── section8-mlops.js
├── comparison.js
├── composition.js
├── day-simulator.js
├── playground.js
├── quiz.js
├── salary-explorer.js
├── skills-assessment.js
└── styles.css
```

#### Server.js Changes
**NONE REQUIRED** - Course is static files only

#### Porting Commands
```bash
./scripts/port-feature.sh F006-F008
```

#### Manual Steps
```bash
# Create feature branch
git checkout -b feature/F006-F008-ai-course

# Copy all course files
git checkout backup-v1.71.2-agent -- course/

# Commit
git add course/
git commit -m "feat: F006-F008 AI Engineering Course Platform"

# Test course loads
curl -f http://localhost:8765/course/ > /dev/null
echo "Course load test: $?"
```

#### Validation Tests
```bash
# 1. Course loads at /course/
curl -f http://localhost:8765/course/ > /dev/null

# 2. No regression on main app
curl -f http://localhost:8765/office-medieval/ > /dev/null

# 3. No new test failures
npm test
```

#### Rollback Command
```bash
git checkout v1.70.4-clean
git branch -D feature/F006-F008-ai-course
```

---

### F005: Real-Time Notifications System
**Risk Level:** 🟠 REQUIRES BRAINSTORM — DO NOT BLIND PORT  
**Dependencies:** None  
**Server Integration:** Notification routes

> ⚠️ **KIRA DIRECTIVE:** F005 needs refactoring and a careful brainstorm session
> before implementation. Do NOT cherry-pick from v1.71.2 directly.
> This feature touches both Executive and Medieval themes and the old
> implementation may have contributed to instability.
>
> **Required before porting:**
> 1. Architecture brainstorm session with Kira
> 2. Define notification scope and delivery mechanism
> 3. Clean implementation from scratch based on brainstorm outcome
> 4. Separate testing in isolation before theme integration

#### Files to Port
```bash
# Backend
server/shared/spawnkit-notifications.js

# Frontend integration (modifications)
server/office-executive/index.html (notification UI sections)
server/office-medieval/index.html (notification integration)
```

#### Server.js Changes
**NONE REQUIRED** - Uses existing static file serving

#### Porting Commands
```bash
./scripts/port-feature.sh F005
```

#### Manual Steps
```bash
# Create feature branch
git checkout -b feature/F005-notifications

# Copy notification system
git checkout backup-v1.71.2-agent -- server/shared/spawnkit-notifications.js

# Check UI integration diffs
git diff ba7f5e7..backup-v1.71.2-agent -- server/office-executive/index.html
git diff ba7f5e7..backup-v1.71.2-agent -- server/office-medieval/index.html

# Apply UI changes manually (notification panels only)
# ... manual HTML edits ...

# Commit
git add .
git commit -m "feat: F005 Real-Time Notifications System"
```

#### Validation Tests
```bash
# 1. Notification system initializes
curl -f http://localhost:8765/shared/spawnkit-notifications.js > /dev/null

# 2. UI loads without errors
curl -f http://localhost:8765/office-medieval/ > /dev/null
curl -f http://localhost:8765/office-executive/ > /dev/null

# 3. No console errors in browser (manual)
# 4. Notification functionality works (manual)
```

#### Rollback Command
```bash
git checkout v1.70.4-clean
git branch -D feature/F005-notifications
```

---

### F009: Shared Memory System
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** None (foundation feature)  
**Server Integration:** New /api/memory routes

#### Files to Port
```bash
# Backend
server/lib/memory-manager.js
server/routes/memory.js
server/shared-memory/
├── communications.json
├── missions.json
├── preferences.json
└── roster.json
```

#### Server.js Changes
```javascript
// Add imports (around line 58)
const memoryRoutes = require("./routes/memory");

// Add route handler (around line 167)
if (req.url.startsWith("/api/memory")) { if (await memoryRoutes(req, res, ctx) !== false) return; }

// Update routes list in startup log (line 233)
console.log(`   Routes: ${['auth','fleet','deploy','channels','agents','chat','missions','setup','oc-data','memory','subagent'].join(', ')}`);
```

#### Porting Commands
```bash
./scripts/port-feature.sh F009
```

#### Manual Steps
```bash
# Create feature branch  
git checkout -b feature/F009-shared-memory

# Copy memory system files
git checkout backup-v1.71.2-agent -- server/lib/memory-manager.js
git checkout backup-v1.71.2-agent -- server/routes/memory.js
git checkout backup-v1.71.2-agent -- server/shared-memory/

# Apply server.js changes
# ... manual edits to server/server.js ...

# Commit
git add .
git commit -m "feat: F009 Shared Memory System"
```

#### Validation Tests
```bash
# 1. Memory API endpoints respond
curl -f http://localhost:8765/api/memory > /dev/null
curl -f http://localhost:8765/api/memory/missions > /dev/null

# 2. Memory files created
ls -la server/shared-memory/

# 3. No API conflicts
npm test

# 4. Main app still works
curl -f http://localhost:8765/office-medieval/ > /dev/null
```

#### Rollback Command
```bash
git checkout v1.70.4-clean
git branch -D feature/F009-shared-memory
```

---

### F002 & F003: Live Logs + Metrics UI
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** None  
**Server Integration:** WebSocket logs + metrics routes

#### Files to Port
```bash
# Backend
server/lib/websocket-logs.js
server/routes/logs-routes.js
server/routes/metrics-routes.js

# Frontend
server/office-executive/log-stream-ui.js
server/office-executive/usage-metrics-ui.js

# Modified files
server/mission-orchestrator.js (enhanced logging)
```

#### Server.js Changes
```javascript
// Add imports
const LogStreamManager = require("./lib/websocket-logs");
const logsRoutes = require("./routes/logs-routes");
const metricsRoutes = require("./routes/metrics-routes");

// Add route handlers
if (req.url.startsWith("/api/logs")) { if (await logsRoutes(req, res, ctx) !== false) return; }
if (req.url.startsWith("/api/metrics")) { if (await metricsRoutes(req, res, ctx) !== false) return; }

// Initialize WebSocket at end of file
global.logStreamManager = new LogStreamManager(server);
console.log("📡 WebSocket log streaming enabled");
```

#### Porting Commands
```bash
./scripts/port-feature.sh F002-F003
```

#### Validation Tests
```bash
# 1. Log API responds
curl -f http://localhost:8765/api/logs > /dev/null

# 2. Metrics API responds  
curl -f http://localhost:8765/api/metrics > /dev/null

# 3. WebSocket logs initialize (check console)

# 4. Executive UI loads with new components
curl -f http://localhost:8765/office-executive/ > /dev/null
```

---

### F010: Persistent Agent Roles
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** F009 (Shared Memory)  
**Server Integration:** Enhanced /api/agents routes

#### Files to Port
```bash
# Backend
server/lib/agent-lifecycle.js
server/routes/agents.js (enhanced version)
server/shared-memory/roster.json (agent definitions)
```

#### Server.js Changes
```javascript
// Modify import (around line 58)
const persistentAgentRoutes = require("./routes/agents");

// Modify route handler (around line 169)
if (req.url.startsWith("/api/agents")) { if (await persistentAgentRoutes(req, res, ctx) !== false) return; }

// Original agent routes moved to subagent handling
if (req.url.startsWith('/api/oc/agents') ||
    req.url.startsWith('/api/oc/mcp')) { if (await subsubagentRoutes(req, res, ctx) !== false) return; }
```

#### Porting Commands
```bash
./scripts/port-feature.sh F010
```

#### Validation Tests
```bash
# 1. Agent API responds
curl -f http://localhost:8765/api/agents > /dev/null

# 2. Agent roster loaded
curl -f http://localhost:8765/api/agents/roster > /dev/null

# 3. No conflicts with existing agent routes
curl -f http://localhost:8765/api/oc/agents > /dev/null

# 4. Agent lifecycle functions
# ... manual testing ...
```

#### Prerequisite Check
```bash
# F009 must be deployed first
curl -f http://localhost:8765/api/memory > /dev/null || echo "❌ F009 required"
```

---

### F011: Request Routing System
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** F010 (Persistent Agents)  
**Server Integration:** New /api/f011 routes

#### Files to Port
```bash
# Backend
server/lib/intent-classifier.js
server/lib/request-router.js
server/routes/f011-simple.js
server/routes/f011-test-routes.js
```

#### Server.js Changes
```javascript
// Add import
const f011Routes = require("./routes/f011-test-routes");

// Add route handler
if (req.url.startsWith("/api/f011")) { if (await f011Routes(req, res, ctx) !== false) return; }
```

#### Porting Commands
```bash
./scripts/port-feature.sh F011
```

#### Validation Tests
```bash
# 1. Routing API responds
curl -f http://localhost:8765/api/f011 > /dev/null

# 2. Intent classification works
curl -X POST -d '{"message":"test"}' http://localhost:8765/api/f011/classify > /dev/null

# 3. No request handling conflicts
```

#### Prerequisite Check
```bash
# F010 must be deployed first
curl -f http://localhost:8765/api/agents > /dev/null || echo "❌ F010 required"
```

---

### F013: Agent-to-Agent Communication
**Risk Level:** 🟡 MEDIUM  
**Dependencies:** F010 (Agent System)  
**Server Integration:** Agent communication routes + UI changes

#### Files to Port
```bash
# Backend
server/routes/agent-communication.js
server/shared/agent-communication-client.js
server/agent-demo-data.js

# UI integrations
# Medieval: 'Council' button (key 8) in hotbar
# Executive: 'Agent Chat' button in Quick Actions
```

#### Server.js Changes
```javascript
// Add import
const { handleAgentCommunication } = require('./routes/agent-communication');

// Add route handlers (before existing agent routes)
if (req.url.startsWith('/api/oc/agents/message') ||
    req.url.startsWith('/api/oc/agents/register') ||
    req.url.startsWith('/api/oc/agents/active') ||
    req.url.startsWith('/api/oc/agents/broadcast') ||
    req.url.match(/^\/api\/oc\/agents\/[^\/]+\/messages/)) { 
  if (await handleAgentCommunication(req, res, ctx) !== false) return; 
}

// Initialize demo data at end
const { setupDemoData } = require('./agent-demo-data.js');
setTimeout(() => {
  setupDemoData();
}, 2000);
```

#### Porting Commands
```bash
./scripts/port-feature.sh F013
```

#### Validation Tests
```bash
# 1. Agent communication API responds
curl -f http://localhost:8765/api/oc/agents/active > /dev/null

# 2. Demo data loads
curl -f http://localhost:8765/api/oc/agents/broadcast > /dev/null

# 3. UI integrations work (manual)
# Check Medieval hotbar key 8
# Check Executive Quick Actions

# 4. No conflicts with existing agent routes
```

#### UI Integration Notes
- **Medieval:** Council button added to hotbar (key 8)
- **Executive:** Agent Chat button in Quick Actions panel
- **Risk:** Hotbar key conflicts possible

---

### F012: Real-Time Mission Dashboards
**Risk Level:** 🟠 HIGH  
**Dependencies:** Mission system (existing)  
**Server Integration:** Mission WebSocket + enhanced routes

**⚠️ WARNING: Modifies core mission system that's working in production**

#### Files to Port
```bash
# Backend
server/lib/mission-websocket.js
server/routes/missions.js (enhanced)
server/shared/mission-realtime-client.js
```

#### Server.js Changes
```javascript
// Add import
const MissionWebSocketManager = require('./lib/mission-websocket');

// Initialize at end
global.missionWebSocketManager = new MissionWebSocketManager(server);
console.log("🎯 Mission WebSocket streaming enabled");
```

#### Porting Commands
```bash
./scripts/port-feature.sh F012
```

#### ⚠️ CRITICAL Validation Tests
```bash
# 1. Mission API still responds (existing functionality)
curl -f http://localhost:8765/api/oc/missions > /dev/null

# 2. Mission WebSocket initializes
# Check console for "🎯 Mission WebSocket streaming enabled"

# 3. 3D mission houses still work
# Manual test: Create mission, verify 3D house appears

# 4. Mission stream endpoint
curl -f http://localhost:8765/api/missions/stream > /dev/null

# 5. Real-time updates work
# Manual test: Mission updates appear in <2 seconds
```

#### Rollback Strategy
**IMMEDIATE** rollback if:
- Mission creation fails
- 3D houses don't render
- WebSocket errors in console
- Mission API responses change

```bash
# Emergency rollback
git checkout v1.70.4-clean -f
npm start
# Verify production restored
```

---

### F004: Agent Management UI + 3D Assets
**Risk Level:** 🟠 CRITICAL  
**Dependencies:** None (but affects everything)  
**Server Integration:** Massive 3D asset additions

**⚠️ MAXIMUM RISK: 200+ 3D files, could break WebGL engine**

#### Files to Port (MASSIVE)
```bash
# 3D Assets (200+ files)
office-medieval/assets/castle/ (100+ GLB/PNG files)
office-medieval/assets/graveyard/ (100+ GLB/PNG files)
office-medieval/assets/characters/ (18 characters)
office-medieval/assets/emoticons/ (6 assets)

# Engine modules (50+ files)
office-medieval/medieval-*.js (complete 3D engine overhaul)

# UI overhauls
office-medieval/index.html (complete rewrite)
office-executive/index.html (agent management UI)
```

#### Server.js Changes
**NONE REQUIRED** - Static assets only

#### ⚠️ PRE-FLIGHT CHECKLIST
```bash
# 1. Full production backup
cp -r /home/apocyz_runner/spawnkit/ /home/apocyz_runner/spawnkit-backup-pre-f004/

# 2. Disk space check
df -h
# Need: ~500MB for assets

# 3. Memory check  
free -h
# WebGL memory requirements increase significantly

# 4. Browser compatibility test plan ready
```

#### Porting Commands
```bash
./scripts/port-feature.sh F004
```

#### ⚠️ CRITICAL Validation Tests
```bash
# 1. 3D engine loads without errors
curl -f http://localhost:8765/office-medieval/ > /dev/null

# 2. WebGL stability test (30 seconds)
# Manual: Load medieval office, leave open 30 seconds, check for:
# - Memory leaks
# - WebGL context loss
# - Rendering errors
# - FPS drops

# 3. Asset loading test
# Manual: Verify new assets load:
# - Castle components
# - Characters render
# - Graveyard assets
# - Emoticons display

# 4. Agent management UI
curl -f http://localhost:8765/office-executive/ > /dev/null

# 5. Core functionality preserved
# Manual: 
# - Mission creation still works
# - 3D houses render correctly
# - Village customization preserved
```

#### EMERGENCY Rollback Plan
**IMMEDIATE** rollback if ANY of these occur:
- WebGL context errors
- 3D engine fails to load
- Memory leaks detected
- FPS drops below 30
- Asset loading failures
- Console errors related to 3D

```bash
# EMERGENCY RESTORE
rm -rf /home/apocyz_runner/spawnkit/
mv /home/apocyz_runner/spawnkit-backup-pre-f004/ /home/apocyz_runner/spawnkit/
cd /home/apocyz_runner/spawnkit/
npm start
# Verify production restored immediately
```

---

## Post-Port Validation

### Automated Validation Checklist
```bash
# Run after each feature
./scripts/validate-port.sh

# Checks:
# ✅ Server starts successfully
# ✅ npm test passes
# ✅ 3D engine loads
# ✅ API endpoints respond
# ✅ No new console errors
# ✅ Performance baseline maintained
```

### Manual Validation Checklist

#### Core Functionality Test
- [ ] Medieval office loads in <5 seconds
- [ ] Executive office loads in <5 seconds  
- [ ] Mission creation works
- [ ] 3D mission houses render correctly
- [ ] Agent spawning works
- [ ] Chat system functional
- [ ] No console errors

#### New Feature Test  
- [ ] New feature initializes correctly
- [ ] Feature UI elements visible
- [ ] Feature API endpoints respond
- [ ] No conflicts with existing features
- [ ] Performance impact minimal

#### Regression Test
- [ ] All existing tests pass
- [ ] No new error logs
- [ ] Memory usage within normal range
- [ ] FPS maintains >30 in 3D view
- [ ] API response times <500ms

---

## Rollback Procedures

### Individual Feature Rollback
```bash
# For any single feature that fails
git checkout v1.70.4-clean
git branch -D feature/F0XX-feature-name

# Restart server
npm start

# Validate baseline restored
./scripts/validate-port.sh
```

### Emergency Production Rollback
```bash
# If multiple features deployed and production broken
git checkout v1.70.4-clean -f
git clean -fd  # Remove any untracked files

# Force restart
pkill node
npm start

# Validate production restored
curl -f https://app.spawnkit.ai/office-medieval/ > /dev/null
echo "Production status: $?"
```

### Partial Rollback Strategy
```bash
# If only specific features need rollback while keeping others:

# 1. Identify working features
git log --oneline | grep "feat: F0"

# 2. Create selective branch
git checkout -b emergency-partial-rollback v1.70.4-clean

# 3. Cherry-pick only working features
git cherry-pick <commit-hash-F006>
git cherry-pick <commit-hash-F005>
# ... (skip broken features)

# 4. Deploy partial rollback
npm start
```

---

## Sign-off Criteria

### Per-Feature Sign-off
✅ **Technical Validation**
- [ ] Feature deploys without errors
- [ ] All automated tests pass
- [ ] No performance regression >10%
- [ ] 3D engine stability maintained
- [ ] API response times <500ms

✅ **Functional Validation**  
- [ ] New feature works as designed
- [ ] No conflicts with existing features
- [ ] User interface functions correctly
- [ ] Error handling works

✅ **Production Safety**
- [ ] 30-second stability test passes
- [ ] Memory usage within normal range
- [ ] No console errors in browser
- [ ] Rollback procedure tested

### Phase Sign-off

✅ **Phase 1 (Zero Risk)**
- [ ] F006-F008 course loads at /course/
- [ ] F005 notifications display correctly
- [ ] No impact on core 3D functionality

✅ **Phase 2 (Backend Infrastructure)**  
- [ ] F009 memory API functional
- [ ] F002/F003 logs/metrics streaming
- [ ] Backend monitoring operational

✅ **Phase 3 (Agent System)**
- [ ] F010 persistent agents working
- [ ] F011 request routing functional
- [ ] F013 agent communication active

✅ **Phase 4 (High-Risk)**
- [ ] F012 mission dashboards operational
- [ ] F004 3D assets stable (critical)
- [ ] No WebGL stability issues

### Final Production Sign-off

✅ **Production Readiness**
- [ ] All phases completed successfully
- [ ] Full regression testing passed
- [ ] Performance benchmarks met
- [ ] Security review completed
- [ ] Rollback procedures validated

✅ **Deployment Checklist**
- [ ] Production backup created
- [ ] Deployment window scheduled
- [ ] Monitoring alerts configured
- [ ] Emergency contacts notified
- [ ] Rollback plan communicated

---

## Risk Mitigation Summary

### High-Risk Features (Execute Last)
1. **F012: Mission Dashboards** - Modifies working mission system
2. **F004: 3D Assets** - Could destabilize WebGL engine

### Medium-Risk Features (Monitor Closely)  
3. **F010-F011: Agent System** - Complex dependencies
4. **F013: Agent Communication** - UI integration risks
5. **F009: Shared Memory** - New persistent storage

### Zero-Risk Features (Execute First)
6. **F006-F008: AI Course** - Completely isolated
7. **F005: Notifications** - Self-contained system

### Mitigation Strategies
- **Phase-by-phase deployment** with validation gates
- **Immediate rollback** capability for each feature
- **3D stability monitoring** throughout process
- **Performance regression testing** at each step
- **Production backup** before any high-risk changes

---

**End of Porting Playbook**

*Next Steps: Execute scripts/port-feature.sh for Phase 1 features*