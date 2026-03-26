/**
 * SpatialGrid — Cell-based collision detection for object placement.
 * Theme-agnostic shared module for SpawnKit scene system.
 *
 * Divides the world into a grid of cells. Each cell tracks which item ids
 * occupy it. Provides O(1) placement validation and radius queries.
 *
 * Usage:
 *   var grid = new SpatialGrid(2); // 2-unit cells (matches SNAP_SIZE)
 *   grid.insert('tree_1', 4, 6, 2, 2, 0);
 *   var check = grid.canPlace(4, 6, 2, 2, 0);
 *   // check => { valid: false, conflicts: ['tree_1'] }
 *   grid.remove('tree_1');
 */
(function() {
    'use strict';

    /**
     * @param {number} cellSize — world units per cell (default: 2, matching SNAP_SIZE)
     */
    function SpatialGrid(cellSize) {
        this.cellSize = cellSize || 2;
        this.cells = {};        // "cx,cz" → { id: true, ... }
        this.itemCells = {};    // itemId → ["cx,cz", ...]
    }

    /**
     * Convert world position to cell coordinates.
     */
    SpatialGrid.prototype._posToCell = function(x, z) {
        return [Math.floor(x / this.cellSize), Math.floor(z / this.cellSize)];
    };

    SpatialGrid.prototype._cellKey = function(cx, cz) {
        return cx + ',' + cz;
    };

    /**
     * Get all cell keys covered by a rotated axis-aligned bounding box.
     */
    SpatialGrid.prototype._getFootprintCells = function(x, z, w, d, rotation) {
        var cos = Math.abs(Math.cos(rotation || 0));
        var sin = Math.abs(Math.sin(rotation || 0));
        var rw = w * cos + d * sin;
        var rd = w * sin + d * cos;

        var minCx = Math.floor((x - rw / 2) / this.cellSize);
        var maxCx = Math.floor((x + rw / 2 - 0.001) / this.cellSize);
        var minCz = Math.floor((z - rd / 2) / this.cellSize);
        var maxCz = Math.floor((z + rd / 2 - 0.001) / this.cellSize);

        var keys = [];
        for (var cx = minCx; cx <= maxCx; cx++) {
            for (var cz = minCz; cz <= maxCz; cz++) {
                keys.push(this._cellKey(cx, cz));
            }
        }
        return keys;
    };

    /**
     * Insert an item into the grid.
     * @param {string} id     — unique item id
     * @param {number} x, z   — world center position
     * @param {number} w, d   — width and depth (default 2)
     * @param {number} rotation — y-axis rotation in radians
     */
    SpatialGrid.prototype.insert = function(id, x, z, w, d, rotation) {
        var keys = this._getFootprintCells(x, z, w || 2, d || 2, rotation);
        this.itemCells[id] = keys;
        for (var i = 0; i < keys.length; i++) {
            var key = keys[i];
            if (!this.cells[key]) this.cells[key] = {};
            this.cells[key][id] = true;
        }
    };

    /**
     * Remove an item from the grid.
     */
    SpatialGrid.prototype.remove = function(id) {
        var keys = this.itemCells[id];
        if (!keys) return;
        for (var i = 0; i < keys.length; i++) {
            var cell = this.cells[keys[i]];
            if (cell) {
                delete cell[id];
                // Clean up empty cells
                var empty = true;
                for (var k in cell) { if (cell.hasOwnProperty(k)) { empty = false; break; } }
                if (empty) delete this.cells[keys[i]];
            }
        }
        delete this.itemCells[id];
    };

    /**
     * Check if an item can be placed at the given position without conflicts.
     * @param {Array} ignoreIds — optional array of ids to ignore in collision check
     * @returns {{ valid: boolean, conflicts: string[] }}
     */
    SpatialGrid.prototype.canPlace = function(x, z, w, d, rotation, ignoreIds) {
        var keys = this._getFootprintCells(x, z, w || 2, d || 2, rotation);
        var ignoreSet = {};
        if (ignoreIds) {
            for (var i = 0; i < ignoreIds.length; i++) {
                ignoreSet[ignoreIds[i]] = true;
            }
        }
        var seen = {};
        var conflicts = [];
        for (var j = 0; j < keys.length; j++) {
            var cell = this.cells[keys[j]];
            if (!cell) continue;
            for (var id in cell) {
                if (cell.hasOwnProperty(id) && !ignoreSet[id] && !seen[id]) {
                    seen[id] = true;
                    conflicts.push(id);
                }
            }
        }
        return { valid: conflicts.length === 0, conflicts: conflicts };
    };

    /**
     * Query all item ids within a radius of a world position.
     */
    SpatialGrid.prototype.queryRadius = function(x, z, radius) {
        var cr = Math.ceil(radius / this.cellSize);
        var coords = this._posToCell(x, z);
        var cx0 = coords[0];
        var cz0 = coords[1];
        var found = {};
        for (var dx = -cr; dx <= cr; dx++) {
            for (var dz = -cr; dz <= cr; dz++) {
                var cell = this.cells[this._cellKey(cx0 + dx, cz0 + dz)];
                if (!cell) continue;
                for (var id in cell) {
                    if (cell.hasOwnProperty(id)) found[id] = true;
                }
            }
        }
        return Object.keys(found);
    };

    /**
     * Clear the entire grid.
     */
    SpatialGrid.prototype.clear = function() {
        this.cells = {};
        this.itemCells = {};
    };

    window.SpatialGrid = SpatialGrid;
})();
