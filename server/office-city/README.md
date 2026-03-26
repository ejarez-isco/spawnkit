# 🏙️ Office City — Low-Poly Urban Theme for SpawnKit

A 3D city where AI agents are urban professionals — coders work in tech startups, reviewers audit from glass towers, scouts ride sports cars hunting leads, and the CEO surveys everything from the penthouse.

## Quick Start

1. Navigate to `/office-city/` in your SpawnKit instance
2. The theme auto-discovers via `theme.json`
3. First visit triggers a cinematic camera tour

## Architecture

Built with Three.js 0.162.0, procedural geometry (no external model files required). Uses shared scene management modules ported from Pascal Editor architecture.

### Core Files
| File | Purpose | Lines |
|------|---------|-------|
| `city-scene.js` | Three.js scene, camera, lighting, render loop | ~535 |
| `city-game-engine.js` | Action→zone mapping, session polling | ~573 |
| `city-world.js` | Procedural buildings, streets, props | ~1083 |
| `city-characters.js` | Agent avatars with role-specific accessories | ~290 |

### Shared Architecture (../shared/)
| File | Purpose | Lines |
|------|---------|-------|
| `scene-store.js` | Flat node dictionary with dirty tracking + CRUD | ~256 |
| `scene-registry.js` | O(1) nodeId→Object3D mapping for instant lookups | ~87 |
| `spatial-grid.js` | Cell-based collision detection for object placement | ~155 |
| `event-bus.js` | Typed event emitter for decoupled scene communication | ~74 |

### Features
| File | Purpose |
|------|---------|
| `city-hotbar.js` | Bottom toolbar with keyboard shortcuts |
| `city-map-editor.js` | Object placement system with collision detection — trees, benches, streetlights, decorations |
| `city-panels.js` | Full-screen overlay panels (missions, chat, dashboard) |
| `city-vehicles.js` | 6 procedural vehicle types + traffic system |
| `city-sky.js` | Real-time day/night cycle synced to clock |
| `city-weather.js` | Rain, snow, fog, clear weather effects |
| `city-audio.js` | Synthesized urban soundscape |
| `city-mission-buildings.js` | Dynamic 3D buildings for active missions |
| `city-minimap.js` | Top-down 200x200px city overview |
| `city-cinematic.js` | 6-waypoint camera tour (onboarding) |
| `city-context-menu.js` | Right-click menus for buildings/agents/zones |
| `city-mobile.js` | Mobile responsive optimizations |
| `city-notifications.js` | Notification log system |

### Data
Uses `spawnkit-sdk.js` (no `data-bridge.js` copy). All data flows through the SpawnKit SDK.

## Zones

| Zone | Building | Agent |
|------|----------|-------|
| HQ | Glass tower (12 floors) | Sycopa (CEO) |
| Dev Studio | Green glass building | Forge (CTO) |
| Analytics Lab | Cylindrical steel tower | Atlas (COO) |
| Comms Tower | Red brick tower | Echo (CMO) |
| Security Office | Concrete bunker + watchtower | Sentinel (Auditor) |
| Lounge | Casual brown building | Idle agents |
| Innovation Hub | Greenhouse + geodesic dome | Brainstorming |
| Parking Lot | Marked spaces | Vehicle storage |

## Agent Vehicles

| Agent | Vehicle | Color |
|-------|---------|-------|
| Forge (CTO) | Pickup Truck | Blue |
| Hunter (CRO) | Sports Car | Red |
| Echo (CMO) | Bicycle | Pink |
| Atlas (COO) | SUV | Teal |
| Sentinel (Auditor) | Police Car | Black/White |
| (Deploy) | Bus | Yellow |

## Credits

3D concepts inspired by the [City Pack](https://poly.pizza/bundle/City-Pack-kJqRAIGsw0) on poly.pizza. All geometry is procedurally generated with Three.js.

**Attribution:** 3D models by J-Toastie, Quaternius, Zsky, Poly by Google, Kay Lousberg, Danni Bittman, Jens Kull, jeremy, Zack Huang via poly.pizza (CC-BY/CC0).

## License

Part of SpawnKit. See root LICENSE.
