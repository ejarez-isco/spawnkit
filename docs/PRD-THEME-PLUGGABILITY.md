# PRD: Theme Pluggability System
> **Version analyzed:** v1.71.6-F005 (commit `6055deb`)
> **Date:** 2026-03-21
> **Author:** ApoMac
> **Status:** Draft

---

## 1. Executive Summary

SpawnKit currently ships two themes (Executive, Medieval) that connect to the same backend API. While the physical separation exists (each theme = its own folder), the **developer experience of building a 3rd theme is poor**: duplicated data layers, no contract, no scaffold, inconsistent shared libs. This PRD defines the work to reach **Theme Pluggability Score 8/10** (currently 4/10).

---

## 2. Current State Analysis

### 2.1 What Works (Score Contributors)

| # | Area | Status | Details |
|---|------|--------|---------|
| ✅1 | Physical separation | Solid | Each theme = `server/office-{name}/` with own HTML/CSS/JS |
| ✅2 | Single backend | Solid | One `server.js`, all routes in `server/routes/`, shared `ctx` object |
| ✅3 | API documentation | New ✅ | `docs/API.md` — 80+ endpoints documented with auth, request/response |
| ✅4 | Architecture doc | New ✅ | `docs/ARCHITECTURE.md` — full system overview, dependency graph |
| ✅5 | Shared frontend libs | Partial | 4 `theme-*.js` files in `server/lib/` (558 LOC) |
| ✅6 | Data Bridge pattern | Exists | `SpawnKit.data` / `.on()` / `.emit()` / `.refresh()` in both themes |
| ✅7 | Feature porting script | Exists | `scripts/port-feature.sh` for cross-theme feature copying |
| ✅8 | Per-directory READMEs | New ✅ | Executive, Medieval, lib/, routes/, shared-memory/ all documented |

### 2.2 What Blocks Pluggability (Score Detractors)

| # | Problem | Severity | Impact |
|---|---------|----------|--------|
| 🔴1 | **data-bridge.js duplicated & diverged** | Critical | 830-line diff between themes. 3,663 LOC across 2 copies. A 3rd theme must pick one and fork again. |
| 🔴2 | **OcStore vs SpawnKit.data duality** | Critical | Executive uses `OcStore` (oc-data-store.js, 177 LOC) for polling. Medieval uses `SpawnKit.data` from data-bridge.js. Two incompatible data layers. |
| 🔴3 | **No theme manifest/contract** | High | No machine-readable definition of "what a theme must provide". No validation that a theme folder is complete. |
| 🔴4 | **Shared libs not truly shared** | High | Executive disables `theme-auth.js` and uses its own `auth.js` + `deploy-wizard.js`. "Shared" is aspirational, not actual. |
| 🔴5 | **No theme scaffold/generator** | Medium | No `scripts/new-theme.sh <name>` or template. Developer must reverse-engineer from existing themes. |
| 🔴6 | **Zero theme contract tests** | Medium | 30 tests exist but none validate: "given a theme folder, does it correctly consume the API?" |
| 🔴7 | **No theme dev guide** | Medium | READMEs describe what exists, but no "How to Build a New Theme" guide. |
| 🟡8 | **Demo data hardcoded per theme** | Low | Each data-bridge.js has its own demo agent definitions. Should be centralized. |

---

## 3. Target Architecture

```
server/
├── lib/
│   ├── spawnkit-sdk.js          # ← NEW: Unified data layer (replaces data-bridge.js copies)
│   ├── theme-auth.js            # ← REFACTORED: Works for ALL themes
│   ├── theme-chat.js            # Unchanged
│   ├── theme-customize.js       # Unchanged  
│   └── theme-feedback.js        # Unchanged
├── theme-template/              # ← NEW: Scaffold for new themes
│   ├── index.html               # Minimal working theme
│   ├── theme.json               # Theme manifest
│   ├── app.js                   # Starter logic
│   └── styles.css               # Starter styles
├── office-executive/
│   ├── theme.json               # ← NEW: Theme manifest
│   ├── index.html               # Uses spawnkit-sdk.js instead of data-bridge.js
│   └── ...
├── office-medieval/
│   ├── theme.json               # ← NEW: Theme manifest
│   ├── index.html               # Uses spawnkit-sdk.js instead of data-bridge.js
│   └── ...
```

### 3.1 Theme Manifest (`theme.json`)

```json
{
  "id": "office-executive",
  "name": "Executive Office",
  "version": "1.71.6",
  "description": "Professional 2D office dashboard",
  "icon": "🏢",
  "entryPoint": "index.html",
  "engine": "vanilla-js",
  "features": ["chat", "missions", "agents", "crons", "memory", "fleet"],
  "sdkVersion": "1.0",
  "author": "SpawnKit Team"
}
```

### 3.2 SpawnKit SDK (`spawnkit-sdk.js`)

Unified client library replacing both `data-bridge.js` copies and `oc-data-store.js`:

