/**
 * AutoEvolveDashboard — "Your agents improved overnight" dashboard
 * Shows targets, history charts, run actions.
 * @module AutoEvolveDashboard
 * @version 1.81.9
 */
(function () {
  'use strict';

  console.log('[AutoEvolveDashboard] Loading...');

  var esc = (window.Exec && window.Exec.esc) || function(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  };
  var showToast = (window.Exec && window.Exec.showToast) || function() {};

  var _overlay = null;
  var _targets = [];

  function ensureOverlay() {
    if (_overlay) return;
    _overlay = document.createElement('div');
    _overlay.id = 'autoevolveOverlay';
    _overlay.className = 'meeting-overlay';
    _overlay.setAttribute('role', 'dialog');
    _overlay.innerHTML =
      '<div class="meeting-backdrop" id="aeBackdrop"></div>' +
      '<div class="meeting-panel">' +
        '<div style="display:flex;align-items:center;gap:12px;padding:16px 24px;border-bottom:1px solid var(--border-subtle);">' +
          '<button id="aeClose" style="background:var(--bg-tertiary);border:1px solid var(--border-subtle);border-radius:8px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:14px;color:var(--text-secondary);">←</button>' +
          '<div style="flex:1;font-size:18px;font-weight:700;">🧬 AutoEvolve</div>' +
        '</div>' +
        '<div id="aeBody" style="flex:1;overflow-y:auto;padding:24px;max-width:900px;margin:0 auto;width:100%;"></div>' +
      '</div>';
    document.body.appendChild(_overlay);
    var _aeBackdrop = document.getElementById('aeBackdrop'); if (_aeBackdrop) _aeBackdrop.addEventListener('click', close);
    var _aeClose = document.getElementById('aeClose'); if (_aeClose) _aeClose.addEventListener('click', close);
  }

  function open() {
    ensureOverlay();
    if (typeof window.closeAllPanels === 'function') window.closeAllPanels();
    _overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    loadTargets();
    console.log('[AutoEvolveDashboard] Opened');
  }

  function close() {
    if (_overlay) _overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  function loadTargets() {
    var body = document.getElementById('aeBody');
    body.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-tertiary);">Loading evolution targets...</div>';

    var apiBase = window.OC_API_URL || window.location.origin;
    (window.skFetch || fetch)(apiBase + '/api/autoevolve/targets')
      .then(function(r) { return r.json(); })
      .then(function(data) {
        _targets = Array.isArray(data) ? data : (data.targets || []);
        renderDashboard(body);
      })
      .catch(function(err) {
        console.warn('[AutoEvolveDashboard] Load error:', err);
        _targets = [];
        renderDashboard(body);
      });
  }

  function renderDashboard(body) {
    var html = '';

    // Morning banner
    var improved = _targets.filter(function(t) { return t.lastImprovement && t.lastImprovement > 0; });
    if (improved.length > 0) {
      var best = improved.reduce(function(a, b) { return (a.lastImprovement || 0) > (b.lastImprovement || 0) ? a : b; });
      html += '<div style="background:linear-gradient(135deg,rgba(48,209,88,0.12),rgba(0,122,255,0.08));border:1px solid rgba(48,209,88,0.2);border-radius:14px;padding:20px;margin-bottom:24px;">';
      html += '<div style="font-size:24px;margin-bottom:4px;">🌅</div>';
      html += '<div style="font-size:16px;font-weight:700;color:var(--text-primary);">' + improved.length + ' skill' + (improved.length !== 1 ? 's' : '') + ' improved</div>';
      html += '<div style="font-size:13px;color:var(--text-secondary);margin-top:4px;">Best: <strong>' + esc(best.name || best.targetPath || '') + '</strong> +' + ((best.lastImprovement || 0) * 100).toFixed(0) + '%</div>';
      html += '</div>';
    }

    // Target list
    html += '<div style="margin-bottom:24px;">';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">';
    html += '<h3 style="margin:0;font-size:15px;font-weight:700;">Evolution Targets</h3>';
    html += '<button id="aeRegisterNew" style="padding:6px 14px;border-radius:8px;border:1px solid var(--exec-blue);background:transparent;color:var(--exec-blue);font-size:12px;font-weight:600;cursor:pointer;">+ Register Target</button>';
    html += '</div>';

    if (_targets.length === 0) {
      html += '<div style="text-align:center;padding:40px;background:var(--bg-tertiary);border-radius:14px;">';
      html += '<div style="font-size:48px;margin-bottom:12px;">🧬</div>';
      html += '<div style="font-size:14px;font-weight:600;margin-bottom:8px;">No Evolution Targets</div>';
      html += '<div style="font-size:13px;color:var(--text-tertiary);">Register a skill or file to start autonomous improvement.</div>';
      html += '</div>';
    } else {
      _targets.forEach(function(t, idx) {
        var score = typeof t.score === 'number' ? (t.score * 100).toFixed(0) + '%' : 'N/A';
        var lastRun = t.lastRun ? new Date(t.lastRun).toLocaleString() : 'Never';
        var improvement = t.lastImprovement ? '+' + (t.lastImprovement * 100).toFixed(1) + '%' : '—';
        var barWidth = typeof t.score === 'number' ? Math.min(t.score * 100, 100) : 0;
        var barColor = barWidth > 70 ? 'var(--exec-green,#30D158)' : barWidth > 40 ? 'var(--exec-blue,#007AFF)' : 'var(--status-error,#FF453A)';

        html += '<div class="ae-target-card" data-idx="' + idx + '">';
        html += '<div style="display:flex;align-items:center;gap:12px;">';
        html += '<div style="flex:1;">';
        html += '<div style="font-size:14px;font-weight:600;color:var(--text-primary);">' + esc(t.name || t.targetPath || 'Target ' + (idx + 1)) + '</div>';
        html += '<div style="font-size:11px;color:var(--text-tertiary);margin-top:2px;">' + esc(t.targetPath || '') + '</div>';
        html += '</div>';
        html += '<div style="text-align:right;">';
        html += '<div style="font-size:18px;font-weight:700;color:var(--text-primary);">' + score + '</div>';
        html += '<div style="font-size:11px;color:' + (t.lastImprovement > 0 ? 'var(--exec-green)' : 'var(--text-tertiary)') + ';">' + improvement + '</div>';
        html += '</div>';
        html += '</div>';

        // Score bar
        html += '<div style="margin-top:8px;height:4px;background:var(--bg-tertiary);border-radius:2px;overflow:hidden;">';
        html += '<div style="width:' + barWidth + '%;height:100%;background:' + barColor + ';border-radius:2px;transition:width 0.3s;"></div>';
        html += '</div>';

        // History chart (simple CSS bars)
        if (t.history && t.history.length > 1) {
          html += '<div style="display:flex;align-items:flex-end;gap:2px;height:40px;margin-top:8px;">';
          var maxScore = Math.max.apply(null, t.history.map(function(h) { return h.score || 0; }));
          t.history.slice(-20).forEach(function(h) {
            var pct = maxScore > 0 ? ((h.score || 0) / maxScore * 100) : 0;
            html += '<div style="flex:1;background:rgba(0,122,255,0.3);border-radius:2px 2px 0 0;min-width:3px;height:' + Math.max(pct, 4) + '%;transition:height 0.2s;" title="Score: ' + ((h.score || 0) * 100).toFixed(0) + '%"></div>';
          });
          html += '</div>';
        }

        // Actions
        html += '<div style="display:flex;gap:8px;margin-top:10px;">';
        html += '<button class="ae-run-btn" data-idx="' + idx + '" style="padding:6px 12px;border:none;background:var(--exec-blue);color:#fff;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer;">▶ Run Now</button>';
        html += '<span style="flex:1;font-size:11px;color:var(--text-tertiary);line-height:28px;">Last: ' + esc(lastRun) + '</span>';
        html += '<button class="ae-remove-btn" data-idx="' + idx + '" style="padding:6px 12px;border:1px solid var(--status-error);background:transparent;color:var(--status-error);border-radius:6px;font-size:12px;cursor:pointer;">Remove</button>';
        html += '</div>';
        html += '</div>';
      });
    }
    html += '</div>';

    body.innerHTML = html;
    bindActions(body);
  }

  function bindActions(body) {
    // Register new target
    var regBtn = document.getElementById('aeRegisterNew');
    if (regBtn) {
      regBtn.addEventListener('click', function() {
        var targetPath = prompt('Enter file path to evolve (relative to workspace):');
        if (!targetPath) return;
        var apiBase = window.OC_API_URL || window.location.origin;
        (window.skFetch || fetch)(apiBase + '/api/autoevolve/targets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetPath: targetPath })
        })
        .then(function(r) { return r.json(); })
        .then(function(data) {
          if (data.ok || data.id) {
            showToast('✅ Target registered');
            loadTargets();
          } else {
            showToast('⚠️ ' + (data.error || 'Registration failed'));
          }
        })
        .catch(function(err) { showToast('⚠️ Error: ' + err.message); });
      });
    }

    // Run now buttons
    body.querySelectorAll('.ae-run-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var idx = parseInt(btn.dataset.idx);
        var target = _targets[idx];
        if (!target) return;
        btn.disabled = true;
        btn.textContent = '🔄 Running...';
        var apiBase = window.OC_API_URL || window.location.origin;
        (window.skFetch || fetch)(apiBase + '/api/autoevolve/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetId: target.id || target.targetPath })
        })
        .then(function(r) { return r.json(); })
        .then(function(data) {
          showToast(data.ok ? '✅ Evolution complete' : '⚠️ ' + (data.error || 'Run failed'));
          loadTargets();
        })
        .catch(function(err) {
          showToast('⚠️ Error: ' + err.message);
          btn.disabled = false;
          btn.textContent = '▶ Run Now';
        });
      });
    });

    // Remove buttons
    body.querySelectorAll('.ae-remove-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var idx = parseInt(btn.dataset.idx);
        var target = _targets[idx];
        if (!target || !confirm('Remove target: ' + (target.name || target.targetPath) + '?')) return;
        var apiBase = window.OC_API_URL || window.location.origin;
        (window.skFetch || fetch)(apiBase + '/api/autoevolve/targets/' + encodeURIComponent(target.id || target.targetPath), {
          method: 'DELETE'
        })
        .then(function() {
          showToast('🗑️ Target removed');
          loadTargets();
        })
        .catch(function(err) { showToast('⚠️ Error: ' + err.message); });
      });
    });
  }

  window.openAutoEvolveDashboard = open;
  window.closeAutoEvolveDashboard = close;
  window.AutoEvolveDashboard = { open: open, close: close };
  console.log('[AutoEvolveDashboard] Loaded ✓');
})();
