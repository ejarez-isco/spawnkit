# PRD: Office City — Low-Poly Urban Theme for SpawnKit
> **Date:** 2026-03-21
> **Author:** ApoMac
> **Status:** Draft — Awaiting Kira approval
> **Depends on:** PRD-THEME-PLUGGABILITY (Phase 1: spawnkit-sdk.js)

---

## 1. Vision

A **low-poly 3D city** where AI agents are urban professionals — coders work in tech startups, reviewers audit from glass towers, scouts ride motorcycles hunting leads, and the CEO surveys everything from the penthouse. Think SimCity meets a living AI dashboard.

**Ambition level: Equal or better than Medieval.** Same depth of roleplay, cinematics, and immersion — but modern urban aesthetic using the Poly.pizza City Pack (57 free low-poly models, CC-BY/CC0).

---

## 2. Asset Inventory — Poly.pizza City Pack (57 models)

### 2.1 Buildings (9 models) — Agent Zones

| Model | Role in Theme | Agent Zone |
|-------|--------------|------------|
| Big Building | **HQ Tower** — CEO's penthouse, war room | `hq` — Planning, strategy |
| Building Green | **Dev Studio** — Where code gets built | `studio` — Coding, debugging |
| Brown Building | **Analytics Lab** — Data, metrics, research | `lab` — Researching, analyzing |
| Building Red | **Comms Tower** — Broadcasting, messaging | `comms` — Communicating |
| Building Red Corner | **Security Office** — Auditing, monitoring | `security` — Guarding, reviewing |
| Pizza Corner | **Break Room** — Agent downtime, social | `lounge` — Idle, resting |
| Greenhouse | **Innovation Hub** — Brainstorming, prototyping | `hub` — Planning, creating |
| Roof Exit | Decorative — rooftop detail | — |
| Fire Exit | Decorative — building detail | — |

### 2.2 Vehicles (12 models) — Status Indicators & Animations

| Model | Usage |
|-------|-------|
| Bus | **Deploy vehicle** — shuttles completed missions |
| Police Car | **Sentinel's patrol car** — security checks |
| Sports Car (x2) | **Hunter's ride** — revenue pursuit |
| Car (x2) | **Idle agents** — parked when resting |
| Pickup Truck | **Forge's rig** — hauling code to deploy |
| Van | **Delivery van** — package/deploy animations |
| SUV | **Atlas's SUV** — research expeditions |
| Motorcycle | **Scout bikes** — fast task pickups |
| Bicycle | **Echo's bike** — lightweight messenger runs |

### 2.3 Street Furniture (20 models) — World Building

| Model | Usage |
|-------|-------|
| Traffic Light | Zone transition animations |
| Bus Stop + Bus stop sign | Agent waiting area (task queue) |
| Bench | Idle agent sit point |
| Billboard | Mission announcements, KPI display |
| ATM | Revenue/billing display |
| Mailbox | Fleet relay messages |
| Fire hydrant | Emergency/error indicator |
| Stop sign | Error state marker |
| Fence, Fence Piece, Fence End | Zone boundaries |
| Cone | Construction zones (WIP tasks) |
| Trash Can, Dumpster, Trash bag | Completed/archived missions |
| Planter & Bushes, Flower Pot (x2) | Aesthetic greenery |
| Power Box | System status indicator |
| Manhole Cover | Debug/log access point |

### 2.4 Props & Detail (8 models)

| Model | Usage |
|-------|-------|
| Tree | Street trees, park area |
| Air conditioner | Building rooftop detail |
| Washing Line | Between buildings — urban character |
| Floor Hole | Construction/debug zone |
| Rock band poster | Easter egg / personality |
| Yellow Post-it | Task cards / sticky notes |
| Box | Package/deploy indicator |
| Debris Papers | Error state scatter |
| Road Bits | Street/road network |

### 2.5 Characters (6 models) — Agent Avatars

