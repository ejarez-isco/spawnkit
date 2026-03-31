# SpawnKit Changelog

## v1.86.1 — 2026-03-28
### Fixed
- **`oc-reader.js`**: Scan nvm directories for built-in skills path across platforms
- **`mission-desk.js`**: Auto-detect skills dir + expose `handleAgentClick` globally

## v1.86.0 — 2026-03-27
### Added — 4-Step Agent Creation Wizard + Agent Management Dashboard
- 4-step Agent Creation Wizard (Name → Role → Model → Skills assignment)
- Skills assignment step with role-based recommendations and max-3 counter
- Agent Management Dashboard at `/agent-management` with fleet overview and real-time monitoring
- Auto-refresh every 5 seconds from `/api/dashboard/snapshot`
- Agent Dashboard link added to main page navigation

## v1.83.3 — 2026-03-25
### Fixed — Settings Panel + Overlay Guards + API 404
- **`mission-desk.js`**: Settings dropdown now calls `window.openSettingsPanel()` directly (was clicking non-existent `settingsBtn`)
- **`modules/overlays.js`**: Null guards on ALL remaining getElementById calls: memoryBtn, remoteBtn, detailBackdrop, todoBackdrop, cronCreate*
- **`server.js`**: API 404 catch-all — unmatched `/api/*` routes return `{"error":"Not found"}` instead of HTML
- **Result**: Zero console errors on fresh page load. Settings panel renders content. All overlays safe.

## v1.83.0 — 2026-03-25
### Fixed — Executive Office Critical JavaScript Bugs
- **`server/office-executive/modules/active-missions.js`**: Fixed TypeError on .find() by adding Array.isArray guard and fixing operator precedence in agent lookup
- **`server/office-executive/modules/overlays.js`**: Added null guards for DOM elements (cronBtn, cronBackdrop, cronClose) to prevent "Cannot read properties of null" errors
- **`server/office-executive/modules/settings.js`**: Added null guards for DOM elements (settingsBtn, settingsBackdrop, settingsClose) and improved error logging in catch blocks
- **`server/office-executive/mission-desk.js`**: Fixed SyntaxError by removing orphaned catch block and duplicate task creation code from merge conflict

## v1.79.7 — 2026-03-24
### Added — Phase 1 Feature 8: Memory Topology API + Integration
- **`server/routes/memory.js`**: Added `GET /api/memory/topology` endpoint
- Returns visualization-ready map of shared files and per-agent link status
- **`server/server.js`**: Registered `/api/skills` route module
- All Phase 1 features integrated and mountable

## v1.79.6 — 2026-03-24
### Added — Phase 1 Feature 7: Skill Assignment API
- **`server/routes/skills.js`**: NEW — Skill management REST endpoints (~150 LOC)
- `GET /api/skills`: List all available skills with per-agent assignment info, role map, base skills
- `POST /api/skills/assign`: Assign skill to agent by agentId + skillName
- `DELETE /api/skills/assign`: Remove skill from agent
- `POST /api/skills/sync`: Resync all agents skill symlinks

## v1.79.5 — 2026-03-24
### Added — Phase 1 Feature 6: Role→Skill Mapping in Templates
- `generateSKILLS(config)` already added in v1.79.0 (Feature 1) — generates SKILLS.md with base + role skills
- `ROLE_SKILL_MAP` already exported in v1.79.0 for use by SkillDistributor
- Version bump to mark feature complete in progress tracker

## v1.79.4 — 2026-03-24
### Changed — Phase 1 Feature 5: Updated Agent Creation Route
- **`server/routes/agents.js`**: Integrates AgentBootstrapper into POST /api/oc/agents/create
- Uses `generateMEMORY()`, `generateTOOLS()`, `generateSKILLS()` templates instead of static strings
- Enhanced response: `{ ok, agent: { id, name, role, skills, sharedMemory } }`
- Bootstrap failures are non-fatal (agent still created, warning logged)
- Version bumped agent creation to v2.2.0

## v1.79.3 — 2026-03-24
### Added — Phase 1 Feature 4: Agent Bootstrapper
- **`server/lib/agent-bootstrapper.js`**: NEW — AgentBootstrapper class (~100 LOC)
- `bootstrap(agentDir, config)`: Creates dir structure, links shared context, distributes skills, writes initial memory
- Idempotent — safe to run multiple times on the same agent
- Orchestrates SharedContextManager + SkillDistributor in correct order

## v1.79.2 — 2026-03-24
### Added — Phase 1 Feature 3: Skill Distributor
- **`server/lib/skill-distributor.js`**: NEW — SkillDistributor class (~200 LOC)
- `distributeSkills(agentDir, role)`: Symlinks base + role skills from global pool
- `syncAllAgents(workspace)`: Resync all agents skill symlinks
- `getAgentSkills(agentDir)`: List skills assigned to an agent
- `addSkillToAgent(agentDir, skillName)` / `removeSkillFromAgent(agentDir, skillName)`: Individual skill management
- Multi-source skill search (shared/skills, reference agent, openclaw installation)
- Refuses to delete non-symlink skill dirs (protects user customizations)

## v1.79.1 — 2026-03-24
### Added — Phase 1 Feature 2: Shared Context Manager
- **`server/lib/shared-context-manager.js`**: NEW — SharedContextManager class (~200 LOC)
- `initialize(workspace)`: Creates fleet/shared/ directory with SHARED-CONTEXT.md, memory/lessons.md, memory/patterns.md
- `linkAgent(agentDir)`: Symlinks agent workspace to shared dirs (fallback to file copy)
- `unlinkAgent(agentDir)`: Removes symlinks from agent workspace
- `getTopology()`: Returns visualization-ready map of agent→shared links
- Idempotent operations, graceful error handling, backup of existing files

## v1.79.0 — 2026-03-24
### Added — Phase 1 Feature 1: Enhanced SOUL Templates
- **`generateSOUL(config)`**: Fleet context section (shared memory awareness, inbox/outbox protocol), communication style based on role personality, bias monitor, quality standards, memory protocol
- **`generateAGENTS(config)`**: Delegation gate awareness, skill-based behavior, reporting protocol
- **`generateMEMORY(config)`**: NEW — generates structured MEMORY.md (lessons, patterns, preferences, decisions, tech debt)
- **`generateTOOLS(config)`**: NEW — generates TOOLS.md with workspace paths, shared context paths
- **`generateSKILLS(config)`**: NEW — generates SKILLS.md with base + role skills
- **`ROLE_PERSONALITY_MAP`**: Role→personality presets (CTO, CMO, COO, CRO, QA, Sentinel, Engineer, etc.)
- **`ROLE_SKILL_MAP`** + **`BASE_SKILLS`**: Role→skill bundle mapping exported for other modules
- **`resolveRoleKey(role)`**: Fuzzy role string normalization

## v4.1.1 — 2026-03-23 16:25
### Fixed
- **ONB-001**: Onboarding flow never triggered for new users
  - Root cause: `auth.js` set `spawnkit-onboarded=true` during token verification, before onboarding could run
  - Fix: Removed premature flag set from auth.js; added `connected-once` guard in onboarding.js for returning users
  - Files: `office-executive/auth.js`, `office-executive/onboarding.js`
  - Tested: New user → onboarding visible (Beat 2 shown) ✅ | Returning user → onboarding skipped ✅
