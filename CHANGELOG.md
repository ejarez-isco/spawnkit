# SpawnKit Changelog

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