| Model | Agent Mapping |
|-------|--------------|
| Adventurer | Hunter (CRO) — revenue scout |
| Man | Atlas (COO) — operations |
| Animated Woman (x3 variants) | Echo (CMO), Forge (CTO), Sentinel (Auditor) |
| (Custom/TBD) | Sycopa (CEO) — penthouse figure |

### 2.6 Licence Summary

| Licence | Count | Requirement |
|---------|-------|-------------|
| CC-BY | 37 | Attribution required — credit in `/about` or footer |
| CC0 (Public Domain) | 20 | No attribution needed |

**Attribution line:** "3D models by J-Toastie, Quaternius, Zsky, Poly by Google, Kay Lousberg, Danni Bittman, Jens Kull, jeremy, Zack Huang via poly.pizza"

---

## 3. Theme Architecture

### 3.1 Directory Structure

```
server/office-city/
├── theme.json                    # Theme manifest
├── index.html                    # Entry point (loads Three.js + city engine)
├── README.md                     # Theme documentation
│
├── city-game-engine.js           # Core 3D engine (scene, camera, render loop)
├── city-world.js                 # World generation (streets, blocks, buildings)
├── city-scene.js                 # Scene rendering, lighting (daylight cycle)
├── city-characters.js            # Agent avatar management + animations
├── city-vehicles.js              # Vehicle system (movement, parking, traffic)
├── city-weather.js               # Weather effects (rain, fog, sun, night)
├── city-audio.js                 # Urban soundscape (traffic, ambient, events)
│
├── city-mission-buildings.js     # Mission → Building mapping (like medieval houses)
├── city-mission-control.js       # Mission control adapted for city theme
├── city-arena.js                 # Arena: agent competition (boardroom debates)
├── city-arena-engine.js          # Arena battle logic
├── city-arena-fx.js              # Arena visual effects
│
├── city-hotbar.js                # Bottom hotbar (same pattern as medieval)
├── city-panels.js                # Panel system (same pattern)
├── city-minimap.js               # Top-down city minimap
├── city-context-menu.js          # Right-click menus
├── city-notifications.js         # Toast notifications (urban styled)
│
├── city-cinematic.js             # Cinematic camera tour
├── city-onboarding.js            # First-time user flow
├── city-hints.js                 # Tutorial system
│
├── city-allied-districts.js      # Fleet/allied cities (like allied kingdoms)
├── city-persona-card.js          # Agent persona cards
├── city-agent-lifecycle.js       # Agent lifecycle management
├── city-agent-visuals.js         # Agent visual effects (auras, labels)
│
├── city-particles.js             # Particle effects (sparks, smoke, confetti)
├── city-sky.js                   # Sky rendering (day/night cycle)
├── city-mobile.js                # Mobile adaptations
├── city-a11y.js                  # Accessibility
├── city-theme-picker.js          # Theme picker integration
│
├── assets/
│   ├── buildings/                # GLB files from City Pack
│   ├── vehicles/                 # GLB files
│   ├── characters/               # GLB files
│   ├── props/                    # Street furniture GLBs
│   ├── textures/                 # Road, sidewalk, grass textures
│   └── emoticons/                # Agent expression sprites
│
├── personalities/                # Agent roleplay definitions
│   ├── ceo.md                    # Sycopa as CEO
│   ├── cto.md                    # Forge as CTO
│   ├── cro.md                    # Hunter as CRO
│   ├── cmo.md                    # Echo as CMO
│   ├── coo.md                    # Atlas as COO
│   └── auditor.md                # Sentinel as Auditor
│
├── libs/                         # Three.js + 3D libraries
├── src/
│   └── (uses spawnkit-sdk.js)    # No local data-bridge copy
└── styles.css                    # City-specific styles
```

### 3.2 Theme Manifest

```json
{
  "id": "office-city",
  "name": "City HQ",
  "version": "1.0.0",
  "description": "Low-poly 3D city — your AI startup brought to life",
  "icon": "🏙️",
  "entryPoint": "index.html",
  "engine": "three-js",
  "features": ["chat", "missions", "agents", "crons", "memory", "fleet", "arena"],
  "sdkVersion": "1.0",
  "author": "SpawnKit Team",
  "credits": "3D models by J-Toastie, Quaternius, Zsky, Poly by Google et al. via poly.pizza (CC-BY/CC0)"
}
```

