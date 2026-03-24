/**
 * AgentCard — Reusable agent card component
 * @module AgentCard
 * @version 1.81.6
 */
(function () {
  'use strict';

  console.log('[AgentCard] Loading...');

  var esc = (window.Exec && window.Exec.esc) || function(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  };

  var AVATAR_MAP = {
    'CEO': 'avatar-ceo', 'ApoMac': 'avatar-ceo',
    'Forge': 'avatar-forge', 'Atlas': 'avatar-atlas',
    'Hunter': 'avatar-hunter', 'Echo': 'avatar-echo',
    'Sentinel': 'avatar-sentinel'
  };

  /**
   * Render an agent card.
   * @param {Object} agent - { id, name, role, status, color, avatar, skillCount }
   * @param {Object} [options] - { compact, onClick, selected }
   * @returns {string} HTML string
   */
  function render(agent, options) {
    options = options || {};
    var a = agent || {};
    var avatarId = AVATAR_MAP[a.name] || null;
    var av;
    if (avatarId) {
      av = '<svg viewBox="0 0 48 48"><use href="#' + avatarId + '"/></svg>';
    } else if (a.avatar && a.avatar.startsWith('#')) {
      av = '<svg viewBox="0 0 48 48"><use href="' + a.avatar + '"/></svg>';
    } else {
      var initial = (a.name || '?').charAt(0).toUpperCase();
      av = '<div class="ac-initial" style="background:' + esc(a.color || '#007AFF') + '22;color:' + esc(a.color || '#007AFF') + '">' + esc(initial) + '</div>';
    }

    var statusClass = a.status === 'active' || a.status === 'working' ? 'ac-status--active' :
                      a.status === 'idle' ? 'ac-status--idle' : 'ac-status--offline';

    var skillBadge = typeof a.skillCount === 'number'
      ? '<span class="ac-skill-count">' + a.skillCount + ' skills</span>'
      : '';

    var selectedClass = options.selected ? ' ac-card--selected' : '';
    var compactClass = options.compact ? ' ac-card--compact' : '';

    return '<div class="ac-card' + selectedClass + compactClass + '" data-agent-id="' + esc(a.id || '') + '">' +
      '<div class="ac-avatar">' + av + '<span class="ac-status ' + statusClass + '"></span></div>' +
      '<div class="ac-info">' +
        '<div class="ac-name">' + esc(a.name || 'Unknown') + '</div>' +
        '<div class="ac-role">' + esc(a.role || 'Agent') + '</div>' +
        skillBadge +
      '</div>' +
    '</div>';
  }

  /**
   * Render a grid of agent cards.
   * @param {HTMLElement} container
   * @param {Array} agents
   * @param {Object} [options]
   */
  function renderGrid(container, agents, options) {
    options = options || {};
    container.innerHTML = '<div class="ac-grid">' +
      (agents || []).map(function(a) { return render(a, options); }).join('') +
    '</div>';

    if (typeof options.onClick === 'function') {
      container.querySelectorAll('.ac-card').forEach(function(card) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', function() {
          options.onClick(card.dataset.agentId);
        });
      });
    }
  }

  window.AgentCard = { render: render, renderGrid: renderGrid };
  console.log('[AgentCard] Loaded ✓');
})();