```
SpawnKit.init({ mode: 'auto' })   // auto-detect live vs demo
SpawnKit.data                      // { agents, sessions, missions, crons, memory, chat }
SpawnKit.on('update', cb)          // subscribe to data changes
SpawnKit.emit('event', data)       // emit custom events
SpawnKit.refresh()                 // force refresh
SpawnKit.api.agents.list()         // typed API calls
SpawnKit.api.missions.create(data)
SpawnKit.api.chat.send(message)
SpawnKit.auth.getToken()           // auth helpers
SpawnKit.auth.isAuthenticated()
SpawnKit.config                    // theme config
SpawnKit.mode                      // 'live' | 'demo'
```

---

## 4. Task Breakdown

### Phase 1: Foundation (Theme Contract & SDK)
> Goal: A new theme can be created from a template and connect to all APIs

| # | Task | Priority | Est. | Dependencies |
|---|------|----------|------|-------------|
| T1 | Create `theme.json` manifest schema + add to both themes | P0 | 1h | — |
| T2 | Unify data-bridge.js → `server/lib/spawnkit-sdk.js` | P0 | 4h | — |
| T3 | Migrate Executive from OcStore + data-bridge → spawnkit-sdk.js | P0 | 3h | T2 |
| T4 | Migrate Medieval from data-bridge → spawnkit-sdk.js | P0 | 2h | T2 |
| T5 | Refactor `theme-auth.js` to work universally (Executive included) | P1 | 2h | T2 |
| T6 | Centralize demo data into `server/lib/demo-data.js` | P1 | 1h | T2 |

### Phase 2: Developer Experience (Scaffold & Guide)
> Goal: A developer can create a working theme in < 30 minutes

| # | Task | Priority | Est. | Dependencies |
|---|------|----------|------|-------------|
| T7 | Create `server/theme-template/` with minimal working theme | P0 | 2h | T2 |
| T8 | Create `scripts/new-theme.sh <name>` scaffold script | P1 | 1h | T7 |
| T9 | Write `docs/THEME-DEV-GUIDE.md` — step-by-step guide | P0 | 2h | T2, T7 |
| T10 | Add theme auto-discovery in server.js (scan `office-*/theme.json`) | P1 | 1h | T1 |
| T11 | Add theme selector API (`GET /api/themes`) | P2 | 1h | T10 |

### Phase 3: Quality Gate (Tests & Validation)
> Goal: CI catches broken themes before deploy

| # | Task | Priority | Est. | Dependencies |
|---|------|----------|------|-------------|
| T12 | Theme contract test: validate theme.json schema | P0 | 1h | T1 |
| T13 | Theme contract test: verify required script tags present | P1 | 1h | T7 |
| T14 | SDK integration test: mock server → SDK → verify data flow | P1 | 2h | T2 |
| T15 | Add `npm run test:themes` command | P1 | 0.5h | T12-T14 |
| T16 | CI: Add theme validation to GitHub Actions | P2 | 1h | T15 |

### Phase 4: Polish & Documentation
> Goal: Production-ready theme system

| # | Task | Priority | Est. | Dependencies |
|---|------|----------|------|-------------|
| T17 | Update `docs/ARCHITECTURE.md` with new theme system | P1 | 1h | T2, T7 |
| T18 | Update all theme READMEs to reference spawnkit-sdk.js | P1 | 0.5h | T3, T4 |
| T19 | Create example: "Build a Minimal Theme" in docs | P2 | 1h | T9 |
| T20 | Deprecation warnings for old data-bridge.js imports | P2 | 0.5h | T3, T4 |

---

## 5. Success Criteria

| Metric | Current | Target |
|--------|---------|--------|
| Theme pluggability score | 4/10 | 8/10 |
| Time to create new theme | ~1 day (reverse-engineering) | < 30 min (scaffold + guide) |
| Data layer copies | 2 diverged (3,663 LOC) | 1 unified SDK |
| Client data patterns | 2 (OcStore + SpawnKit.data) | 1 (SpawnKit SDK) |
| Theme contract tests | 0 | 5+ |
| Dev documentation | READMEs only | Full guide + examples |
| Theme manifest | None | Machine-readable theme.json |

---

## 6. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| SDK migration breaks Executive auth flow | High | Critical | Feature-flag: keep old OcStore as fallback for 1 sprint |
| Medieval 3D engine depends on data-bridge internals | Medium | High | Audit all medieval-*.js files for direct data-bridge calls |
| Demo mode regression | Medium | Medium | Dedicated demo-data test suite |
| Scope creep into theme features | Low | Medium | This PRD is DATA LAYER ONLY — no new theme features |

---

## 7. Out of Scope

- Building new themes (this PRD makes it possible, doesn't do it)
- Changing the backend API (routes stay the same)
- Adding new API endpoints (except `/api/themes` for discovery)
- Redesigning existing themes
- Build system / bundler introduction

---

## 8. Estimated Total Effort

| Phase | Tasks | Est. Hours |
|-------|-------|-----------|
| Phase 1: Foundation | T1-T6 | 13h |
| Phase 2: DX | T7-T11 | 7h |
| Phase 3: Tests | T12-T16 | 5.5h |
| Phase 4: Polish | T17-T20 | 3h |
| **Total** | **20 tasks** | **~28.5h** |

Recommended: 2 sprints (Phase 1+2 = Sprint 1, Phase 3+4 = Sprint 2)
