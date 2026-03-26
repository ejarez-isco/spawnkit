/**
 * SceneStore — Flat node dictionary with dirty tracking and CRUD operations.
 * Theme-agnostic shared module for SpawnKit scene system.
 *
 * Adapted from Pascal Editor's flat-node architecture.
 *
 * Node shape (minimum):
 *   { id, type, parentId, children?, ...custom fields }
 *
 * Usage:
 *   var store = new SceneStore();
 *   store.createNode({ type: 'decoration', objectType: 'oak_tree', position: [0,0,0] });
 *   store.on('decoration:create', function(node) { ... });
 *   store.processDirty(function(id, node) { ... });
 */
(function() {
    'use strict';

    function SceneStore() {
        this.nodes = {};            // Record<id, Node> — flat dictionary
        this.rootNodeIds = [];      // Top-level node ids (no parent)
        this.dirtyNodes = {};       // id → true  (Set-like, ES5-safe)
        this._dirtyCount = 0;
        this._listeners = {};       // event key → [callback, ...]
    }

    // ── CRUD ──

    /**
     * Create a node and add it to the store.
     * Auto-generates id if missing. Marks node + parent dirty.
     */
    SceneStore.prototype.createNode = function(node, parentId) {
        node.id = node.id || this._generateId(node.type);
        node.parentId = parentId || null;

        this.nodes[node.id] = node;

        if (parentId && this.nodes[parentId]) {
            if (!this.nodes[parentId].children) {
                this.nodes[parentId].children = [];
            }
            this.nodes[parentId].children.push(node.id);
            this._markDirty(parentId);
        } else if (!parentId) {
            this.rootNodeIds.push(node.id);
        }

        this._markDirty(node.id);
        this._emit('create', node);
        return node;
    };

    /**
     * Update fields on an existing node. Marks it dirty.
     */
    SceneStore.prototype.updateNode = function(id, updates) {
        var node = this.nodes[id];
        if (!node) return null;
        for (var key in updates) {
            if (updates.hasOwnProperty(key)) {
                node[key] = updates[key];
            }
        }
        this._markDirty(id);
        this._emit('update', node);
        return node;
    };

    /**
     * Delete a node and all its children recursively.
     * Removes from parent's children array and rootNodeIds.
     */
    SceneStore.prototype.deleteNode = function(id) {
        var node = this.nodes[id];
        if (!node) return;

        // Recursive delete children
        if (node.children) {
            var kids = node.children.slice(); // copy — array mutated during recursion
            for (var i = 0; i < kids.length; i++) {
                this.deleteNode(kids[i]);
            }
        }

        // Remove from parent
        if (node.parentId && this.nodes[node.parentId]) {
            var parent = this.nodes[node.parentId];
            if (parent.children) {
                parent.children = parent.children.filter(function(cid) { return cid !== id; });
            }
            this._markDirty(node.parentId);
        }

        // Remove from roots
        this.rootNodeIds = this.rootNodeIds.filter(function(rid) { return rid !== id; });

        // Remove dirty flag
        if (this.dirtyNodes[id]) {
            delete this.dirtyNodes[id];
            this._dirtyCount--;
        }

        delete this.nodes[id];
        this._emit('delete', node);
    };

    /**
     * Get a node by id. O(1).
     */
    SceneStore.prototype.getNode = function(id) {
        return this.nodes[id] || null;
    };

    // ── Dirty tracking ──

    SceneStore.prototype._markDirty = function(id) {
        if (!this.dirtyNodes[id]) {
            this.dirtyNodes[id] = true;
            this._dirtyCount++;
        }
    };

    SceneStore.prototype.markDirty = function(id) {
        this._markDirty(id);
    };

    SceneStore.prototype.clearDirty = function(id) {
        if (this.dirtyNodes[id]) {
            delete this.dirtyNodes[id];
            this._dirtyCount--;
        }
    };

    /**
     * Process all dirty nodes via callback, then clear the dirty set.
     * Callback receives (id, node).
     */
    SceneStore.prototype.processDirty = function(callback) {
        for (var id in this.dirtyNodes) {
            if (this.dirtyNodes.hasOwnProperty(id)) {
                var node = this.nodes[id];
                if (node) callback(id, node);
            }
        }
        this.dirtyNodes = {};
        this._dirtyCount = 0;
    };

    SceneStore.prototype.hasDirty = function() {
        return this._dirtyCount > 0;
    };

    // ── Query helpers ──

    SceneStore.prototype.getByType = function(type) {
        var result = [];
        for (var id in this.nodes) {
            if (this.nodes.hasOwnProperty(id) && this.nodes[id].type === type) {
                result.push(this.nodes[id]);
            }
        }
        return result;
    };

    SceneStore.prototype.getChildren = function(parentId) {
        var node = this.nodes[parentId];
        if (!node || !node.children) return [];
        var result = [];
        for (var i = 0; i < node.children.length; i++) {
            var child = this.nodes[node.children[i]];
            if (child) result.push(child);
        }
        return result;
    };

    SceneStore.prototype.getAllIds = function() {
        return Object.keys(this.nodes);
    };

    SceneStore.prototype.count = function() {
        return Object.keys(this.nodes).length;
    };

    // ── Serialization ──

    SceneStore.prototype.toJSON = function() {
        return { version: 2, nodes: this.nodes, rootNodeIds: this.rootNodeIds };
    };

    SceneStore.prototype.fromJSON = function(data) {
        this.nodes = data.nodes || {};
        this.rootNodeIds = data.rootNodeIds || [];
        // Mark all as dirty for initial render
        this.dirtyNodes = {};
        this._dirtyCount = 0;
        for (var id in this.nodes) {
            if (this.nodes.hasOwnProperty(id)) {
                this.dirtyNodes[id] = true;
                this._dirtyCount++;
            }
        }
    };

    /**
     * Clear the entire store.
     */
    SceneStore.prototype.clear = function() {
        this.nodes = {};
        this.rootNodeIds = [];
        this.dirtyNodes = {};
        this._dirtyCount = 0;
    };

    // ── Events ──

    /**
     * Emit to type:event and *:event listeners.
     */
    SceneStore.prototype._emit = function(event, node) {
        var key = node.type + ':' + event;
        var list = this._listeners[key];
        if (list) {
            for (var i = 0; i < list.length; i++) list[i](node);
        }
        var wildKey = '*:' + event;
        var wildList = this._listeners[wildKey];
        if (wildList) {
            for (var j = 0; j < wildList.length; j++) wildList[j](node);
        }
    };

    /**
     * Subscribe to store events. Pattern: "type:event" or "*:event".
     * Returns unsubscribe function.
     */
    SceneStore.prototype.on = function(event, callback) {
        if (!this._listeners[event]) this._listeners[event] = [];
        this._listeners[event].push(callback);
        var listeners = this._listeners;
        return function() {
            var list = listeners[event];
            if (!list) return;
            var idx = list.indexOf(callback);
            if (idx !== -1) list.splice(idx, 1);
        };
    };

    // ── Internal ──

    SceneStore.prototype._generateId = function(type) {
        return (type || 'node') + '_' + Math.random().toString(36).substr(2, 12);
    };

    window.SceneStore = SceneStore;
})();
