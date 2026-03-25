/**
 * SkillManager — Unified skill management page
 * Tabs: Installed | Marketplace | Create
 * @module SkillManager
 * @version 1.81.8
 */
(function () {
  'use strict';

  console.log('[SkillManager] Loading...');

  var esc = (window.Exec && window.Exec.esc) || function(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  };
  var showToast = (window.Exec && window.Exec.showToast) || function() {};

  var _overlay = null;
  var _currentTab = 'installed';
  var _skills = [];
  var _agents = [];

  function ensureOverlay() {
    if (_overlay) return;
    _overlay = document.createElement('div');
    _overlay.id = 'skillManagerOverlay';
    _overlay.className = 'meeting-overlay';
    _overlay.setAttribute('role', 'dialog');
    _overlay.setAttribute('aria-modal', 'true');
    _overlay.innerHTML =
      '<div class="meeting-backdrop" id="smBackdrop"></div>' +
      '<div class="meeting-panel">' +
        '<div style="display:flex;align-items:center;gap:12px;padding:16px 24px;border-bottom:1px solid var(--border-subtle);">' +
          '<button id="smClose" style="background:var(--bg-tertiary);border:1px solid var(--border-subtle);border-radius:8px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:14px;color:var(--text-secondary);">←</button>' +
          '<div style="flex:1;font-size:18px;font-weight:700;">⚡ Skill Manager</div>' +
        '</div>' +
        '<div id="smTabs" style="padding:0 24px;border-bottom:1px solid var(--border-subtle);"></div>' +
        '<div id="smBody" style="flex:1;overflow-y:auto;padding:24px;max-width:900px;margin:0 auto;width:100%;"></div>' +
      '</div>';
    document.body.appendChild(_overlay);

    var _smBackdrop = document.getElementById('smBackdrop'); if (_smBackdrop) _smBackdrop.addEventListener('click', close);
    var _smClose = document.getElementById('smClose'); if (_smClose) _smClose.addEventListener('click', close);
  }

  function open() {
    ensureOverlay();
    if (typeof window.closeAllPanels === 'function') window.closeAllPanels();
    _overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    _currentTab = 'installed';
    loadData();
    console.log('[SkillManager] Opened');
  }

  function close() {
    if (_overlay) _overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  function loadData() {
    renderTabs();
    var body = document.getElementById('smBody');
    body.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-tertiary);">Loading...</div>';

    var apiBase = window.OC_API_URL || window.location.origin;
    Promise.all([
      (window.skFetch || fetch)(apiBase + '/api/skills').then(function(r) { return r.json(); }).catch(function() { return []; }),
      (window.skFetch || fetch)(apiBase + '/api/oc/agents').then(function(r) { return r.json(); }).catch(function() { return []; })
    ]).then(function(results) {
      _skills = Array.isArray(results[0]) ? results[0] : (results[0].skills || results[0].installed || []);
      _agents = Array.isArray(results[1]) ? results[1] : (results[1].agents || []);
      renderTabContent();
    });
  }

  function renderTabs() {
    var tabsEl = document.getElementById('smTabs');
    if (!tabsEl) return;
    var tabs = [
      { id: 'installed', label: '📦 Installed' },
      { id: 'marketplace', label: '🏪 Marketplace' },
      { id: 'create', label: '🔨 Create' }
    ];
    tabsEl.innerHTML = '<div class="adp-tab-bar">' +
      tabs.map(function(t) {
        return '<button class="adp-tab' + (_currentTab === t.id ? ' adp-tab--active' : '') + '" data-tab="' + t.id + '">' + t.label + '</button>';
      }).join('') +
    '</div>';
    tabsEl.querySelectorAll('.adp-tab').forEach(function(btn) {
      btn.addEventListener('click', function() {
        _currentTab = btn.dataset.tab;
        renderTabs();
        renderTabContent();
      });
    });
  }

  function renderTabContent() {
    var body = document.getElementById('smBody');
    if (!body) return;

    switch (_currentTab) {
      case 'installed': renderInstalledTab(body); break;
      case 'marketplace': renderMarketplaceTab(body); break;
      case 'create': renderCreateTab(body); break;
    }
  }

  function renderInstalledTab(body) {
    if (_skills.length === 0) {
      body.innerHTML = '<div style="text-align:center;padding:40px;"><div style="font-size:48px;margin-bottom:12px;">⚡</div><div style="color:var(--text-tertiary);">No skills installed yet</div></div>';
      return;
    }

    var html = '<div style="display:flex;flex-direction:column;gap:12px;">';
    _skills.forEach(function(sk) {
      var agentNames = (sk.agents || []).map(function(id) {
        var agent = _agents.find(function(a) { return a.id === id; });
        return agent ? agent.name || id : id;
      });

      html += '<div class="sm-skill-card" data-skill="' + esc(sk.name) + '">';
      html += '<div style="display:flex;align-items:center;gap:12px;">';
      html += '<div style="font-size:24px;">⚡</div>';
      html += '<div style="flex:1;">';
      html += '<div style="font-size:14px;font-weight:600;color:var(--text-primary);">' + esc(sk.name) + '</div>';
      html += '<div style="font-size:12px;color:var(--text-tertiary);margin-top:2px;">' + esc(sk.description || 'No description') + '</div>';
      if (agentNames.length > 0) {
        html += '<div style="font-size:11px;color:var(--exec-blue);margin-top:4px;">Assigned to: ' + esc(agentNames.join(', ')) + '</div>';
      }
      html += '</div>';
      html += '<div style="display:flex;gap:6px;">';
      _agents.forEach(function(ag) {
        var assigned = (sk.agents || []).includes(ag.id);
        html += '<button class="sm-assign-btn' + (assigned ? ' sm-assign-btn--active' : '') + '" data-skill="' + esc(sk.name) + '" data-agent="' + esc(ag.id) + '" title="' + (assigned ? 'Remove from ' : 'Assign to ') + esc(ag.name || ag.id) + '">';
        html += esc((ag.name || ag.id).charAt(0));
        html += '</button>';
      });
      html += '</div></div></div>';
    });
    html += '</div>';
    body.innerHTML = html;

    // Bind assignment buttons
    body.querySelectorAll('.sm-assign-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var skillName = btn.dataset.skill;
        var agentId = btn.dataset.agent;
        var isAssigned = btn.classList.contains('sm-assign-btn--active');
        var method = isAssigned ? 'DELETE' : 'POST';
        var apiBase = window.OC_API_URL || window.location.origin;
        (window.skFetch || fetch)(apiBase + '/api/skills/assign', {
          method: method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ skill: skillName, agent: agentId })
        })
        .then(function() {
          showToast((isAssigned ? '🗑️ Removed ' : '✅ Assigned ') + skillName + (isAssigned ? ' from ' : ' to ') + agentId);
          loadData();
        })
        .catch(function(err) { showToast('⚠️ Error: ' + err.message); });
      });
    });
  }

  function renderMarketplaceTab(body) {
    if (typeof window.openMarketplace === 'function') {
      body.innerHTML = '<div style="text-align:center;padding:40px;">' +
        '<div style="font-size:48px;margin-bottom:12px;">🏪</div>' +
        '<div style="font-size:16px;font-weight:600;margin-bottom:8px;">Skill Marketplace</div>' +
        '<div style="color:var(--text-tertiary);margin-bottom:16px;">Browse and install community skills</div>' +
        '<button id="smOpenMarketplace" style="padding:10px 24px;border:none;background:var(--exec-blue);color:#fff;border-radius:10px;font-weight:600;cursor:pointer;">Open Marketplace</button>' +
        '</div>';
      var _smMkt = document.getElementById('smOpenMarketplace'); if (_smMkt) _smMkt.addEventListener('click', function() {
        close();
        window.openMarketplace();
      });
    } else {
      body.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-tertiary);">Marketplace coming soon</div>';
    }
  }

  function renderCreateTab(body) {
    if (typeof window.SkillForge !== 'undefined' || document.querySelector('[data-module="skill-forge"]')) {
      body.innerHTML = '<div style="text-align:center;padding:40px;">' +
        '<div style="font-size:48px;margin-bottom:12px;">🔨</div>' +
        '<div style="font-size:16px;font-weight:600;margin-bottom:8px;">Create a Skill</div>' +
        '<div style="color:var(--text-tertiary);margin-bottom:16px;">Build custom skills for your agents</div>' +
        '<button id="smOpenForge" style="padding:10px 24px;border:none;background:var(--exec-blue);color:#fff;border-radius:10px;font-weight:600;cursor:pointer;">Open Skill Forge</button>' +
        '</div>';
      var forgeBtn = document.getElementById('smOpenForge');
      if (forgeBtn) forgeBtn.addEventListener('click', function() {
        close();
        if (typeof window.openSkillForge === 'function') window.openSkillForge();
      });
    } else {
      body.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-tertiary);">Skill creation tool coming soon</div>';
    }
  }

  window.openSkillManager = open;
  window.closeSkillManager = close;
  window.SkillManager = { open: open, close: close };
  console.log('[SkillManager] Loaded ✓');
})();