---

## 4. Roleplay System — Urban Professionals

### 4.1 Agent Personalities

| Agent | Medieval Role | City Role | Title | Vehicle | Zone |
|-------|-------------|-----------|-------|---------|------|
| Sycopa | Lord Commander | **CEO** | Chief Executive | — (penthouse) | HQ Tower |
| Forge | Master Builder | **CTO** | Chief Technology | Pickup Truck | Dev Studio |
| Hunter | The Scout | **CRO** | Chief Revenue | Sports Car | Streets (roaming) |
| Echo | The Communicator | **CMO** | Chief Marketing | Bicycle | Comms Tower |
| Atlas | The Navigator | **COO** | Chief Operations | SUV | Analytics Lab |
| Sentinel | The Guardian | **Auditor** | Security Chief | Police Car | Security Office |

### 4.2 Agent Speech Patterns (Urban Roleplay)

**Sycopa — CEO** 🏢
> "The quarterly numbers look solid. Ship it."
> "I need a status update by end of day."
> "Who's blocking this pipeline?"
> Cool, decisive. Speaks from the penthouse. Boardroom vocabulary.

**Forge — CTO** 🔧
> "The build is green. Deploying to staging."
> "Refactor this — it won't scale."
> "I've pushed a hotfix. Tests are passing."
> Technical, hands-on. Lives in the Dev Studio. Terminal vocabulary.

**Hunter — CRO** 💰
> "I've tracked a lead downtown."
> "Revenue's up 12% this sprint."
> "The competition just launched — we need to move faster."
> Competitive, restless. Always on the road. Sales vocabulary.

**Echo — CMO** 📢
> "The campaign's live across all channels."
> "Social engagement is spiking."
> "Press release drafted and sent."
> Creative, connected. Knows every channel. Marketing vocabulary.

**Atlas — COO** 📊
> "The data shows three bottlenecks."
> "Operations are running at 94% efficiency."
> "I've restructured the pipeline. Should clear by afternoon."
> Methodical, data-driven. Spreadsheets and dashboards. Ops vocabulary.

**Sentinel — Auditor** 🔒
> "Security audit passed. Two recommendations."
> "I flagged a vulnerability in the east wing."
> "Perimeter secure. All systems nominal."
> Vigilant, thorough. Patrols the perimeter. Security vocabulary.

### 4.3 Action → Zone Mapping

```javascript
var ACTION_CONFIG = {
  coding:        { zone: 'studio',   emoji: '💻', aura: 0x3B82F6, label: 'Coding at Studio',     particle: 'sparks' },
  debugging:     { zone: 'studio',   emoji: '🔧', aura: 0xEF4444, label: 'Debugging',            particle: 'sparks' },
  reviewing:     { zone: 'security', emoji: '📋', aura: 0x8B5CF6, label: 'Code Review',          particle: 'scan' },
  researching:   { zone: 'lab',      emoji: '📊', aura: 0x06B6D4, label: 'Analyzing Data',       particle: 'data' },
  communicating: { zone: 'comms',    emoji: '📡', aura: 0x10B981, label: 'Broadcasting',         particle: null },
  planning:      { zone: 'hq',       emoji: '📐', aura: 0xF59E0B, label: 'Strategy Meeting',     particle: 'glow' },
  deploying:     { zone: 'street',   emoji: '🚀', aura: 0x22C55E, label: 'Deploying to Prod',   particle: 'confetti' },
  guarding:      { zone: 'security', emoji: '🔒', aura: 0x7C3AED, label: 'Security Patrol',     particle: null },
  working:       { zone: 'studio',   emoji: '⚡', aura: 0xF97316, label: 'In the Zone',         particle: null },
  idle:          { zone: 'lounge',   emoji: '☕', aura: null,     label: 'Coffee Break',         particle: null },
  error:         { zone: 'security', emoji: '🚨', aura: 0xDC2626, label: 'Incident Response',   particle: 'alert' },
};
```

