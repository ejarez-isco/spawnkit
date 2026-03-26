/**
 * EventBus — Simple typed event emitter (mitt-like)
 * Theme-agnostic shared module for SpawnKit scene system.
 *
 * Usage:
 *   var bus = new EventBus();
 *   var off = bus.on('wall:click', function(data) { ... });
 *   bus.emit('wall:click', { id: 'wall_1' });
 *   off(); // unsubscribe
 *
 * Wildcard:
 *   bus.on('*', function(type, data) { ... }); // catch-all
 */
(function() {
    'use strict';

    function EventBus() {
        this._handlers = {};  // event → [callback, ...]
    }

    /**
     * Subscribe to an event. Returns an unsubscribe function.
     * Use '*' to listen to all events.
     */
    EventBus.prototype.on = function(event, callback) {
        if (!this._handlers[event]) {
            this._handlers[event] = [];
        }
        this._handlers[event].push(callback);

        var handlers = this._handlers;
        return function() {
            var list = handlers[event];
            if (!list) return;
            var idx = list.indexOf(callback);
            if (idx !== -1) list.splice(idx, 1);
        };
    };

    /**
     * Emit an event with optional data.
     * Calls type-specific handlers, then '*' wildcard handlers.
     */
    EventBus.prototype.emit = function(event, data) {
        var list = this._handlers[event];
        if (list) {
            for (var i = 0; i < list.length; i++) {
                list[i](data);
            }
        }
        // Wildcard listeners get (event, data)
        var wild = this._handlers['*'];
        if (wild) {
            for (var j = 0; j < wild.length; j++) {
                wild[j](event, data);
            }
        }
    };

    /**
     * Remove all handlers for a given event, or all handlers if no event specified.
     */
    EventBus.prototype.off = function(event) {
        if (event) {
            delete this._handlers[event];
        } else {
            this._handlers = {};
        }
    };

    // Expose constructor + default instance
    window.EventBus = EventBus;
    window.sceneEvents = new EventBus();
})();
