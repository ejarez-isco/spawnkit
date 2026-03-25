/**
 * AgentDetailPage — Full agent detail view with tabs
 * Tabs: Chat | Skills | Memory | TODO | Activity
 * @module AgentDetailPage
 * @version 1.81.7
 */
(function () {
  'use strict';

  console.log('[AgentDetailPage] Loading...');

  var esc = (window.Exec && window.Exec.esc) || function(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  };

  var AVATAR_MAP = {
    'CEO': 'avatar-ceo', 'ApoMac': 'avatar-ceo', 'main': 'avatar-ceo',
    'Forge': 'avatar-forge', 'cto-forge': 'avatar-forge',
    'Atlas': 'avatar-atlas', 'coo-atlas': 'avatar-atlas',
    'Hunter': 'avatar-hunter', 'cro-hunter': 'avatar-hunter',
    'Echo': 'avatar-echo', 'cmo-echo': 'avatar-echo',
    'Sentinel': 'avatar-sentinel', 'sentinel': 'avatar-sentinel'
  };

  var _overlay = null;
  var _currentAgent = null;
  var _currentTab = 'chat';
  var _todoController = null;

  /* ── Create overlay DOM ─────────────────────── */
  function ensureOverlay() {
    if (_overlay) return;
    _overlay = document.createElement('div');
    _overlay.id = 'agentDetailPageOverlay';
    _overlay.className = 'meeting-overlay';
    _overlay.setAttribute('role', 'dialog');
    _overlay.setAttribute('aria-modal', 'true');
    _overlay.innerHTML =
      '<div class="meeting-backdrop" id="adpBackdrop"></div>' +
      '<div class="meeting-panel">' +
        '<div class="adp-header" id="adpHeader"></div>' +
        '<div class="adp-tabs" id="adpTabs"></div>' +
        '<div class="adp-body" id="adpBody"></div>' +
      '</div>';
    document.body.appendChild(_overlay);

    var _adpBackdrop = document.getElementById('adpBackdrop'); if (_adpBackdrop) _adpBackdrop.addEventListener('click', close);
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && _overlay && _overlay.classList.contains('open')) close();
    });
    console.log('[AgentDetailPage] Overlay created');
  }

  /* ── Open / Close ───────────────────────────── */
  function open(agentId) {
    ensureOverlay();
    if (typeof window.closeAllPanels === 'function') window.closeAllPanels();

    _currentAgent = resolveAgent(agentId);
    if (!_currentAgent) {
      console.warn('[AgentDetailPage] Agent not found:', agentId);
      return;
    }
    _currentTab = 'chat';

    renderHeader();
    renderTabs();
    renderTabContent();

    _overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    console.log('[AgentDetailPage] Opened:', agentId);
  }

  function close() {
    if (_overlay) _overlay.classList.remove('open');
    document.body.style.overflow = '';
    _currentAgent = null;
    _todoController = null;
    console.log('[AgentDetailPage] Closed');
  }

  function resolveAgent(agentId) {
    // Try OcStore agents
    if (window.OcStore && window.OcStore.agents) {
      var found = window.OcStore.agents.find(function(a) { return a.id === agentId; });
      if (found) return found;
    }
    // Try Exec.AGENTS
    if (window.Exec && window.Exec.AGENTS) {
      var found2 = Object.values(window.Exec.AGENTS).find(function(a) { return a.id === agentId; });
      if (found2) return found2;
    }
    // Fallback: construct from ID
    var nameMap = {
      'ceo': { name: 'ApoMac', role: 'CEO', color: '#FFD60A' },
      'main': { name: 'ApoMac', role: 'CEO', color: '#FFD60A' },
      'cto-forge': { name: 'Forge', role: 'CTO', color: '#FF6B35' },
      'forge': { name: 'Forge', role: 'CTO', color: '#FF6B35' },
      'coo-atlas': { name: 'Atlas', role: 'COO', color: '#5856D6' },
      'atlas': { name: 'Atlas', role: 'COO', color: '#5856D6' },
      'cro-hunter': { name: 'Hunter', role: 'CRO', color: '#34C759' },
      'hunter': { name: 'Hunter', role: 'CRO', color: '#34C759' },
      'cmo-echo': { name: 'Echo', role: 'CMO', color: '#007AFF' },
      'echo': { name: 'Echo', role: 'CMO', color: '#007AFF' },
      'sentinel': { name: 'Sentinel', role: 'QA', color: '#FF3B30' }
    };
    var mapped = nameMap[agentId] || { name: agentId, role: 'Agent', color: '#007AFF' };
    return { id: agentId, name: mapped.name, role: mapped.role, color: mapped.color, status: 'idle' };
  }

  /* ── Render: Header ─────────────────────────── */
  function renderHeader() {
    var header = document.getElementById('adpHeader');
    if (!header || !_currentAgent) return;
    var a = _currentAgent;
    var avatarId = AVATAR_MAP[a.name] || AVATAR_MAP[a.id] || null;
    var av;
    if (avatarId) {
      av = '<svg viewBox="0 0 48 48" style="width:56px;height:56px;"><use href="#' + avatarId + '"/></svg>';
    } else {
      av = '<div style="width:56px;height:56px;border-radius:50%;background:' + esc(a.color || '#007AFF') + '22;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:' + esc(a.color || '#007AFF') + '">' + esc((a.name || '?').charAt(0)) + '</div>';
    }
    var statusDot = a.status === 'active' ? '🟢' : a.status === 'idle' ? '🟡' : '⚪';

    header.innerHTML =
      '<div style="display:flex;align-items:center;gap:16px;padding:20px 24px;border-bottom:1px solid var(--border-subtle);">' +
        '<button id="adpClose" style="background:var(--bg-tertiary);border:1px solid var(--border-subtle);border-radius:8px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:14px;color:var(--text-secondary);">←</button>' +
        '<div style="flex-shrink:0;">' + av + '</div>' +
        '<div style="flex:1;">' +
          '<div style="font-size:20px;font-weight:700;color:var(--text-primary);">' + esc(a.name) + '</div>' +
          '<div style="font-size:13px;color:var(--text-tertiary);">' + esc(a.role || 'Agent') + ' ' + statusDot + ' ' + esc(a.model || '') + '</div>' +
        '</div>' +
      '</div>';

    var _adpClose = document.getElementById('adpClose'); if (_adpClose) _adpClose.addEventListener('click', close);
  }

  /* ── Render: Tabs ───────────────────────────── */
  function renderTabs() {
    var tabsEl = document.getElementById('adpTabs');
    if (!tabsEl) return;
    var tabs = [
      { id: 'chat', label: '💬 Chat' },
      { id: 'skills', label: '⚡ Skills' },
      { id: 'memory', label: '🧠 Memory' },
      { id: 'todo', label: '✅ TODO' },
      { id: 'activity', label: '📊 Activity' }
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

  /* ── Render: Tab Content ────────────────────── */
  function renderTabContent() {
    var body = document.getElementById('adpBody');
    if (!body || !_currentAgent) return;

    switch (_currentTab) {
      case 'chat': renderChatTab(body); break;
      case 'skills': renderSkillsTab(body); break;
      case 'memory': renderMemoryTab(body); break;
      case 'todo': renderTodoTab(body); break;
      case 'activity': renderActivityTab(body); break;
    }
  }

  /* ── Tab: Chat ──────────────────────────────── */
  function renderChatTab(body) {
    var histKey = 'spawnkit-chat-' + _currentAgent.id;
    var history = JSON.parse(localStorage.getItem(histKey) || '[]');

    var msgs = history.map(function(m) {
      if (m.role === 'user') {
        return '<div class="md-msg md-msg--user"><div class="md-msg-content">' + esc(m.text) + '</div></div>';
      }
      var rendered = window.MarkdownRenderer ? window.MarkdownRenderer.render(m.text) : esc(m.text);
      return '<div class="md-msg md-msg--ai"><div class="md-msg-content markdown-body">' + rendered + '</div></div>';
    }).join('');

    body.innerHTML =
      '<div style="flex:1;overflow-y:auto;padding:16px;" id="adpChatThread">' +
        (msgs || '<div style="text-align:center;padding:40px;color:var(--text-tertiary);">No chat history with ' + esc(_currentAgent.name) + '</div>') +
      '</div>' +
      '<div style="display:flex;gap:8px;padding:12px 16px;border-top:1px solid var(--border-subtle);">' +
        '<input type="text" id="adpChatInput" placeholder="Message ' + esc(_currentAgent.name) + '..." style="flex:1;padding:10px 14px;border:1px solid var(--border-medium);border-radius:10px;font-size:14px;font-family:inherit;background:var(--bg-primary);color:var(--text-primary);outline:none;" />' +
        '<button id="adpChatSend" style="padding:10px 20px;border:none;background:var(--exec-blue);color:#fff;border-radius:10px;font-weight:600;cursor:pointer;">Send</button>' +
      '</div>';

    var thread = document.getElementById('adpChatThread');
    if (thread) thread.scrollTop = thread.scrollHeight;

    var input = document.getElementById('adpChatInput');
    var sendBtn = document.getElementById('adpChatSend');
    function sendChat() {
      var text = input.value.trim();
      if (!text) return;
      history.push({ role: 'user', text: text, time: new Date().toISOString() });
      localStorage.setItem(histKey, JSON.stringify(history.slice(-50)));
      input.value = '';
      renderChatTab(body);

      // API call
      var apiBase = window.OC_API_URL || window.location.origin;
      var token = localStorage.getItem('spawnkit-api-token') || '';
      var headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = 'Bearer ' + token;
      (window.skFetch || fetch)(apiBase + '/api/oc/chat', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ message: text, agent: _currentAgent.id })
      })
      .then(function(r) { return r.json(); })
      .then(function(data) {
        if (data.reply || data.answer || data.response) {
          history.push({ role: 'ai', text: data.reply || data.answer || data.response, time: new Date().toISOString() });
          localStorage.setItem(histKey, JSON.stringify(history.slice(-50)));
          renderChatTab(body);
        }
      })
      .catch(function(err) {
        console.error('[AgentDetailPage] Chat error:', err);
        history.push({ role: 'ai', text: '⚠️ Error: ' + err.message, time: new Date().toISOString() });
        localStorage.setItem(histKey, JSON.stringify(history.slice(-50)));
        renderChatTab(body);
      });
    }
    if (sendBtn) sendBtn.addEventListener('click', sendChat);
    if (input) input.addEventListener('keydown', function(e) { if (e.key === 'Enter') sendChat(); });
  }

  /* ── Tab: Skills ────────────────────────────── */
  function renderSkillsTab(body) {
    body.innerHTML = '<div style="padding:16px;"><div style="text-align:center;color:var(--text-tertiary);padding:20px;">Loading skills...</div></div>';

    var apiBase = window.OC_API_URL || window.location.origin;
    (window.skFetch || fetch)(apiBase + '/api/skills')
      .then(function(r) { return r.json(); })
      .then(function(data) {
        var skills = Array.isArray(data) ? data : (data.skills || []);
        var agentSkills = skills.filter(function(s) {
          return s.agents && s.agents.includes(_currentAgent.id);
        });
        var otherSkills = skills.filter(function(s) {
          return !s.agents || !s.agents.includes(_currentAgent.id);
        });

        if (window.SkillBadge) {
          var html = '<div style="padding:16px;">';
          html += '<h3 style="margin:0 0 12px;font-size:14px;font-weight:700;">Assigned Skills</h3>';
          html += '<div id="adpAssignedSkills"></div>';
          html += '<h3 style="margin:20px 0 12px;font-size:14px;font-weight:700;color:var(--text-secondary);">Available Skills</h3>';
          html += '<div id="adpAvailableSkills"></div>';
          html += '</div>';
          body.innerHTML = html;

          window.SkillBadge.renderList(
            document.getElementById('adpAssignedSkills'),
            agentSkills.map(function(s) { return { name: s.name, installed: true, description: s.description }; }),
            { showAction: true, onAction: handleSkillAction }
          );
          window.SkillBadge.renderList(
            document.getElementById('adpAvailableSkills'),
            otherSkills.map(function(s) { return { name: s.name, installed: false, description: s.description }; }),
            { showAction: true, onAction: handleSkillAction }
          );
        } else {
          body.innerHTML = '<div style="padding:16px;">' +
            '<div style="color:var(--text-tertiary);">' + skills.length + ' skills available</div></div>';
        }
      })
      .catch(function(err) {
        body.innerHTML = '<div style="padding:16px;color:var(--text-tertiary);">Could not load skills: ' + esc(err.message) + '</div>';
      });
  }

  function handleSkillAction(skillName, action) {
    if (!_currentAgent) return;
    var apiBase = window.OC_API_URL || window.location.origin;
    var method = action === 'remove' ? 'DELETE' : 'POST';
    (window.skFetch || fetch)(apiBase + '/api/skills/assign', {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skill: skillName, agent: _currentAgent.id })
    })
    .then(function() {
      if (window.Exec && window.Exec.showToast) window.Exec.showToast((action === 'remove' ? '🗑️ Removed ' : '✅ Assigned ') + skillName);
      renderSkillsTab(document.getElementById('adpBody'));
    })
    .catch(function(err) {
      console.error('[AgentDetailPage] Skill action error:', err);
    });
  }

  /* ── Tab: Memory ────────────────────────────── */
  function renderMemoryTab(body) {
    body.innerHTML = '<div style="padding:16px;"><div style="text-align:center;color:var(--text-tertiary);padding:20px;">Loading memory...</div></div>';

    var apiBase = window.OC_API_URL || window.location.origin;
    (window.skFetch || fetch)(apiBase + '/api/oc/memory?agent=' + _currentAgent.id)
      .then(function(r) { return r.json(); })
      .then(function(data) {
        if (window.MemoryViewer) {
          body.innerHTML = '<div id="adpMemoryViewer" style="padding:16px;height:calc(100vh - 200px);"></div>';
          var files = [];
          if (data.longTerm) files.push({ name: 'MEMORY.md', content: data.longTerm.content, size: data.longTerm.size });
          if (data.daily) {
            data.daily.forEach(function(d) {
              files.push({ name: d.date || d.name, content: d.content || d.preview, size: d.size });
            });
          }
          window.MemoryViewer.create(document.getElementById('adpMemoryViewer'), {
            files: files,
            content: files[0] ? files[0].content : '',
            agentId: _currentAgent.id,
            onFileSelect: function(file) {
              // Load file content if not already loaded
            }
          });
        } else {
          var content = data.longTerm ? data.longTerm.content : 'No memory data';
          var rendered = window.MarkdownRenderer ? window.MarkdownRenderer.render(content) : esc(content);
          body.innerHTML = '<div class="markdown-body" style="padding:16px;">' + rendered + '</div>';
        }
      })
      .catch(function() {
        body.innerHTML = '<div style="padding:16px;color:var(--text-tertiary);">Memory not available. Connect to a live instance.</div>';
      });
  }

  /* ── Tab: TODO ──────────────────────────────── */
  function renderTodoTab(body) {
    body.innerHTML = '<div style="padding:16px;"><div style="text-align:center;color:var(--text-tertiary);padding:20px;">Loading TODO...</div></div>';

    // Try to load from API
    var apiBase = window.OC_API_URL || window.location.origin;
    (window.skFetch || fetch)(apiBase + '/api/oc/agents/' + _currentAgent.id + '/todo')
      .then(function(r) { return r.json(); })
      .then(function(data) {
        var items = Array.isArray(data) ? data : (data.items || data.todos || []);
        renderTodoItems(body, items);
      })
      .catch(function() {
        // Fallback: try localStorage
        var key = 'spawnkit-todo-' + _currentAgent.id;
        var items = JSON.parse(localStorage.getItem(key) || '[]');
        renderTodoItems(body, items);
      });
  }

  function renderTodoItems(body, items) {
    body.innerHTML = '<div style="padding:16px;"><h3 style="margin:0 0 12px;font-size:14px;font-weight:700;">📋 ' + esc(_currentAgent.name) + '\'s TODO</h3><div id="adpTodoContainer"></div></div>';

    if (window.TodoWidget) {
      _todoController = window.TodoWidget.create(
        document.getElementById('adpTodoContainer'),
        items,
        {
          editable: true,
          emptyText: 'No tasks for ' + _currentAgent.name,
          onChange: function(newItems) {
            localStorage.setItem('spawnkit-todo-' + _currentAgent.id, JSON.stringify(newItems));
          }
        }
      );
    } else {
      var container = document.getElementById('adpTodoContainer');
      if (items.length === 0) {
        container.innerHTML = '<div style="color:var(--text-tertiary);font-size:13px;">No TODO items</div>';
      } else {
        container.innerHTML = items.map(function(it) {
          return '<div style="padding:6px 0;border-bottom:1px solid var(--border-subtle);">' +
            (it.done ? '✅ ' : '⬜ ') + esc(it.text) + '</div>';
        }).join('');
      }
    }
  }

  /* ── Tab: Activity ──────────────────────────── */
  function renderActivityTab(body) {
    body.innerHTML = '<div style="padding:16px;"><div style="text-align:center;color:var(--text-tertiary);padding:20px;">Loading activity...</div></div>';

    var apiBase = window.OC_API_URL || window.location.origin;
    (window.skFetch || fetch)(apiBase + '/api/oc/sessions?agent=' + _currentAgent.id)
      .then(function(r) { return r.json(); })
      .then(function(data) {
        var sessions = Array.isArray(data) ? data : (data.sessions || data.subagents || []);
        if (sessions.length === 0) {
          body.innerHTML = '<div style="padding:16px;text-align:center;color:var(--text-tertiary);">No recent activity</div>';
          return;
        }
        var html = '<div style="padding:16px;"><h3 style="margin:0 0 12px;font-size:14px;font-weight:700;">📊 Recent Activity</h3>';
        sessions.slice(0, 20).forEach(function(s) {
          var statusIcon = s.status === 'active' ? '🔴' : s.status === 'completed' ? '✅' : '⏸️';
          var duration = s.durationMs ? Math.floor(s.durationMs / 60000) + 'm' : '';
          html += '<div style="display:flex;gap:10px;padding:10px;border-bottom:1px solid var(--border-subtle);align-items:center;">';
          html += '<span>' + statusIcon + '</span>';
          html += '<div style="flex:1;"><div style="font-size:13px;font-weight:500;color:var(--text-primary);">' + esc(s.label || s.name || s.id) + '</div>';
          html += '<div style="font-size:11px;color:var(--text-tertiary);">' + esc(s.task || '') + '</div></div>';
          html += '<span style="font-size:11px;color:var(--text-tertiary);">' + duration + '</span>';
          html += '</div>';
        });
        html += '</div>';
        body.innerHTML = html;
      })
      .catch(function() {
        body.innerHTML = '<div style="padding:16px;color:var(--text-tertiary);">Activity not available</div>';
      });
  }

  /* ── Export ──────────────────────────────────── */
  window.openAgentDetailPage = open;
  window.closeAgentDetailPage = close;
  window.AgentDetailPage = { open: open, close: close };
  console.log('[AgentDetailPage] Loaded ✓');
})();