---

## 5. Cinematics & Immersion

### 5.1 Onboarding Cinematic — "Welcome to HQ"

Camera flies through the city, stopping at key locations:

| # | Camera Position | Caption | Sub | Duration |
|---|----------------|---------|-----|----------|
| 1 | Aerial overview | 🏙️ Welcome to City HQ | Your AI startup lives here | 3s |
| 2 | Pan to HQ Tower penthouse | 🏢 The Executive Suite | Your CEO watches over everything | 3s |
| 3 | Zoom to Dev Studio | 💻 The Dev Studio | Where code gets built and shipped | 2.5s |
| 4 | Pass Comms Tower | 📡 Communications Hub | Every channel, every message, every signal | 2.5s |
| 5 | Drive-by Security Office | 🔒 Security & Audit | Nothing gets past Sentinel | 2.5s |
| 6 | Pull back to overview | 🚀 Your city awaits | Click any building to get started | 3s |

### 5.2 Day/Night Cycle

| Time | Sky | Lighting | Ambiance |
|------|-----|---------|----------|
| Morning (6-12) | Warm sunrise, light clouds | Soft golden directional | Bird sounds, light traffic |
| Afternoon (12-18) | Clear blue, dynamic clouds | Bright, sharp shadows | Busy traffic, construction |
| Evening (18-22) | Orange/pink sunset | Warm, long shadows | Rush hour sounds, then quiet |
| Night (22-6) | Dark blue, stars, moon | Building windows glow, street lights | Crickets, distant sirens, quiet hum |

**Sync:** Tied to real clock (Europe/Paris timezone of user) for immersion.

### 5.3 Event-Driven Animations

| Event | Animation |
|-------|-----------|
| Mission created | New building appears with construction crane animation |
| Task completed | Green checkmark particle burst on building |
| Mission completed | Confetti from rooftop + firework particle |
| Agent starts working | Vehicle drives to zone + parking animation |
| Agent goes idle | Vehicle returns to HQ parking lot |
| Deploy | Bus departs with package + horn sound |
| Error/Incident | Red flashing lights on Security Office + siren |
| Fleet message | Bicycle messenger rides across map |
| Revenue event | ATM display updates + ka-ching particle |
| Agent spawned | Taxi drops off new agent at HQ entrance |
| Agent removed | Agent walks to bus stop, bus picks up and leaves |

### 5.4 Interactive Elements

| Element | Click Action |
|---------|-------------|
| HQ Tower | Opens Mission Control / CEO chat |
| Dev Studio | Opens agent panel (coding agents) |
| Comms Tower | Opens channel config |
| Security Office | Opens audit log / sentinel report |
| Analytics Lab | Opens metrics dashboard |
| Billboard | Shows current mission brief / KPIs |
| ATM | Shows revenue / billing status |
| Mailbox | Opens fleet relay messages |
| Any vehicle | Shows agent status tooltip |
| Any character | Opens agent persona card |

---

## 6. Feature Parity with Medieval

Must match or exceed Medieval's feature set:

