# Medieval Theme Changelog

## v1.72.5-U4 (2026-03-21) — UI Sprint

### U1: White Section Fix (v1.71.9-U1v4)
- **Root cause:** OrthographicCamera frustum (18 units) too small at close camera positions
- Frustum increased 18→28, default zoom set to 1.55 to compensate
- focusPosition camera: camHeight 12→25, camDist 15→30 (prevents near-horizontal views)
- maxPolarAngle restricted: PI/2.2 → PI/2.5
- Ground plane extended 120×120 → 400×400
- Distant forest added: 150+ trees (r=40-120), 20 rock clusters, 12 hill patches
- River rebuilt: 9 meandering segments with banks + decorative pond
- Sky gradient bottom darkened to earth tones, FogExp2 density 0.007

### U2: Quest Tracker (v1.71.8-U2)
- Repositioned from hardcoded left:320px to top-left (8px below header)
- Responsive: shifts right when left sidebar is open
- MMO-style: progress bars per quest with priority-colored gradients
- Shows task count (done/total) and assigned agent name
- Collapsible header, max-height 240px with scroll
- Click opens Mission Control

### U3: Hotbar Consolidation (v1.72.3-U3)
- Primary (always visible): Missions, Chat, Summon, Map, Edit (5 items)
- Secondary (behind More): Skills, Arena, Allies, Sound, Night
- Edit icon changed 🏗️ → 🔨
- Summon promoted from secondary to primary

### U4: Village Editor — Phase 1 (v1.72.5-U4)
- Unified edit mode: hotbar Edit (🔨) triggers both mission house drag + map editor
- medieval-map-editor.js patches MissionHouses.toggleEditMode()
- Palette: trees, walls, buildings, props with 3D geometry
- Grid overlay in edit mode, right-click to delete
- Persistence: localStorage ('spawnkit-map-objects')

### U5: Agent Roleplay (v1.72.4-U5)
- Ambient speech bubbles — 6 agents with role-specific phrase pools
- Categories: idle, working, interact
- 30% chance per 8s tick for random ambient speech
- Proximity detection: agents within 5 units trigger call-and-response
- Parchment-style speech bubbles above agents, 4s duration

### U6: Notification Content Preview (v1.72.1-U6)
- 🔔 Notifs bell added to hotbar with unread badge (red count)
- Notification log: stores last 50 notifications in memory
- Dropdown panel: type icons, content preview (~80 chars), relative timestamps
- Click row → opens full content popup
- Toasts now show type icon + content snippet, extended to 6s auto-dismiss

### U7: Debug Tooltip (v1.72.2-U7)
- Click header status bar or Ctrl+D → expandable debug panel
- Shows: version, branch, model, sessions, tokens, missions, camera pos/zoom/frustum,
  scene objects, draw calls, triangles, textures, geometries, notifications, viewport
- 📋 Copy button for clipboard export

### U8: Decommission All (v1.72.0-U8)
- "🏚️ Raze All" button in Mission Hall panel + Mission Control overlay
- Confirmation dialog, staggered 300ms cascade decommission animation
- Clears localStorage + API missions, keeps done missions

---

## v1.71.6-F005 (previous stable)
- See server/CHANGELOG.md for earlier entries
