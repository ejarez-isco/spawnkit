# Office City — Interface Contract

## Global Variables & APIs

### Window Globals
- `window.cityApp` — Main app object (created by city-game-engine.js)
  - `.scene` — THREE.Scene
  - `.camera` — THREE.PerspectiveCamera
  - `.renderer` — THREE.WebGLRenderer
  - `.controls` — OrbitControls
  - `.clock` — THREE.Clock
  - `.agents` — Map<string, AgentObject>
  - `.buildings` — Map<string, BuildingObject>
  - `.vehicles` — Map<string, VehicleObject>
  - `.sunLight` — THREE.DirectionalLight
  - `.ambientLight` — THREE.AmbientLight
  - `.hemiLight` — THREE.HemisphereLight
  - `.soundEnabled` — boolean
  - `.animate()` — render loop function
  - `.resetCamera()` — reset to default position

### SpawnKit SDK
- `window.SpawnKit` — from spawnkit-sdk.js (already exists in server/lib/)
  - `.data.sessions` — session data
  - `.data.missions` — mission data
  - `.data.agents` — agent data
  - `.poll()` — start polling
  - `.on(event, handler)` — event listener

### API Endpoints (same as medieval)
- `API_URL + '/api/oc/sessions'` — agent sessions
- `API_URL + '/api/oc/missions'` — missions
- `API_URL + '/api/oc/agents'` — agent config

## DOM IDs
- `#scene-container` — Three.js canvas container (main 3D viewport)
- `#loading-overlay` — loading screen
- `#city-hotbar` — bottom toolbar (like medieval's `#roblox-hotbar`)
- `#city-chat` — chat panel
- `#city-minimap` — minimap overlay
- `#city-toast` — toast notification container
- `#city-agent-card` — agent persona card overlay

## CSS Variables (City theme)
```css
:root {
  --city-dark: #0a0a1a;
  --city-navy: #1a1a3e;
  --city-blue: #2563eb;
  --city-steel: #64748b;
  --city-glass: rgba(15, 23, 42, 0.85);
  --city-accent: #3b82f6;
  --city-success: #22c55e;
  --city-warning: #f59e0b;
  --city-error: #ef4444;
  --city-gold: #fbbf24;
  --city-text: #f1f5f9;
  --city-text-dim: #94a3b8;
  --city-border: rgba(148, 163, 184, 0.2);
  --city-glow: rgba(59, 130, 246, 0.3);
  --font-display: 'Inter', 'Segoe UI', sans-serif;
  --font-mono: 'JetBrains Mono', 'Fira Code', monospace;
}
```

## Zone IDs & Positions (city-world.js creates these)
```javascript
var ZONE_POSITIONS = {
  hq:       { x: 0,   z: 0  },   // HQ Tower — CEO
  studio:   { x: 15,  z: 10 },   // Dev Studio — CTO
  lab:      { x: -15, z: 10 },   // Analytics Lab — COO
  comms:    { x: 10,  z: -15 },  // Comms Tower — CMO
  security: { x: -10, z: -15 },  // Security Office — Auditor
  lounge:   { x: 0,   z: 20 },   // Break Room — Idle
  hub:      { x: -8,  z: 18 },   // Innovation Hub
  street:   { x: 5,   z: 15 },   // Street (deploy zone)
  parking:  { x: 12,  z: -5 },   // Parking lot
};
```

## Action Config (city-game-engine.js)
```javascript
var ACTION_CONFIG = {
  coding:        { zone: 'studio',   emoji: '💻', aura: 0x3B82F6, label: 'Coding at Studio' },
  debugging:     { zone: 'studio',   emoji: '🔧', aura: 0xEF4444, label: 'Debugging' },
  reviewing:     { zone: 'security', emoji: '📋', aura: 0x8B5CF6, label: 'Code Review' },
  researching:   { zone: 'lab',      emoji: '📊', aura: 0x06B6D4, label: 'Analyzing Data' },
  communicating: { zone: 'comms',    emoji: '📡', aura: 0x10B981, label: 'Broadcasting' },
  planning:      { zone: 'hq',       emoji: '📐', aura: 0xF59E0B, label: 'Strategy Meeting' },
  deploying:     { zone: 'street',   emoji: '🚀', aura: 0x22C55E, label: 'Deploying to Prod' },
  guarding:      { zone: 'security', emoji: '🔒', aura: 0x7C3AED, label: 'Security Patrol' },
  working:       { zone: 'studio',   emoji: '⚡', aura: 0xF97316, label: 'In the Zone' },
  idle:          { zone: 'lounge',   emoji: '☕', aura: null,     label: 'Coffee Break' },
  error:         { zone: 'security', emoji: '🚨', aura: 0xDC2626, label: 'Incident Response' },
};
```

## Agent Definitions
```javascript
var CITY_AGENTS = {
  sycopa:   { name: 'Sycopa',   title: 'CEO', icon: '🏢', vehicle: null,       zone: 'hq' },
  forge:    { name: 'Forge',    title: 'CTO', icon: '🔧', vehicle: 'pickup',   zone: 'studio' },
  hunter:   { name: 'Hunter',   title: 'CRO', icon: '💰', vehicle: 'sports',   zone: 'street' },
  echo:     { name: 'Echo',     title: 'CMO', icon: '📢', vehicle: 'bicycle',  zone: 'comms' },
  atlas:    { name: 'Atlas',    title: 'COO', icon: '📊', vehicle: 'suv',      zone: 'lab' },
  sentinel: { name: 'Sentinel', title: 'Auditor', icon: '🔒', vehicle: 'police', zone: 'security' },
};
```

## Three.js Version
- Three.js 0.162.0 via importmap (same as medieval)
- Import: `import * as THREE from 'three'`
- Addons: `import { OrbitControls } from 'three/addons/controls/OrbitControls.js'`
- GLTFLoader: `import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'`

## File Dependencies (load order in index.html)
1. spawnkit-sdk.js (from /lib/spawnkit-sdk.js)
2. city-game-engine.js (creates window.cityApp — ES module with Three.js imports)
3. city-world.js (creates buildings, streets — needs cityApp.scene)
4. city-scene.js (lighting, sky — needs cityApp)
5. city-characters.js (agent avatars — needs cityApp, ZONE_POSITIONS)
6. city-hotbar.js (UI — needs DOM)
7. All other files load after core is ready

## Key Patterns from Medieval (follow these)
- All JS files are IIFEs or ES modules
- Use `window.showToast(msg, type)` for notifications
- Use `window.castleApp` pattern → `window.cityApp`
- Poll sessions via SpawnKit SDK, not direct fetch
- Scene container is a div, Three.js canvas appended inside
- WebGL detection before loading Three.js
