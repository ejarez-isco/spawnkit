/**
 * City Map Editor — Object placement system for Office City theme
 * Adapted from medieval-map-editor.js for modern city aesthetic
 *
 * Refactored to use shared SceneStore, SceneRegistry, and SpatialGrid modules.
 * Backward-compatible with v1 (plain array) localStorage format.
 */
(function() {
    'use strict';

    var STORAGE_KEY = 'city-map-objects';
    var SNAP_SIZE = 2;
    var DEFAULT_FOOTPRINT = 2;  // default object width/depth for grid
    var selectedObjectType = null;
    var editModeActive = false;
    var palette = null;
    var gridOverlay = null;
    var ghostPreview = null;
    var ghostBlocked = false;

    // SceneStore + SpatialGrid instances (created on init)
    var store = null;
    var spatialGrid = null;

    // ── Object Definitions ──
    var OBJECT_TYPES = [
        // Trees
        {
            id: 'oak_tree', name: 'Oak Tree', icon: '🌳', category: 'trees',
            geometry: function() {
                var g = new THREE.Group();
                var trunk = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.15, 0.25, 2, 6),
                    new THREE.MeshStandardMaterial({ color: 0x8B4513 })
                );
                trunk.position.y = 1;
                g.add(trunk);
                [0, 0.3, -0.2].forEach(function(ox, i) {
                    var f = new THREE.Mesh(
                        new THREE.IcosahedronGeometry(0.9 - i * 0.15, 1),
                        new THREE.MeshStandardMaterial({ color: [0x228B22, 0x2E8B57, 0x3CB371][i] })
                    );
                    f.position.set(ox, 2.5 + i * 0.3, i * 0.2);
                    g.add(f);
                });
                return g;
            }
        },
        {
            id: 'pine_tree', name: 'Pine Tree', icon: '🌲', category: 'trees',
            geometry: function() {
                var g = new THREE.Group();
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.CylinderGeometry(0.1, 0.15, 1.5, 6),
                    new THREE.MeshStandardMaterial({ color: 0x654321 })
                ), { position: new THREE.Vector3(0, 0.75, 0) }));
                for (var i = 0; i < 3; i++) {
                    var cone = new THREE.Mesh(
                        new THREE.ConeGeometry(0.7 - i * 0.15, 1, 8),
                        new THREE.MeshStandardMaterial({ color: 0x006400 })
                    );
                    cone.position.y = 1.5 + i * 0.6;
                    g.add(cone);
                }
                return g;
            }
        },
        {
            id: 'palm_tree', name: 'Palm Tree', icon: '🌴', category: 'trees',
            geometry: function() {
                var g = new THREE.Group();
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.CylinderGeometry(0.1, 0.18, 3, 6),
                    new THREE.MeshStandardMaterial({ color: 0x8B6914 })
                ), { position: new THREE.Vector3(0, 1.5, 0) }));
                for (var i = 0; i < 5; i++) {
                    var leaf = new THREE.Mesh(
                        new THREE.BoxGeometry(0.15, 0.05, 1.5),
                        new THREE.MeshStandardMaterial({ color: 0x228B22 })
                    );
                    var a = (i / 5) * Math.PI * 2;
                    leaf.position.set(Math.cos(a) * 0.5, 3.2, Math.sin(a) * 0.5);
                    leaf.rotation.set(-0.5, a, 0);
                    g.add(leaf);
                }
                return g;
            }
        },
        // Street Furniture
        {
            id: 'street_lamp', name: 'Street Lamp', icon: '💡', category: 'street',
            geometry: function() {
                var g = new THREE.Group();
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.CylinderGeometry(0.08, 0.12, 4, 8),
                    new THREE.MeshStandardMaterial({ color: 0x444444 })
                ), { position: new THREE.Vector3(0, 2, 0) }));
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.SphereGeometry(0.25),
                    new THREE.MeshStandardMaterial({ color: 0xffffaa, emissive: 0xffffaa, emissiveIntensity: 0.3 })
                ), { position: new THREE.Vector3(0, 4.2, 0) }));
                return g;
            }
        },
        {
            id: 'bench', name: 'Park Bench', icon: '🪑', category: 'street',
            geometry: function() {
                var g = new THREE.Group();
                var seatMat = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
                var legMat = new THREE.MeshStandardMaterial({ color: 0x444444 });
                g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.5), seatMat), { position: new THREE.Vector3(0, 0.5, 0) }));
                g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.08), seatMat), { position: new THREE.Vector3(0, 0.8, -0.22) }));
                [[-0.6, 0.25, 0], [0.6, 0.25, 0]].forEach(function(p) {
                    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.5), legMat), { position: new THREE.Vector3(p[0], p[1], p[2]) }));
                });
                return g;
            }
        },
        {
            id: 'trash_can', name: 'Trash Can', icon: '🗑️', category: 'street',
            geometry: function() {
                var g = new THREE.Group();
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.CylinderGeometry(0.3, 0.35, 0.8, 8),
                    new THREE.MeshStandardMaterial({ color: 0x555555 })
                ), { position: new THREE.Vector3(0, 0.4, 0) }));
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.CylinderGeometry(0.32, 0.32, 0.05, 8),
                    new THREE.MeshStandardMaterial({ color: 0x666666 })
                ), { position: new THREE.Vector3(0, 0.82, 0) }));
                return g;
            }
        },
        {
            id: 'bus_stop', name: 'Bus Stop', icon: '🚏', category: 'street',
            geometry: function() {
                var g = new THREE.Group();
                var mat = new THREE.MeshStandardMaterial({ color: 0x666666 });
                [[-1, 1.5, 0], [1, 1.5, 0]].forEach(function(p) {
                    g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), mat), { position: new THREE.Vector3(p[0], p[1], p[2]) }));
                });
                g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 1.2), mat), { position: new THREE.Vector3(0, 3, 0) }));
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.BoxGeometry(2, 0.5, 0.08),
                    new THREE.MeshStandardMaterial({ color: 0x3388ff, emissive: 0x3388ff, emissiveIntensity: 0.1 })
                ), { position: new THREE.Vector3(0, 2.5, 0.5) }));
                return g;
            }
        },
        // Barriers
        {
            id: 'concrete_wall', name: 'Concrete Wall', icon: '🧱', category: 'barriers',
            geometry: function() {
                return Object.assign(new THREE.Mesh(
                    new THREE.BoxGeometry(3, 1.5, 0.4),
                    new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.9 })
                ), { position: new THREE.Vector3(0, 0.75, 0) });
            }
        },
        {
            id: 'metal_fence', name: 'Metal Fence', icon: '🔗', category: 'barriers',
            geometry: function() {
                var g = new THREE.Group();
                var mat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8 });
                [[-1, 0.6, 0], [1, 0.6, 0]].forEach(function(p) {
                    g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), mat), { position: new THREE.Vector3(p[0], p[1], p[2]) }));
                });
                g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.05), mat), { position: new THREE.Vector3(0, 0.9, 0) }));
                g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.05), mat), { position: new THREE.Vector3(0, 0.4, 0) }));
                for (var i = -0.8; i <= 0.8; i += 0.2) {
                    g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4), mat), { position: new THREE.Vector3(i, 0.65, 0) }));
                }
                return g;
            }
        },
        {
            id: 'bollard', name: 'Bollard', icon: '⚫', category: 'barriers',
            geometry: function() {
                var g = new THREE.Group();
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.CylinderGeometry(0.15, 0.18, 0.8, 8),
                    new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.7 })
                ), { position: new THREE.Vector3(0, 0.4, 0) }));
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.SphereGeometry(0.17, 8, 6),
                    new THREE.MeshStandardMaterial({ color: 0xffcc00 })
                ), { position: new THREE.Vector3(0, 0.85, 0) }));
                return g;
            }
        },
        {
            id: 'road_barrier', name: 'Road Barrier', icon: '🚧', category: 'barriers',
            geometry: function() {
                var g = new THREE.Group();
                var legMat = new THREE.MeshStandardMaterial({ color: 0x666666 });
                [[-0.6, 0.4, 0], [0.6, 0.4, 0]].forEach(function(p) {
                    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), legMat), { position: new THREE.Vector3(p[0], p[1], p[2]) }));
                });
                var bar = new THREE.Mesh(
                    new THREE.BoxGeometry(1.5, 0.2, 0.08),
                    new THREE.MeshStandardMaterial({ color: 0xff6600 })
                );
                bar.position.set(0, 0.7, 0);
                g.add(bar);
                return g;
            }
        },
        // Buildings
        {
            id: 'office_block', name: 'Office Block', icon: '🏢', category: 'buildings',
            geometry: function() {
                var g = new THREE.Group();
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.BoxGeometry(3, 5, 3),
                    new THREE.MeshStandardMaterial({ color: 0x4a6a8a, metalness: 0.5 })
                ), { position: new THREE.Vector3(0, 2.5, 0) }));
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.BoxGeometry(3.2, 0.2, 3.2),
                    new THREE.MeshStandardMaterial({ color: 0x3a5a7a })
                ), { position: new THREE.Vector3(0, 5.1, 0) }));
                return g;
            }
        },
        {
            id: 'shop', name: 'Shop', icon: '🏪', category: 'buildings',
            geometry: function() {
                var g = new THREE.Group();
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.BoxGeometry(2.5, 2.5, 2.5),
                    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
                ), { position: new THREE.Vector3(0, 1.25, 0) }));
                // Awning
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.BoxGeometry(3, 0.1, 1),
                    new THREE.MeshStandardMaterial({ color: 0xcc3333 })
                ), { position: new THREE.Vector3(0, 2.6, 1.5) }));
                return g;
            }
        },
        // Decorative
        {
            id: 'fountain', name: 'Fountain', icon: '⛲', category: 'decor',
            geometry: function() {
                var g = new THREE.Group();
                var mat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.6 });
                g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.4, 12), mat), { position: new THREE.Vector3(0, 0.2, 0) }));
                g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.2, 8), mat), { position: new THREE.Vector3(0, 0.8, 0) }));
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.SphereGeometry(0.3, 8, 6),
                    new THREE.MeshStandardMaterial({ color: 0x4488cc, emissive: 0x4488cc, emissiveIntensity: 0.2 })
                ), { position: new THREE.Vector3(0, 1.5, 0) }));
                return g;
            }
        },
        {
            id: 'flower_bed', name: 'Flower Bed', icon: '🌺', category: 'decor',
            geometry: function() {
                var g = new THREE.Group();
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.BoxGeometry(2, 0.3, 1),
                    new THREE.MeshStandardMaterial({ color: 0x5a3a1a })
                ), { position: new THREE.Vector3(0, 0.15, 0) }));
                var colors = [0xff4488, 0xffaa22, 0xff3333, 0xaa44ff, 0xff6688];
                for (var i = 0; i < 8; i++) {
                    g.add(Object.assign(new THREE.Mesh(
                        new THREE.SphereGeometry(0.12, 6, 4),
                        new THREE.MeshStandardMaterial({ color: colors[i % colors.length] })
                    ), { position: new THREE.Vector3(-0.7 + i * 0.2, 0.4, (Math.random() - 0.5) * 0.5) }));
                }
                return g;
            }
        },
        {
            id: 'billboard', name: 'Billboard', icon: '📺', category: 'decor',
            geometry: function() {
                var g = new THREE.Group();
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.CylinderGeometry(0.15, 0.15, 5, 8),
                    new THREE.MeshStandardMaterial({ color: 0x666666 })
                ), { position: new THREE.Vector3(0, 2.5, 0) }));
                g.add(Object.assign(new THREE.Mesh(
                    new THREE.BoxGeometry(3, 2, 0.15),
                    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x3366cc, emissiveIntensity: 0.15 })
                ), { position: new THREE.Vector3(0, 5.5, 0) }));
                return g;
            }
        }
    ];

    // ── Storage — v1/v2 format support ──

    /**
     * Load from localStorage with version detection.
     * v1: plain array of { id, type, position, rotation }
     * v2: { version: 2, nodes: {...}, rootNodeIds: [...] }
     */
    function loadStorage() {
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            var data = JSON.parse(raw);
            if (!data) return null;

            // v2 format
            if (data.version === 2 && data.nodes) {
                return data;
            }

            // v1 format — plain array: migrate to v2
            if (Array.isArray(data)) {
                return migrateV1toV2(data);
            }

            return null;
        } catch(e) {
            console.warn('[CityEditor] Load failed:', e);
            return null;
        }
    }

    /**
     * Migrate v1 array format to v2 node dict.
     */
    function migrateV1toV2(arr) {
        var nodes = {};
        var rootNodeIds = [];
        for (var i = 0; i < arr.length; i++) {
            var obj = arr[i];
            var id = obj.id || ('decoration_' + Math.random().toString(36).substr(2, 12));
            var node = {
                id: id,
                type: 'decoration',
                objectType: obj.type,
                position: { x: obj.position.x, y: obj.position.y || 0, z: obj.position.z },
                rotation: obj.rotation || 0,
                parentId: null
            };
            nodes[id] = node;
            rootNodeIds.push(id);
        }
        console.log('[CityEditor] Migrated', arr.length, 'objects from v1 to v2 format');
        return { version: 2, nodes: nodes, rootNodeIds: rootNodeIds };
    }

    function saveToStorage() {
        if (!store) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(store.toJSON()));
        } catch(e) {
            console.warn('[CityEditor] Save failed:', e);
        }
    }

    // ── Scene helpers ──
    function getScene() { return window.cityApp && window.cityApp.scene; }
    function getApp() { return window.cityApp; }

    function snapToGrid(v) {
        return Math.round(v / SNAP_SIZE) * SNAP_SIZE;
    }

    /**
     * Create a Three.js mesh from a node and register it.
     */
    function createMeshForNode(node) {
        var typeDef = findObjectType(node.objectType);
        if (!typeDef) return null;

        var obj3d = typeDef.geometry();
        var pos = node.position;
        if (obj3d.position) obj3d.position.set(pos.x, pos.y || 0, pos.z);
        obj3d.rotation.y = node.rotation || 0;
        obj3d.userData.mapEditorObject = true;
        obj3d.userData.objectId = node.id;
        obj3d.userData.objectType = node.objectType;

        obj3d.traverse(function(child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.userData.mapEditorObject = true;
                child.userData.objectId = node.id;
            }
        });

        return obj3d;
    }

    function findObjectType(objectTypeId) {
        for (var i = 0; i < OBJECT_TYPES.length; i++) {
            if (OBJECT_TYPES[i].id === objectTypeId) return OBJECT_TYPES[i];
        }
        return null;
    }

    /**
     * Dispose a Three.js object and its children.
     */
    function disposeObject3D(obj) {
        if (!obj) return;
        if (obj.parent) obj.parent.remove(obj);
        obj.traverse(function(child) {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(function(m) { m.dispose(); });
                } else {
                    child.material.dispose();
                }
            }
        });
    }

    // ── Grid overlay ──

    function createGridOverlay() {
        var scene = getScene();
        if (!scene) return null;
        var grid = new THREE.GridHelper(80, 40, 0x3b82f6, 0x1e3a5f);
        grid.position.y = 0.05;
        grid.material.transparent = true;
        grid.material.opacity = 0.25;
        grid.userData.isEditorGrid = true;
        scene.add(grid);
        return grid;
    }

    function removeGridOverlay() {
        var scene = getScene();
        if (!scene || !gridOverlay) return;
        scene.remove(gridOverlay);
        if (gridOverlay.geometry) gridOverlay.geometry.dispose();
        if (gridOverlay.material) gridOverlay.material.dispose();
        gridOverlay = null;
    }

    // ── Place / Remove using SceneStore + SpatialGrid ──

    function placeObject(type, position) {
        var scene = getScene();
        if (!scene || !store) return;

        var sx = snapToGrid(position.x);
        var sz = snapToGrid(position.z);

        // Collision check
        var check = spatialGrid.canPlace(sx, sz, DEFAULT_FOOTPRINT, DEFAULT_FOOTPRINT, 0);
        if (!check.valid) {
            if (window.cityApp && window.cityApp.showToast) {
                window.cityApp.showToast('Blocked — space occupied!', 'warning');
            }
            return;
        }

        // Create node in store
        var node = store.createNode({
            type: 'decoration',
            objectType: type.id,
            position: { x: sx, y: 0, z: sz },
            rotation: 0
        });

        // Create 3D object and register
        var obj3d = createMeshForNode(node);
        if (obj3d) {
            scene.add(obj3d);
            window.sceneRegistry.register(node.id, node.type, obj3d);
        }

        // Insert into spatial grid
        spatialGrid.insert(node.id, sx, sz, DEFAULT_FOOTPRINT, DEFAULT_FOOTPRINT, 0);

        saveToStorage();

        // Emit scene event
        if (window.sceneEvents) {
            window.sceneEvents.emit('decoration:place', node);
        }
    }

    function removeObject(objectId) {
        if (!store) return;
        var node = store.getNode(objectId);
        if (!node) return;

        // Remove 3D object via registry (O(1) lookup)
        var obj3d = window.sceneRegistry.get(objectId);
        if (obj3d) {
            disposeObject3D(obj3d);
            window.sceneRegistry.unregister(objectId, node.type);
        }

        // Remove from spatial grid
        spatialGrid.remove(objectId);

        // Remove from store (fires delete event)
        store.deleteNode(objectId);

        saveToStorage();

        // Emit scene event
        if (window.sceneEvents) {
            window.sceneEvents.emit('decoration:remove', { id: objectId });
        }
    }

    /**
     * Restore objects from storage into scene, registry, and spatial grid.
     */
    function restoreObjects() {
        var scene = getScene();
        if (!scene) return;

        var data = loadStorage();
        if (data) {
            store.fromJSON(data);
        }

        // Process all dirty (newly loaded) nodes → create meshes
        var count = 0;
        store.processDirty(function(id, node) {
            // Only handle decoration nodes in this editor
            if (node.type !== 'decoration') return;
            var typeDef = findObjectType(node.objectType);
            if (!typeDef) return;

            var obj3d = createMeshForNode(node);
            if (obj3d) {
                scene.add(obj3d);
                window.sceneRegistry.register(id, node.type, obj3d);
            }

            // Populate spatial grid
            var pos = node.position;
            spatialGrid.insert(id, pos.x, pos.z, DEFAULT_FOOTPRINT, DEFAULT_FOOTPRINT, node.rotation || 0);
            count++;
        });

        if (count > 0) console.log('[CityEditor] Restored', count, 'objects');
    }

    function clearAllObjects() {
        if (!confirm('Delete all placed objects?')) return;

        // Remove all 3D objects via registry
        var ids = store.getAllIds();
        for (var i = 0; i < ids.length; i++) {
            var obj3d = window.sceneRegistry.get(ids[i]);
            if (obj3d) disposeObject3D(obj3d);
        }

        // Clear all systems
        window.sceneRegistry.clear();
        spatialGrid.clear();
        store.clear();
        saveToStorage();
    }

    // ── Ghost Preview ──
    function updateGhostPreview(position) {
        if (!selectedObjectType) { removeGhostPreview(); return; }
        var scene = getScene();
        if (!scene) return;

        if (!ghostPreview || ghostPreview.userData.objectType !== selectedObjectType.id) {
            removeGhostPreview();
            ghostPreview = selectedObjectType.geometry();
            ghostPreview.userData.objectType = selectedObjectType.id;
            ghostPreview.userData.isGhost = true;
            ghostPreview.traverse(function(child) {
                if (child.isMesh) {
                    child.material = child.material.clone();
                    child.material.transparent = true;
                    child.material.opacity = 0.4;
                    child.material.depthWrite = false;
                }
            });
            scene.add(ghostPreview);
        }

        var sx = snapToGrid(position.x);
        var sz = snapToGrid(position.z);
        ghostPreview.position.set(sx, 0, sz);

        // Visual feedback: red tint when placement is blocked
        var check = spatialGrid.canPlace(sx, sz, DEFAULT_FOOTPRINT, DEFAULT_FOOTPRINT, 0);
        var blocked = !check.valid;
        if (blocked !== ghostBlocked) {
            ghostBlocked = blocked;
            ghostPreview.traverse(function(child) {
                if (child.isMesh && child.material) {
                    if (blocked) {
                        child.material.color.setHex(0xff3333);
                        child.material.opacity = 0.5;
                    } else {
                        // Restore original — re-create ghost to get original colors
                        // Simpler: just tint green-ish / reset
                        child.material.color.setHex(0xffffff);
                        child.material.opacity = 0.4;
                    }
                }
            });
        }
    }

    function removeGhostPreview() {
        if (ghostPreview && ghostPreview.parent) {
            ghostPreview.parent.remove(ghostPreview);
            ghostPreview = null;
        }
        ghostBlocked = false;
    }

    // ── UI: Floating Palette ──
    function createPalette() {
        if (palette) return;

        palette = document.createElement('div');
        palette.id = 'city-map-editor';
        palette.style.cssText = [
            'position: fixed',
            'top: 80px',
            'right: 20px',
            'width: 260px',
            'max-height: calc(100vh - 160px)',
            'background: rgba(15, 23, 42, 0.95)',
            'border: 1px solid rgba(59, 130, 246, 0.3)',
            'border-radius: 12px',
            'box-shadow: 0 8px 32px rgba(0,0,0,0.5)',
            'backdrop-filter: blur(12px)',
            'z-index: 200',
            'overflow-y: auto',
            'font-family: Inter, sans-serif',
            'color: #f8fafc',
            'display: none'
        ].join(';');

        // Header
        var header = document.createElement('div');
        header.style.cssText = 'padding: 12px 14px; border-bottom: 1px solid rgba(59,130,246,0.2); font-weight: 600; font-size: 14px; display: flex; justify-content: space-between; align-items: center;';
        header.innerHTML = '<span>🏗️ City Editor</span><span style="font-size:11px; color:#64748b; padding:3px 6px; background:rgba(59,130,246,0.15); border-radius:4px;">EDIT MODE</span>';

        var categories = [
            { id: 'trees', name: 'Trees', icon: '🌳' },
            { id: 'street', name: 'Street', icon: '💡' },
            { id: 'barriers', name: 'Barriers', icon: '🧱' },
            { id: 'buildings', name: 'Buildings', icon: '🏢' },
            { id: 'decor', name: 'Decor', icon: '⛲' }
        ];

        var content = document.createElement('div');
        content.style.padding = '10px';

        categories.forEach(function(cat) {
            var section = document.createElement('div');
            section.style.marginBottom = '12px';

            var title = document.createElement('div');
            title.style.cssText = 'font-weight: 600; margin-bottom: 6px; color: #94a3b8; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;';
            title.textContent = cat.icon + ' ' + cat.name;

            var grid = document.createElement('div');
            grid.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 4px;';

            OBJECT_TYPES.filter(function(o) { return o.category === cat.id; }).forEach(function(item) {
                var btn = document.createElement('button');
                btn.style.cssText = [
                    'padding: 6px 4px',
                    'border: 1px solid rgba(148,163,184,0.15)',
                    'border-radius: 6px',
                    'background: rgba(30,41,59,0.6)',
                    'cursor: pointer',
                    'font-size: 11px',
                    'font-family: inherit',
                    'transition: all 0.15s',
                    'color: #cbd5e1',
                    'text-align: center'
                ].join(';');
                btn.innerHTML = '<div style="font-size:16px; margin-bottom:2px;">' + item.icon + '</div>' + item.name;
                btn.dataset.objectType = item.id;

                btn.addEventListener('click', function() {
                    selectedObjectType = item;
                    updatePaletteSelection();
                    var container = document.getElementById('scene-container');
                    if (container) container.style.cursor = 'crosshair';
                });

                btn.addEventListener('mouseenter', function() {
                    btn.style.borderColor = 'rgba(59,130,246,0.5)';
                    btn.style.background = 'rgba(59,130,246,0.1)';
                });
                btn.addEventListener('mouseleave', function() {
                    if (!selectedObjectType || item.id !== selectedObjectType.id) {
                        btn.style.borderColor = 'rgba(148,163,184,0.15)';
                        btn.style.background = 'rgba(30,41,59,0.6)';
                    }
                });

                grid.appendChild(btn);
            });

            section.appendChild(title);
            section.appendChild(grid);
            content.appendChild(section);
        });

        // Clear All
        var clearBtn = document.createElement('button');
        clearBtn.style.cssText = 'width:100%; padding:8px; margin-top:8px; border:1px solid rgba(239,68,68,0.3); border-radius:6px; background:rgba(239,68,68,0.1); color:#f87171; font-family:inherit; font-weight:500; cursor:pointer; font-size:12px;';
        clearBtn.textContent = '🗑️ Clear All';
        clearBtn.addEventListener('click', clearAllObjects);

        // Instructions
        var info = document.createElement('div');
        info.style.cssText = 'font-size:10px; color:#64748b; margin-top:10px; padding:6px 8px; background:rgba(30,41,59,0.4); border-radius:4px; line-height:1.5;';
        info.innerHTML = '• Select → click terrain to place<br>• Right-click object to delete<br>• Objects auto-save to browser<br>• Press 5 or 🔨 to exit';

        content.appendChild(clearBtn);
        content.appendChild(info);
        palette.appendChild(header);
        palette.appendChild(content);
        document.body.appendChild(palette);
    }

    function updatePaletteSelection() {
        if (!palette) return;
        var buttons = palette.querySelectorAll('button[data-object-type]');
        for (var i = 0; i < buttons.length; i++) {
            var btn = buttons[i];
            if (selectedObjectType && btn.dataset.objectType === selectedObjectType.id) {
                btn.style.borderColor = 'rgba(59,130,246,0.6)';
                btn.style.background = 'rgba(59,130,246,0.15)';
                btn.style.fontWeight = '600';
            } else {
                btn.style.borderColor = 'rgba(148,163,184,0.15)';
                btn.style.background = 'rgba(30,41,59,0.6)';
                btn.style.fontWeight = 'normal';
            }
        }
    }

    // ── Raycasting ──
    function getTerrainPosition(event) {
        var app = getApp();
        if (!app || !app.camera) return null;
        var container = document.getElementById('scene-container');
        if (!container) return null;
        var rect = container.getBoundingClientRect();
        var mouse = new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1
        );
        var raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, app.camera);
        var groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        var pt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(groundPlane, pt)) return pt;
        return null;
    }

    function getEditorObjectUnderCursor(event) {
        var app = getApp();
        if (!app || !app.camera) return null;
        var container = document.getElementById('scene-container');
        if (!container) return null;
        var rect = container.getBoundingClientRect();
        var mouse = new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1
        );
        var raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, app.camera);
        var targets = [];
        var scene = getScene();
        if (scene) scene.traverse(function(c) { if (c.userData.mapEditorObject && c.isMesh) targets.push(c); });
        var hits = raycaster.intersectObjects(targets, false);
        return hits.length > 0 ? hits[0].object : null;
    }

    // ── Event Handlers ──
    function onSceneClick(event) {
        if (!editModeActive) return;
        if (selectedObjectType) {
            var pos = getTerrainPosition(event);
            if (pos) {
                placeObject(selectedObjectType, pos);
                // Show toast
                if (window.cityApp && window.cityApp.showToast) {
                    window.cityApp.showToast('Placed ' + selectedObjectType.name, 'success');
                }
            }
        }
    }

    function onSceneRightClick(event) {
        if (!editModeActive) return;
        event.preventDefault();
        var obj = getEditorObjectUnderCursor(event);
        if (obj && obj.userData.objectId) {
            removeObject(obj.userData.objectId);
            if (window.cityApp && window.cityApp.showToast) {
                window.cityApp.showToast('Removed object', 'info');
            }
        }
    }

    function onSceneMouseMove(event) {
        if (!editModeActive) return;
        var pos = getTerrainPosition(event);
        if (pos) updateGhostPreview(pos);
        var container = document.getElementById('scene-container');
        if (!container) return;
        var obj = getEditorObjectUnderCursor(event);
        container.style.cursor = obj ? 'pointer' : (selectedObjectType ? 'crosshair' : 'default');
    }

    // ── Toggle ──
    function toggleEditMode() {
        editModeActive = !editModeActive;
        if (editModeActive) {
            createPalette();
            if (palette) palette.style.display = 'block';
            gridOverlay = createGridOverlay();
            var container = document.getElementById('scene-container');
            if (container) {
                container.addEventListener('click', onSceneClick, true);
                container.addEventListener('contextmenu', onSceneRightClick, true);
                container.addEventListener('mousemove', onSceneMouseMove, true);
            }
            if (window.cityApp && window.cityApp.showToast) window.cityApp.showToast('Edit mode ON — select an object to place', 'info');
        } else {
            if (palette) palette.style.display = 'none';
            removeGridOverlay();
            removeGhostPreview();
            selectedObjectType = null;
            var container = document.getElementById('scene-container');
            if (container) {
                container.removeEventListener('click', onSceneClick, true);
                container.removeEventListener('contextmenu', onSceneRightClick, true);
                container.removeEventListener('mousemove', onSceneMouseMove, true);
                container.style.cursor = 'default';
            }
            if (window.cityApp && window.cityApp.showToast) window.cityApp.showToast('Edit mode OFF', 'info');
        }
    }

    // ── Init ──
    function init() {
        // Initialize shared modules
        store = new window.SceneStore();
        spatialGrid = new window.SpatialGrid(SNAP_SIZE);

        var retries = 0;
        function tryInit() {
            if (!getScene()) {
                if (++retries <= 60) setTimeout(tryInit, 500);
                return;
            }
            restoreObjects();
            // Wire toggleEditMode to cityApp
            if (window.cityApp) {
                window.cityApp.toggleEditMode = toggleEditMode;
            }
            console.log('[CityEditor] Initialized (SceneStore v2)');
        }
        tryInit();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.CityMapEditor = {
        init: init,
        toggle: toggleEditMode,
        isActive: function() { return editModeActive; },
        getStore: function() { return store; },
        getSpatialGrid: function() { return spatialGrid; }
    };
})();
