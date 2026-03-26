# Pascal Editor → SpawnKit: Architecture Port Design

## Source Analysis (pascalorg/editor)

### What Pascal Does Well
1. **Flat Node Dictionary** — All scene objects in `Record<id, Node>` with `parentId` refs. O(1) lookups, easy serialization.
2. **Dirty-Node System** — Changes mark nodes dirty → systems process only dirty nodes per frame → clear flag. No full-scene rebuilds.
3. **Scene Registry** — `Map<nodeId, Object3D>` for instant 3D object access without scene graph traversal.
4. **Spatial Grid** — Cell-based collision detection (0.5m cells). O(1) placement validation via cell occupancy.
5. **Typed Event Bus** — `mitt` emitter with `node:event` pattern (e.g., `wall:click`, `item:enter`).
6. **Node Actions** — Batched CRUD with automatic parent/child management and dirty marking.

### What We Skip (wrong stack)
- React Three Fiber, Zustand, Zod, Zundo (we're vanilla JS)
- Turborepo/Bun tooling
- WebGPU renderer (SpawnKit uses WebGL)

---

## SpawnKit Current State

### How it works now (city-map-editor.js)
```js
var placedObjects = [];           // Plain array — no indexing
var selectedObjectType = null;     // Global mutable state
// To find an object: linear scan of array
// To update: filter + push
// No dirty tracking — full re-render on changes
// No collision detection — objects can overlap
// Persistence: JSON.stringify(placedObjects) → localStorage
```

### Pain points
1. **Linear scans** for object lookup (O(n) per operation)
2. **No selective updates** — any change triggers full scene consideration
3. **No collision detection** — objects freely overlap
4. **No event system** — direct function calls, tightly coupled
5. **Flat array** — no parent/child relationships for grouped objects

---

## Design: SpawnKit Scene System (vanilla JS port)

### 1. SceneStore — Flat Node Dictionary

```js
// server/shared/scene-store.js
class SceneStore {
  constructor() {
    this.nodes = {};          // Record<id, Node> — flat dictionary
    this.rootNodeIds = [];    // Top-level nodes
    this.dirtyNodes = new Set(); // Nodes pending system updates
    this._listeners = new Map(); // property → Set<callback>
  }

  // CRUD with automatic dirty marking
  createNode(node, parentId) {
    node.id = node.id || this._generateId(node.type);
    node.parentId = parentId || null;
    this.nodes[node.id] = node;
    
    if (parentId && this.nodes[parentId]) {
      this.nodes[parentId].children = this.nodes[parentId].children || [];
      this.nodes[parentId].children.push(node.id);
    } else if (!parentId) {
      this.rootNodeIds.push(node.id);
    }
    
    this.dirtyNodes.add(node.id);
    if (parentId) this.dirtyNodes.add(parentId);
    this._emit('create', node);
    return node;
  }

  updateNode(id, updates) {
    if (!this.nodes[id]) return null;
    Object.assign(this.nodes[id], updates);
    this.dirtyNodes.add(id);
    this._emit('update', this.nodes[id]);
    return this.nodes[id];
  }

  deleteNode(id) {
    const node = this.nodes[id];
    if (!node) return;
    
    // Recursive delete children
    if (node.children) {
      [...node.children].forEach(childId => this.deleteNode(childId));
    }
    
    // Remove from parent
    if (node.parentId && this.nodes[node.parentId]) {
      const parent = this.nodes[node.parentId];
      parent.children = (parent.children || []).filter(cid => cid !== id);
      this.dirtyNodes.add(node.parentId);
    }
    
    // Remove from roots
    this.rootNodeIds = this.rootNodeIds.filter(rid => rid !== id);
    
    delete this.nodes[id];
    this._emit('delete', node);
  }

  // Dirty node processing
  processDirty(callback) {
    for (const id of this.dirtyNodes) {
      const node = this.nodes[id];
      if (node) callback(id, node);
    }
    this.dirtyNodes.clear();
  }

  markDirty(id) { this.dirtyNodes.add(id); }
  clearDirty(id) { this.dirtyNodes.delete(id); }

  // Query helpers
  getByType(type) {
    return Object.values(this.nodes).filter(n => n.type === type);
  }

  getChildren(parentId) {
    const node = this.nodes[parentId];
    return (node?.children || []).map(id => this.nodes[id]).filter(Boolean);
  }

  // Serialization (for localStorage/server persistence)
  toJSON() {
    return { nodes: this.nodes, rootNodeIds: this.rootNodeIds };
  }

  fromJSON(data) {
    this.nodes = data.nodes || {};
    this.rootNodeIds = data.rootNodeIds || [];
    // Mark all as dirty for initial render
    Object.keys(this.nodes).forEach(id => this.dirtyNodes.add(id));
  }

  _generateId(type) {
    return type + '_' + Math.random().toString(36).substr(2, 12);
  }

  _emit(event, node) {
    const key = node.type + ':' + event;
    (this._listeners.get(key) || []).forEach(cb => cb(node));
    (this._listeners.get('*:' + event) || []).forEach(cb => cb(node));
  }

  on(event, callback) {
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    this._listeners.get(event).add(callback);
    return () => this._listeners.get(event)?.delete(callback);
  }
}
```

### 2. SceneRegistry — nodeId → Object3D Map

```js
// server/shared/scene-registry.js
const sceneRegistry = {
  nodes: new Map(),      // id → THREE.Object3D
  byType: {},            // type → Set<id>

  register(id, type, object3D) {
    this.nodes.set(id, object3D);
    if (!this.byType[type]) this.byType[type] = new Set();
    this.byType[type].add(id);
  },

  unregister(id, type) {
    this.nodes.delete(id);
    if (this.byType[type]) this.byType[type].delete(id);
  },

  get(id) { return this.nodes.get(id); },

  getByType(type) {
    return [...(this.byType[type] || [])].map(id => ({
      id, object: this.nodes.get(id)
    })).filter(e => e.object);
  },

  clear() {
    this.nodes.clear();
    Object.keys(this.byType).forEach(k => this.byType[k].clear());
  }
};
```

### 3. SpatialGrid — Cell-based Collision Detection

```js
// server/shared/spatial-grid.js
class SpatialGrid {
  constructor(cellSize = 2) {  // SpawnKit uses SNAP_SIZE=2
    this.cellSize = cellSize;
    this.cells = new Map();      // "cx,cz" → Set<itemId>
    this.itemCells = new Map();  // itemId → Set<"cx,cz">
  }

  _posToCell(x, z) {
    return [Math.floor(x / this.cellSize), Math.floor(z / this.cellSize)];
  }

  _cellKey(cx, cz) { return cx + ',' + cz; }

  _getFootprintCells(x, z, w, d, rotation) {
    var cos = Math.abs(Math.cos(rotation || 0));
    var sin = Math.abs(Math.sin(rotation || 0));
    var rw = w * cos + d * sin;
    var rd = w * sin + d * cos;
    
    var minCx = Math.floor((x - rw/2) / this.cellSize);
    var maxCx = Math.floor((x + rw/2 - 0.001) / this.cellSize);
    var minCz = Math.floor((z - rd/2) / this.cellSize);
    var maxCz = Math.floor((z + rd/2 - 0.001) / this.cellSize);
    
    var keys = [];
    for (var cx = minCx; cx <= maxCx; cx++) {
      for (var cz = minCz; cz <= maxCz; cz++) {
        keys.push(this._cellKey(cx, cz));
      }
    }
    return keys;
  }

  insert(id, x, z, w, d, rotation) {
    var keys = this._getFootprintCells(x, z, w || 2, d || 2, rotation);
    this.itemCells.set(id, new Set(keys));
    keys.forEach(key => {
      if (!this.cells.has(key)) this.cells.set(key, new Set());
      this.cells.get(key).add(id);
    });
  }

  remove(id) {
    var keys = this.itemCells.get(id);
    if (!keys) return;
    keys.forEach(key => {
      var cell = this.cells.get(key);
      if (cell) { cell.delete(id); if (cell.size === 0) this.cells.delete(key); }
    });
    this.itemCells.delete(id);
  }

  canPlace(x, z, w, d, rotation, ignoreIds) {
    var keys = this._getFootprintCells(x, z, w || 2, d || 2, rotation);
    var ignoreSet = new Set(ignoreIds || []);
    var conflicts = [];
    keys.forEach(key => {
      var cell = this.cells.get(key);
      if (cell) cell.forEach(id => { if (!ignoreSet.has(id)) conflicts.push(id); });
    });
    return { valid: conflicts.length === 0, conflicts: [...new Set(conflicts)] };
  }

  queryRadius(x, z, radius) {
    var cr = Math.ceil(radius / this.cellSize);
    var [cx, cz] = this._posToCell(x, z);
    var found = new Set();
    for (var dx = -cr; dx <= cr; dx++) {
      for (var dz = -cr; dz <= cr; dz++) {
        var cell = this.cells.get(this._cellKey(cx+dx, cz+dz));
        if (cell) cell.forEach(id => found.add(id));
      }
    }
    return [...found];
  }

  clear() { this.cells.clear(); this.itemCells.clear(); }
}
```

### 4. Node Types for SpawnKit

```js
// SpawnKit node types (extend as needed)
// Base: { id, type, parentId, visible, metadata }

// City theme nodes:
// - site:      { id, type:'site', children:[] }
// - district:  { id, type:'district', parentId, bounds, children:[] }
// - building:  { id, type:'building', parentId, position, size, style, color }
// - road:      { id, type:'road', parentId, start, end, width }
// - decoration:{ id, type:'decoration', parentId, objectType, position, rotation, scale }
// - vehicle:   { id, type:'vehicle', parentId, position, route }
// - agent:     { id, type:'agent', parentId, agentId, position, state }
// - mission:   { id, type:'mission', parentId, missionId, tasks, status }
```

### 5. Integration Plan — city-map-editor.js Migration

**Before (current):**
```js
placedObjects.push(objData);                    // Array push
localStorage.setItem(KEY, JSON.stringify(arr)); // Full serialize
scene.add(group);                               // Direct Three.js
```

**After (with SceneStore):**
```js
store.createNode({                              // Flat dict + dirty mark
  type: 'decoration',
  objectType: 'oak_tree',
  position: [x, 0, z],
  rotation: 0
}, districtId);

// In render loop:
store.processDirty((id, node) => {              // Only dirty nodes
  var obj = registry.get(id);
  if (!obj) {
    obj = createMeshForNode(node);              // Create 3D object
    registry.register(id, node.type, obj);
    scene.add(obj);
  }
  updateMeshFromNode(obj, node);                // Sync position/state
});

// Collision check before placing:
var check = spatialGrid.canPlace(x, z, 2, 2);
if (!check.valid) showToast('Blocked!');
```

### 6. Backward Compatibility

- Existing `placedObjects` array format can be migrated to node dict on load
- `OBJECT_TYPES` definitions unchanged — they define geometry factories
- Ghost preview system unchanged — it operates on cursor, not store
- Save format: `{ version: 2, nodes: {...}, rootNodeIds: [...] }` with v1 migration

---

## File Structure

```
server/shared/
├── scene-store.js        # SceneStore class (flat dict + dirty tracking)
├── scene-registry.js     # nodeId → Object3D registry
├── spatial-grid.js       # Cell-based collision detection
└── event-bus.js          # Typed event emitter (mitt-like)

server/office-city/
├── city-scene.js          # (unchanged — Three.js setup)
├── city-map-editor.js     # (refactored to use SceneStore)
├── city-mission-buildings.js # (refactored to use SceneStore)
└── city-world.js          # (buildings → node system)
```

## Key Metrics

| Metric | Before | After (projected) |
|--------|--------|-------------------|
| Object lookup | O(n) array scan | O(1) dict access |
| Update cost | Full re-render | Dirty nodes only |
| Collision check | None | O(1) spatial grid |
| Event coupling | Direct function calls | Decoupled event bus |
| Persistence | Flat array JSON | Structured node graph |

---

## Credits
Architecture patterns adapted from [pascalorg/editor](https://github.com/pascalorg/editor) (MIT License).
