/**
 * AppState — Single source of truth for app data
 * Wraps SpawnKit SDK API calls with reactive subscriptions.
 * @module StateManager
 * @version 1.81.4
 */
(function () {
  'use strict';

  console.log('[StateManager] Loading...');

  /* ── Internal store ─────────────────────────────────────── */
  var _store = {
    agents: null,
    skills: null,
    missions: null,
    brainstorms: null,
    autoevolve: null,
    memory: null,
    models: null
  };

  var _subscribers = {};
  var _loading = {};

  /* ── Helpers ────────────────────────────────────────────── */

  function getApiBase() {
    return window.OC_API_URL || window.location.origin;
  }

  function apiFetch(path) {
    var token = localStorage.getItem('spawnkit-api-token') || '';
    var headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    return (window.skFetch || fetch)(getApiBase() + path, { headers: headers })
      .then(function(r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
  }

  /* ── API endpoint map ───────────────────────────────────── */

  var _endpoints = {
    agents:     '/api/oc/agents',
    skills:     '/api/skills',
    missions:   '/api/oc/sessions',
    brainstorms: null, // localStorage only
    autoevolve: '/api/autoevolve/targets',
    memory:     '/api/oc/memory',
    models:     '/api/setup/models'
  };

  /* ── Core Methods ───────────────────────────────────────── */

  /**
   * Load data for a given key from API or localStorage fallback.
   * @param {string} key - Data key (agents, skills, missions, etc.)
   * @returns {Promise<*>} Loaded data
   */
  function load(key) {
    if (_loading[key]) return _loading[key];

    var endpoint = _endpoints[key];

    if (!endpoint) {
      // localStorage-backed keys
      if (key === 'brainstorms') {
        _store.brainstorms = JSON.parse(localStorage.getItem('spawnkit-brainstorm-history') || '[]');
        notify(key);
        return Promise.resolve(_store.brainstorms);
      }
      if (key === 'missions' && !_endpoints.missions) {
        _store.missions = JSON.parse(localStorage.getItem('spawnkit-missions') || '[]');
        notify(key);
        return Promise.resolve(_store.missions);
      }
      return Promise.resolve(null);
    }

    _loading[key] = apiFetch(endpoint)
      .then(function(data) {
        _store[key] = data;
        _loading[key] = null;
        notify(key);
        console.log('[StateManager] Loaded:', key, Array.isArray(data) ? '(' + data.length + ' items)' : '');
        return data;
      })
      .catch(function(err) {
        console.warn('[StateManager] Failed to load', key, ':', err.message);
        _loading[key] = null;
        // Fallback to localStorage for missions
        if (key === 'missions') {
          _store.missions = JSON.parse(localStorage.getItem('spawnkit-missions') || '[]');
          notify(key);
          return _store.missions;
        }
        return null;
      });

    return _loading[key];
  }

  /**
   * Force-refresh data for a key.
   * @param {string} key
   * @returns {Promise<*>}
   */
  function refresh(key) {
    _store[key] = null;
    _loading[key] = null;
    return load(key);
  }

  /**
   * Get current cached value (synchronous).
   * @param {string} key
   * @returns {*} Current value or null
   */
  function get(key) {
    return _store[key];
  }

  /**
   * Set a value directly (for local-only state).
   * @param {string} key
   * @param {*} value
   */
  function set(key, value) {
    _store[key] = value;
    notify(key);
  }

  /**
   * Subscribe to changes on a key.
   * @param {string} key
   * @param {Function} callback - Called with (newValue, key)
   * @returns {Function} Unsubscribe function
   */
  function subscribe(key, callback) {
    if (!_subscribers[key]) _subscribers[key] = [];
    _subscribers[key].push(callback);
    return function unsubscribe() {
      _subscribers[key] = (_subscribers[key] || []).filter(function(cb) { return cb !== callback; });
    };
  }

  /**
   * Notify all subscribers for a key.
   * @param {string} key
   */
  function notify(key) {
    var subs = _subscribers[key] || [];
    var value = _store[key];
    subs.forEach(function(cb) {
      try { cb(value, key); }
      catch (e) { console.error('[StateManager] Subscriber error for', key, ':', e); }
    });
  }

  /* ── Export ──────────────────────────────────────────────── */

  window.AppState = {
    load: load,
    refresh: refresh,
    get: get,
    set: set,
    subscribe: subscribe,
    // Direct access to store keys
    get agents()     { return _store.agents; },
    get skills()     { return _store.skills; },
    get missions()   { return _store.missions; },
    get brainstorms(){ return _store.brainstorms; },
    get autoevolve() { return _store.autoevolve; },
    get memory()     { return _store.memory; },
    get models()     { return _store.models; }
  };

  console.log('[StateManager] Loaded ✓');
})();
