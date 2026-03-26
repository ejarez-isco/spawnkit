# Medieval Theme

3D isometric castle world. Uses Three.js for rendering.

**Entry point:** index.html (loads Three.js + all medieval-*.js files)

## Core engine files

- `medieval-game-engine.js` — Core 3D game engine (scene, camera, render loop)
- `medieval-world.js` — World/scene management
- `medieval-scene.js` — Scene rendering
- `medieval-castle-fixed.js` — Castle 3D model generation
- `medieval-castle-validator.js` — Castle validation
- `medieval-characters-v2.js` — Character sprite management
- `medieval-renderer.js` (in v2 only)

## Feature modules (medieval-*.js naming convention)

**Arena system:**
- `medieval-arena.js` + `medieval-arena-engine.js` + `medieval-arena-fx.js` + `medieval-arena-ui.js` + `medieval-arena-api.js` + `medieval-arena-integration.js` — Arena battle system

**Mission system:**
- `medieval-mission-houses.js` — 3D mission building generation
- `medieval-mission-hero.js` — Mission hero display
- `medieval-mission-control.js` — Mission control adapted for medieval

**UI/UX:**
- `medieval-hotbar.js` — Bottom hotbar (primary/secondary groups)
- `medieval-panels.js` — Panel system
- `medieval-royal-court.js` — Royal court UI
- `medieval-minimap.js` — Minimap
- `medieval-map-editor.js` — Village map editor
- `village-customizer.js` — Village customizer
- `medieval-context-menu.js` — Right-click context menus

**Fleet/agents:**
- `medieval-allied-kingdoms.js` — Fleet/allied kingdoms UI
- `medieval-persona-card.js` — Agent persona cards
- `medieval-agent-lifecycle.js` + `medieval-lifecycle-patch.js` — Agent lifecycle
- `medieval-agent-visuals.js` — Agent visual effects

**Effects/environment:**
- `medieval-particles.js` — Particle effects
- `medieval-weather.js` — Weather system
- `medieval-sky.js` — Sky rendering
- `medieval-cinematic.js` — Cinematic sequences
- `medieval-audio.js` + `medieval-spatial-audio.js` — Audio system

**User experience:**
- `medieval-hints.js` — Hint/tutorial system
- `medieval-mobile.js` + `mobile-court-fix.js` — Mobile adaptations
- `medieval-a11y.js` — Accessibility
- `medieval-theme-picker.js` — Theme picker

**System/integration:**
- `medieval-peering-ws.js` — WebSocket peering
- `medieval-tasks.js` — Task management
- `medieval-raven-anim.js` — Raven animation
- `medieval-version-logger.js` — Version logging
- `medieval-integration.js` — Feature integration
- `medieval-fallback.js` — Fallback/error handling
- `medieval-module-fix.js` — Module compatibility fixes
- `consciousness-resonance.js` — Consciousness resonance system

## Stability/debug

- `engine-ready-guard.js` — Engine initialization guard
- `webgl-stability-validator.js` — WebGL stability checks
- `loading-sequence-fix.js` — Loading sequence
- `fix-three-js-loading.js` — Three.js load fixes
- `blue-screen-fix.js` — Blue screen error handler
- `emergency-fix.js` — Emergency patches
- `simple-init.js` — Simplified initialization
- `debug-recent-features.js` — Debug tools
- `debug.html`, `test.html`, `minimal.html`, `safe-mode.html` — Debug entry points

## Other

- `setup-wizard.js` — Medieval setup wizard
- `channel-onboarding.js` — Channel onboarding
- `onboarding.js` — Onboarding
- `summon-wizard.js` — Agent summoning wizard with auto-refresh integration
- Uses unified SpawnKit SDK (`../lib/spawnkit-sdk.js`) + medieval demo data extensions  
- Legacy `src/data-bridge.js` enhanced with identity support (name/emoji from agent config) and improved agent presentation

## Directories

- `assets/` — 3D assets: castle/, characters/, emoticons/, graveyard/, textures/
- `personalities/` — Agent personality configs (atlas.md, echo.md, forge.md, hunter.md, sentinel.md, sycopa.md)
- `libs/` — Three.js and other 3D libraries
- `src/` — Source modules (data-bridge.js — legacy, replaced by lib/spawnkit-sdk.js)