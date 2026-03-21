# Office City Theme

3D urban environment with Three.js rendering. Modern city headquarters with dynamic agents, vehicles, weather, and day/night cycles.

**Entry point:** index.html

## Core Engine

**3D Rendering:**
- `city-scene.js` — Main 3D scene management (Three.js wrapper)
- `city-game-engine.js` — Game loop, agent polling, zone movement coordination
- `city-world.js` — World/building generation, zone definitions
- `city-characters.js` — 3D agent character models and animations

## City Systems

**Environment:**
- `city-sky.js` — Day/night cycle synced to real time (auto-detects timezone)
- `city-weather.js` — Dynamic weather effects (rain, snow, fog particles)
- `city-audio.js` — Urban soundscape and spatial audio
- `city-vehicles.js` — Procedural vehicle generation and traffic simulation

**UI/Interaction:**
- `city-hotbar.js` — Bottom toolbar (missions, chat, map, settings, weather)
- `city-panels.js` — Overlay panel system for missions, analytics, comms

## Zone System

9 distinct zones with agent assignments:
- **HQ** (Sycopa) — Central command at origin (0,0)
- **Studio** (Forge) — Creative workspace (15, 10)
- **Lab** (Atlas) — Research facility (-15, 10)
- **Comms** (Echo) — Communications hub (10, -15)
- **Security** (Sentinel) — Security center (-10, -15)
- **Lounge** — Social area (0, 20)
- **Hub** — Secondary operations (-8, 18)
- **Street** (Hunter) — Street-level zone (5, 15)
- **Parking** — Vehicle storage (12, -5)

## Features

**Real-time Systems:**
- Agent position tracking and zone transitions
- Vehicle assignments (sports car, pickup, SUV, police car, bicycle, bus)
- Weather cycling with particle effects
- Day/night lighting that follows real timezone

**Interactive Elements:**
- Click-to-navigate camera system
- Hotbar keyboard shortcuts (1-9, 0)
- Panel overlays for mission control and analytics
- Audio system with user interaction activation

## Vehicle Assignments

- **Hunter** → Red Sports Car
- **Forge** → Blue Pickup Truck  
- **Atlas** → Cyan SUV
- **Sentinel** → Black/White Police Car
- **Echo** → Pink Bicycle
- **Deploy** → Yellow Bus (shared vehicle)

## Data Integration

Uses unified SpawnKit SDK (`../lib/spawnkit-sdk.js`) for:
- Agent session polling
- Mission data
- Chat integration
- System metrics

## Audio System

- Urban ambience (traffic hum, city buzz)
- Sound effects (horn honks, sirens, construction)
- Spatial audio positioning
- Volume and mute controls
- Auto-initialization on user interaction

## Weather Types

- **Clear** ☀️ — Normal lighting
- **Cloudy** ⛅ — Reduced ambient, increased fog
- **Rain** 🌧️ — Particle effects, darker lighting
- **Snow** ❄️ — Snow particles with drift
- **Fog** 🌫️ — Heavy fog, minimal visibility

## Performance

- Optimized for 60fps with shadow mapping
- Particle systems with bounds recycling  
- Level-of-detail for distant objects
- Efficient agent position updates

## Browser Compatibility

Requires WebGL support and modern ES6+ features. Tested on Chrome, Firefox, Safari.