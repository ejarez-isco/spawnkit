# City Cinematic & Context Menu Usage

## Phase 5+6 Implementation Complete

Two new files have been created for the Office City theme:

### 1. `city-cinematic.js` (~200 lines)
Cinematic camera tour system for onboarding new users.

**Features:**
- 6-waypoint tour through the city
- Smooth camera transitions (2-second animations)
- Caption overlays with fade effects
- Skip button for early exit
- Automatic controls disable/enable
- Production-ready error handling

**Usage:**
```javascript
// Start the tour
window.CityCinematic.startTour();

// Skip the tour
window.CityCinematic.skipTour();
```

**Integration Points:**
- Expects `window.cityApp` with scene, camera, controls
- Uses `window.showToast()` for notifications
- Accesses `window.THREE` for vector math

### 2. `city-context-menu.js` (~200 lines)
Right-click context menu system for 3D objects.

**Features:**
- Object type detection via raycasting
- Different menus for buildings, agents, zones
- Smart positioning (handles screen edges)
- Backdrop blur styling
- Keyboard/click-outside dismissal
- Smooth camera focusing

**Object Detection:**
- Buildings: `userData.buildingName`
- Agents: `userData.agentId`
- Zones: `userData.type === 'zone'`

**Menu Actions:**
- Buildings: View Details, Inspect, Focus Camera, Construction Zone
- Agents: View Profile, Send Message, View Status, Focus Camera
- Zones: Zone Info, Zone Activity, Focus Camera

**Usage:**
```javascript
// Manually show menu (normally auto-triggered)
window.CityContextMenu.show(event, 'building', {
    name: 'HQ Tower',
    zone: 'executive',
    id: 'hq-001'
});

// Hide menu
window.CityContextMenu.hide();
```

## File Placement
- ✅ `/home/apocyz_runner/spawnkit/server/office-city/city-cinematic.js`
- ✅ `/home/apocyz_runner/spawnkit/server/office-city/city-context-menu.js`
- ✅ Added to `index.html` script loading

## Integration Status
Both files are IIFEs that:
- Use `var` declarations (not const/let)
- Access Three.js via `window.THREE`
- Access scene via `window.cityApp`
- Handle production errors gracefully
- Expose clean APIs on `window`

## Next Steps
To activate the tour, call `window.CityCinematic.startTour()` after the city loads. The context menu auto-activates on right-click events.

Perfect for onboarding new users and providing rich interaction with the 3D city environment!