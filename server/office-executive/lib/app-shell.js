/**
 * AppShell — Unified app initialization and hash-based routing
 * Single entry point: AppShell.init()
 * @module AppShell
 * @version 1.81.5
 */
(function () {
  'use strict';

  console.log('[AppShell] Loading...');

  /* ── Route Registry ─────────────────────────────────────── */
  var _routes = {};
  var _currentRoute = null;
  var _initialized = false;

  /**
   * Register a route handler.
   * @param {string} hash - Route hash (e.g., 'brainstorm', 'missions', 'agent/:id')
   * @param {Object} handler - { open(params), close(), title }
   */
  function registerRoute(hash, handler) {
    _routes[hash] = handler;
    console.log('[AppShell] Route registered:', '#' + hash);
  }

  /**
   * Navigate to a hash route.
   * @param {string} hash - Route hash
   * @param {Object} [params] - Route parameters
   */
  function navigate(hash, params) {
    if (_currentRoute && _routes[_currentRoute] && typeof _routes[_currentRoute].close === 'function') {
      try { _routes[_currentRoute].close(); }
      catch (e) { console.error('[AppShell] Error closing route:', _currentRoute, e); }
    }

    // Handle parameterized routes (e.g., agent/:id)
    var routeKey = hash;
    var routeParams = params || {};

    // Check for agent/:id pattern
    var agentMatch = hash.match(/^agent\/(.+)$/);
    if (agentMatch) {
      routeKey = 'agent/:id';
      routeParams.id = agentMatch[1];
    }

    if (_routes[routeKey]) {
      _currentRoute = routeKey;
      window.location.hash = hash;
      try {
        _routes[routeKey].open(routeParams);
        console.log('[AppShell] Navigated to:', '#' + hash);
      } catch (e) {
        console.error('[AppShell] Error opening route:', hash, e);
      }
    } else {
      console.warn('[AppShell] Unknown route:', hash);
      // Clear hash for unknown routes
      if (hash) window.location.hash = '';
    }
  }

  /**
   * Get the current route.
   * @returns {string|null}
   */
  function getCurrentRoute() {
    return _currentRoute;
  }

  /* ── Hash Change Listener ───────────────────────────────── */
  function onHashChange() {
    var hash = window.location.hash.replace(/^#\/?/, '');
    if (!hash) {
      // Back to home — close current route
      if (_currentRoute && _routes[_currentRoute] && typeof _routes[_currentRoute].close === 'function') {
        try { _routes[_currentRoute].close(); }
        catch (e) { console.error('[AppShell] Error closing on hash clear:', e); }
      }
      _currentRoute = null;
      return;
    }
    navigate(hash);
  }

  /* ── Default Routes ─────────────────────────────────────── */
  function registerDefaultRoutes() {
    // Brainstorm
    registerRoute('brainstorm', {
      title: 'Brainstorm',
      open: function() {
        if (typeof window.openMeetingPanel === 'function') window.openMeetingPanel();
      },
      close: function() {
        if (typeof window.closeMeetingPanel === 'function') window.closeMeetingPanel();
      }
    });

    // Active Missions
    registerRoute('missions', {
      title: 'Active Missions',
      open: function() {
        if (typeof window.openActiveMissions === 'function') window.openActiveMissions();
      },
      close: function() {
        if (window.ActiveMissions && typeof window.ActiveMissions.close === 'function') window.ActiveMissions.close();
      }
    });

    // Settings
    registerRoute('settings', {
      title: 'Settings',
      open: function() {
        if (typeof window.openSettingsPanel === 'function') window.openSettingsPanel();
      },
      close: function() {
        if (typeof window.closeSettingsPanel === 'function') window.closeSettingsPanel();
      }
    });

    // Agent Detail
    registerRoute('agent/:id', {
      title: 'Agent Detail',
      open: function(params) {
        if (typeof window.openAgentDetailPage === 'function') {
          window.openAgentDetailPage(params.id);
        } else if (typeof window.openDetailPanel === 'function') {
          window.openDetailPanel(params.id);
        }
      },
      close: function() {
        if (typeof window.closeAgentDetailPage === 'function') window.closeAgentDetailPage();
      }
    });

    // Skills
    registerRoute('skills', {
      title: 'Skill Manager',
      open: function() {
        if (typeof window.openSkillManager === 'function') window.openSkillManager();
      },
      close: function() {
        if (typeof window.closeSkillManager === 'function') window.closeSkillManager();
      }
    });

    // AutoEvolve
    registerRoute('autoevolve', {
      title: 'AutoEvolve Dashboard',
      open: function() {
        if (typeof window.openAutoEvolveDashboard === 'function') window.openAutoEvolveDashboard();
      },
      close: function() {
        if (typeof window.closeAutoEvolveDashboard === 'function') window.closeAutoEvolveDashboard();
      }
    });

    // Agents list (redirects to home — team grid is on the main view)
    registerRoute('agents', {
      title: 'Your Team',
      open: function() {
        // Scroll to team grid on the main page
        var teamEl = document.getElementById('missionDeskTeam');
        if (teamEl) teamEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
      close: function() {}
    });

    // Schedule / Crons
    registerRoute('schedule', {
      title: 'Scheduled Tasks',
      open: function() {
        if (typeof window.openCronPanel === 'function') window.openCronPanel();
      },
      close: function() {
        // Cron panel close is handled by its own backdrop/close button
      }
    });
  }

  /* ── Init ────────────────────────────────────────────────── */

  /**
   * Initialize the AppShell. Single entry point.
   * Flow: check auth → load state → setup routing → render
   */
  function init() {
    if (_initialized) {
      console.warn('[AppShell] Already initialized');
      return;
    }
    _initialized = true;
    console.log('[AppShell] Initializing...');

    // Register default routes
    registerDefaultRoutes();

    // Listen for hash changes
    window.addEventListener('hashchange', onHashChange);

    // Load initial state (non-blocking)
    if (window.AppState) {
      Promise.all([
        window.AppState.load('agents').catch(function() {}),
        window.AppState.load('skills').catch(function() {}),
        window.AppState.load('missions').catch(function() {})
      ]).then(function() {
        console.log('[AppShell] Initial state loaded');
      });
    }

    // Handle initial hash on page load
    var initialHash = window.location.hash.replace(/^#\/?/, '');
    if (initialHash) {
      // Delay to ensure all modules are loaded
      setTimeout(function() { navigate(initialHash); }, 100);
    }

    console.log('[AppShell] Initialized ✓');
  }

  /* ── Export ──────────────────────────────────────────────── */

  window.AppShell = {
    init: init,
    navigate: navigate,
    registerRoute: registerRoute,
    getCurrentRoute: getCurrentRoute
  };

  console.log('[AppShell] Loaded ✓');
})();
