/**
 * SceneRegistry — nodeId → Object3D map with byType indexing.
 * Theme-agnostic shared module for SpawnKit scene system.
 *
 * Provides O(1) lookups from node ids to their Three.js Object3D instances,
 * avoiding expensive scene graph traversals.
 *
 * Usage:
 *   sceneRegistry.register('tree_abc', 'decoration', mesh);
 *   var obj = sceneRegistry.get('tree_abc');
 *   var allDecor = sceneRegistry.getByType('decoration');
 *   sceneRegistry.unregister('tree_abc', 'decoration');
 */
(function() {
    'use strict';

    var sceneRegistry = {
        _nodes: {},     // id → THREE.Object3D
        _byType: {},    // type → { id: true, ... }  (Set-like, ES5-safe)

        /**
         * Register an Object3D for a given node id and type.
         */
        register: function(id, type, object3D) {
            this._nodes[id] = object3D;
            if (!this._byType[type]) this._byType[type] = {};
            this._byType[type][id] = true;
        },

        /**
         * Unregister a node. Removes from both maps.
         */
        unregister: function(id, type) {
            delete this._nodes[id];
            if (this._byType[type]) {
                delete this._byType[type][id];
            }
        },

        /**
         * Get Object3D by node id. O(1).
         */
        get: function(id) {
            return this._nodes[id] || null;
        },

        /**
         * Check if an id is registered.
         */
        has: function(id) {
            return !!this._nodes[id];
        },

        /**
         * Get all registered objects of a given type.
         * Returns array of { id, object }.
         */
        getByType: function(type) {
            var set = this._byType[type];
            if (!set) return [];
            var result = [];
            for (var id in set) {
                if (set.hasOwnProperty(id) && this._nodes[id]) {
                    result.push({ id: id, object: this._nodes[id] });
                }
            }
            return result;
        },

        /**
         * Get all registered node ids.
         */
        getAllIds: function() {
            return Object.keys(this._nodes);
        },

        /**
         * Clear all registrations.
         */
        clear: function() {
            this._nodes = {};
            this._byType = {};
        }
    };

    window.sceneRegistry = sceneRegistry;
})();