| Feature | Medieval | City | Parity |
|---------|----------|------|--------|
| 3D world with Three.js | ✅ Castle village | ✅ City blocks | ✅ |
| Agent avatars with movement | ✅ Knight sprites | ✅ Character models + vehicles | ✅+ |
| Mission buildings | ✅ Houses with construction | ✅ Buildings with crane animation | ✅+ |
| Arena battles | ✅ Jousting arena | ✅ Boardroom showdown | ✅ |
| Cinematic tour | ✅ 6 waypoints | ✅ 6 waypoints | ✅ |
| Day/night cycle | ❌ Static | ✅ Real-time cycle | ✅++ |
| Weather effects | ✅ Rain, fog | ✅ Rain, fog, sun, night | ✅+ |
| Sound design | ✅ Medieval ambient | ✅ Urban ambient | ✅ |
| Particles | ✅ Sparks, dust, glow | ✅ Sparks, confetti, data | ✅ |
| Allied systems | ✅ Allied Kingdoms | ✅ Allied Districts | ✅ |
| Minimap | ✅ Castle minimap | ✅ City minimap | ✅ |
| Hotbar | ✅ Dual-group hotbar | ✅ Same pattern | ✅ |
| Agent personalities | ✅ 6 medieval roles | ✅ 6 urban roles | ✅ |
| Mobile support | ✅ Responsive | ✅ Responsive | ✅ |
| Accessibility | ✅ Medieval A11Y | ✅ City A11Y | ✅ |
| **Vehicle system** | ❌ | ✅ Dynamic traffic | ✅++ |
| **Real-time clock sync** | ❌ | ✅ Day matches real time | ✅++ |

---

## 7. Task Breakdown

### Phase 0: Prerequisites
> Must be completed before starting

| # | Task | Est. | Dependency |
|---|------|------|-----------|
| P0 | Complete PRD-THEME-PLUGGABILITY Phase 1 (spawnkit-sdk.js) | 13h | Sycopa |
| P1 | Download City Pack GLTF from poly.pizza | 0.5h | — |
| P2 | Convert/optimize models (reduce poly count if needed) | 2h | P1 |

### Phase 1: Core Engine (Minimum Viable City)
> Goal: 3D city loads, buildings visible, camera works

| # | Task | Est. | Dependencies |
|---|------|------|-------------|
| T1 | Create `office-city/` directory structure + theme.json | 1h | P0 |
| T2 | Build `city-game-engine.js` — Three.js scene, camera, controls | 4h | T1 |
| T3 | Build `city-world.js` — street grid, building placement | 4h | T2, P2 |
| T4 | Build `city-scene.js` — lighting, shadows, basic sky | 3h | T2 |
| T5 | Build `city-characters.js` — agent avatar loading + idle | 3h | T2, P2 |
| T6 | Build `index.html` — loads engine + spawnkit-sdk.js | 2h | T2 |
| T7 | Integration test: city loads in browser, no JS errors | 1h | T3-T6 |

### Phase 2: Agent System + Data Connection
> Goal: Agents move between zones based on real session data

| # | Task | Est. | Dependencies |
|---|------|------|-------------|
| T8 | Action → Zone mapping (ACTION_CONFIG) | 2h | T5 |
| T9 | Session polling + agent state management | 3h | T8 |
| T10 | Agent movement animations (walk between zones) | 3h | T9 |
| T11 | Agent persona cards (click → overlay) | 2h | T5 |
| T12 | Agent speech bubbles + emoji display | 2h | T10 |
| T13 | Build `city-hotbar.js` — bottom toolbar | 2h | T6 |

### Phase 3: Vehicles & Dynamic World
> Goal: Vehicles move, day/night works, weather effects

| # | Task | Est. | Dependencies |
|---|------|------|-------------|
| T14 | Build `city-vehicles.js` — vehicle system + traffic | 4h | T2, P2 |
| T15 | Vehicle assignment per agent + parking logic | 2h | T14, T9 |
| T16 | Build `city-sky.js` — day/night cycle (real-time sync) | 3h | T4 |
| T17 | Build `city-weather.js` — rain, fog, clear sky | 3h | T16 |
| T18 | Build `city-audio.js` — urban soundscape | 2h | T16 |
| T19 | Street lights activate at night | 1h | T16 |

### Phase 4: Missions & Interactive Elements
> Goal: Missions create buildings, full interactivity

| # | Task | Est. | Dependencies |
|---|------|------|-------------|
| T20 | Build `city-mission-buildings.js` — mission → building | 4h | T3 |
| T21 | Construction crane animation for new missions | 2h | T20 |
| T22 | Building click → mission detail overlay | 2h | T20 |
| T23 | Build `city-mission-control.js` — full mission management | 3h | T22 |
| T24 | Interactive props: billboard, ATM, mailbox, manhole | 3h | T3 |
| T25 | Build `city-minimap.js` — top-down city view | 2h | T3 |

