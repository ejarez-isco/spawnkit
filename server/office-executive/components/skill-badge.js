/**
 * SkillBadge — Skill pill component with install/remove action
 * @module SkillBadge
 * @version 1.81.6
 */
(function () {
  'use strict';

  console.log('[SkillBadge] Loading...');

  var esc = (window.Exec && window.Exec.esc) || function(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  };

  /**
   * Render a skill badge pill.
   * @param {Object} skill - { name, installed, description }
   * @param {Object} [options] - { showAction, onAction }
   * @returns {string} HTML string
   */
  function render(skill, options) {
    options = options || {};
    var s = skill || {};
    var actionBtn = '';
    if (options.showAction) {
      var label = s.installed ? '✕' : '+';
      var actionClass = s.installed ? 'sb-action--remove' : 'sb-action--add';
      actionBtn = '<button class="sb-action ' + actionClass + '" data-skill="' + esc(s.name || '') + '" title="' + (s.installed ? 'Remove' : 'Install') + '">' + label + '</button>';
    }
    return '<span class="sb-badge' + (s.installed ? ' sb-badge--installed' : '') + '" data-skill-name="' + esc(s.name || '') + '" title="' + esc(s.description || s.name || '') + '">' +
      '<span class="sb-name">' + esc(s.name || 'unknown') + '</span>' +
      actionBtn +
    '</span>';
  }

  /**
   * Render a list of skill badges into a container.
   * @param {HTMLElement} container
   * @param {Array} skills
   * @param {Object} [options]
   */
  function renderList(container, skills, options) {
    options = options || {};
    container.innerHTML = '<div class="sb-list">' +
      (skills || []).map(function(s) { return render(s, options); }).join('') +
    '</div>';

    if (typeof options.onAction === 'function') {
      container.querySelectorAll('.sb-action').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
          e.stopPropagation();
          options.onAction(btn.dataset.skill, btn.classList.contains('sb-action--remove') ? 'remove' : 'add');
        });
      });
    }
  }

  window.SkillBadge = { render: render, renderList: renderList };
  console.log('[SkillBadge] Loaded ✓');
})();
