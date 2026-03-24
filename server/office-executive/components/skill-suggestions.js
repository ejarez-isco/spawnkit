/**
 * SkillSuggestions — "💡 Suggested Skills" card for Mission Desk
 * Shows pending skill proposals from pattern analysis.
 * @module SkillSuggestions
 * @version 1.82.0
 */
(function () {
  'use strict';

  console.log('[SkillSuggestions] Loading...');

  var esc = (window.Exec && window.Exec.esc) || function(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  };
  var showToast = (window.Exec && window.Exec.showToast) || function() {};

  /**
   * Render skill suggestions widget into a container.
   * @param {HTMLElement} container - DOM element to render into
   * @param {Object} [options] - { onAccept, onDismiss }
   */
  function render(container, options) {
    options = options || {};
    if (!container) return;

    container.innerHTML = '<div class="ss-loading" style="padding:12px;text-align:center;color:var(--text-tertiary);font-size:12px;">Checking for suggestions...</div>';

    var apiBase = window.OC_API_URL || window.location.origin;
    (window.skFetch || fetch)(apiBase + '/api/skill-proposals')
      .then(function(r) { return r.json(); })
      .then(function(data) {
        var proposals = Array.isArray(data) ? data : (data.proposals || []);
        if (proposals.length === 0) {
          container.innerHTML = '';
          return;
        }

        var html = '<div class="ss-card">';
        html += '<div class="ss-header">';
        html += '<span class="ss-icon">💡</span>';
        html += '<span class="ss-title">Suggested Skills</span>';
        html += '<span class="ss-count">' + proposals.length + '</span>';
        html += '</div>';

        proposals.slice(0, 5).forEach(function(p) {
          var confidence = typeof p.confidence === 'number' ? Math.round(p.confidence * 100) + '% match' : '';
          var freq = p.frequency ? p.frequency + '× detected' : '';
          var meta = [confidence, freq].filter(Boolean).join(' · ');

          html += '<div class="ss-proposal" data-proposal-id="' + esc(p.id || '') + '">';
          html += '<div class="ss-proposal-info">';
          html += '<div class="ss-proposal-name">⚡ ' + esc(p.name || 'Unnamed') + '</div>';
          html += '<div class="ss-proposal-desc">' + esc(p.description || '') + '</div>';
          if (meta) html += '<div class="ss-proposal-meta">' + esc(meta) + '</div>';
          html += '</div>';
          html += '<div class="ss-proposal-actions">';
          html += '<button class="ss-accept" data-id="' + esc(p.id || '') + '" title="Create Skill">✓</button>';
          html += '<button class="ss-dismiss" data-id="' + esc(p.id || '') + '" title="Dismiss">✕</button>';
          html += '</div>';
          html += '</div>';
        });

        html += '</div>';
        container.innerHTML = html;

        // Bind actions
        container.querySelectorAll('.ss-accept').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            e.stopPropagation();
            var id = btn.dataset.id;
            btn.disabled = true;
            btn.textContent = '...';
            (window.skFetch || fetch)(apiBase + '/api/skill-proposals/' + encodeURIComponent(id) + '/accept', { method: 'POST' })
              .then(function() {
                showToast('✅ Skill created!');
                if (typeof options.onAccept === 'function') options.onAccept(id);
                render(container, options);
              })
              .catch(function(err) {
                showToast('⚠️ ' + err.message);
                btn.disabled = false;
                btn.textContent = '✓';
              });
          });
        });

        container.querySelectorAll('.ss-dismiss').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            e.stopPropagation();
            var id = btn.dataset.id;
            (window.skFetch || fetch)(apiBase + '/api/skill-proposals/' + encodeURIComponent(id) + '/dismiss', { method: 'POST' })
              .then(function() {
                showToast('Dismissed');
                if (typeof options.onDismiss === 'function') options.onDismiss(id);
                render(container, options);
              })
              .catch(function() {});
          });
        });
      })
      .catch(function() {
        container.innerHTML = '';
      });
  }

  window.SkillSuggestions = { render: render };
  console.log('[SkillSuggestions] Loaded ✓');
})();