### Phase 5: Cinematics & Onboarding
> Goal: Polished first-time experience

| # | Task | Est. | Dependencies |
|---|------|------|-------------|
| T26 | Build `city-cinematic.js` — 6-waypoint camera tour | 3h | T3 |
| T27 | Build `city-onboarding.js` — first-time user flow | 2h | T26 |
| T28 | Build `city-hints.js` — contextual tutorial tips | 1h | T27 |

### Phase 6: Arena & Advanced Features
> Goal: Full feature parity + exceeding Medieval

| # | Task | Est. | Dependencies |
|---|------|------|-------------|
| T29 | Build `city-arena.js` — boardroom debate arena | 4h | T2 |
| T30 | Build `city-arena-engine.js` — competition logic | 3h | T29 |
| T31 | Build `city-arena-fx.js` — debate visual effects | 2h | T29 |
| T32 | Build `city-allied-districts.js` — fleet integration | 3h | T3 |
| T33 | Build `city-context-menu.js` — right-click menus | 1h | T3 |
| T34 | Build `city-particles.js` — confetti, sparks, data streams | 2h | T2 |
| T35 | Event-driven animations (deploy bus, taxi drop, etc.) | 3h | T14, T20 |

### Phase 7: Polish & Documentation
> Goal: Production-ready

| # | Task | Est. | Dependencies |
|---|------|------|-------------|
| T36 | Build `city-mobile.js` — responsive adaptations | 2h | All |
| T37 | Build `city-a11y.js` — accessibility | 1h | All |
| T38 | Build `city-theme-picker.js` — theme switcher | 1h | All |
| T39 | Write `personalities/*.md` — all 6 agents | 2h | — |
| T40 | Write README.md for office-city | 1h | All |
| T41 | Attribution page + licence compliance | 0.5h | — |
| T42 | Full QA pass: all features, mobile, desktop | 3h | All |
| T43 | Performance profiling + optimization | 2h | All |

---

## 8. Estimated Effort

| Phase | Tasks | Est. Hours |
|-------|-------|-----------|
| Phase 0: Prerequisites | P0-P2 | 15.5h |
| Phase 1: Core Engine | T1-T7 | 18h |
| Phase 2: Agent System | T8-T13 | 14h |
| Phase 3: Dynamic World | T14-T19 | 15h |
| Phase 4: Missions | T20-T25 | 16h |
| Phase 5: Cinematics | T26-T28 | 6h |
| Phase 6: Arena & Advanced | T29-T35 | 18h |
| Phase 7: Polish | T36-T43 | 12.5h |
| **Total** | **43 tasks + 3 prereqs** | **~115h** |

Recommended: 5-6 sprints over 3-4 weeks.

---

## 9. Success Criteria

| Metric | Target |
|--------|--------|
| Feature parity with Medieval | 100% (16/16 features) |
| Features exceeding Medieval | 3+ (vehicles, day/night, clock sync) |
| Load time (desktop) | < 4s |
| Mobile usable | Yes |
| JS errors on load | 0 |
| Asset size (total GLBs) | < 15MB |
| Attribution compliance | 100% |

---

## 10. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| GLB models too heavy for mobile | Medium | High | LOD system + model optimization in Phase 0 |
| Vehicle traffic causes performance issues | Medium | Medium | Simple path system, max 8 vehicles visible |
| Day/night cycle distracting | Low | Low | Toggle in settings |
| Scope creep beyond Medieval parity | High | Medium | This PRD is the scope — no additions without approval |
| spawnkit-sdk.js not ready (Phase 1 blocker) | Medium | Critical | City theme uses sdk.js — must wait for pluggability PRD |

---

## 11. Out of Scope

- Custom 3D models beyond the City Pack (use only poly.pizza assets)
- Multiplayer / real-time collaboration between users
- Voice chat / audio features beyond ambient sounds
- Mobile native app
- Backend API changes (city theme is frontend-only)
