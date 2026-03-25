/* ═══════════════════════════════════════════════
   SpawnKit Executive — Active Missions (v1.76.2)
   Full-screen brainstorm-style overlay
   ═══════════════════════════════════════════════ */
(function() {
    'use strict';
    var E = window.Exec || {};
    var esc = E.esc || function(s) { return String(s).replace(/[&<>\"']/g, function(m) { return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":"&#39;"}[m]; }); };

    /* ── State ──────────────────────────────────── */
    var _missions = JSON.parse(localStorage.getItem('spawnkit-missions') || '[]') || [];
    var _selectedMission = null;

    function isDemoMode() {
        return localStorage.getItem('spawnkit-demo-mode') === 'true' ||
               new URLSearchParams(location.search).has('demo') ||
               window.SK_DEMO_MODE || window.__skDemoMode;
    }

    /* ── Demo Data ──────────────────────────────── */
    function getDemoMissions() {
        var stored = localStorage.getItem('spawnkit-missions');
        if (stored) return JSON.parse(stored);
        var missions = [
            {
                id: 'mis-001', title: 'QA Sprint: Landing Page Redesign',
                status: 'active', progress: 65, agents: ['forge', 'sentinel'],
                startedAt: new Date(Date.now() - 12 * 60000).toISOString(),
                todos: [
                    { text: 'Run test suite on all pages', done: true },
                    { text: 'Fix navigation accessibility', done: true },
                    { text: 'Browser compatibility check', done: false },
                    { text: 'Performance audit (Lighthouse)', done: false }
                ],
                chat: [
                    { agent: 'forge', text: 'Test suite passing — 94% coverage.', time: '12m ago' },
                    { agent: 'sentinel', text: 'Found 2 accessibility issues. Patching now.', time: '8m ago' },
                    { agent: 'forge', text: 'Nav fix deployed. Waiting for QA sign-off.', time: '3m ago' }
                ],
                files: [
                    { name: 'qa-report.md', size: '4.2 KB' },
                    { name: 'test-results.json', size: '12 KB' },
                    { name: 'accessibility-audit.md', size: '2.1 KB' }
                ]
            },
            {
                id: 'mis-002', title: 'Revenue Dashboard Analytics',
                status: 'queued', progress: 0, agents: ['hunter', 'atlas'],
                startedAt: null,
                todos: [
                    { text: 'Define KPI metrics', done: false },
                    { text: 'Build data pipeline', done: false },
                    { text: 'Create visualization components', done: false }
                ],
                chat: [],
                files: [{ name: 'dashboard-spec.md', size: '1.8 KB' }]
            },
            {
                id: 'mis-003', title: 'Deploy v1.75 to production',
                status: 'completed', progress: 100, agents: ['forge', 'sentinel'],
                startedAt: new Date(Date.now() - 2 * 3600000).toISOString(),
                completedAt: new Date(Date.now() - 90 * 60000).toISOString(),
                todos: [
                    { text: 'Run test suite', done: true },
                    { text: 'Build production bundle', done: true },
                    { text: 'Deploy to Hetzner', done: true },
                    { text: 'Verify health check', done: true }
                ],
                chat: [
                    { agent: 'forge', text: 'Build complete. Deploying now.', time: '2h ago' },
                    { agent: 'sentinel', text: 'Health check passed. All green.', time: '1.5h ago' }
                ],
                files: [
                    { name: 'deploy-log.md', size: '3.5 KB' },
                    { name: 'health-report.json', size: '1.2 KB' }
                ]
            }
        ];
        localStorage.setItem('spawnkit-missions', JSON.stringify(missions));
        return missions;
    }

    /* ── Create Overlay DOM ─────────────────────── */
    function createOverlay() {
        if (document.getElementById('activeMissionsOverlay')) return;

        var overlay = document.createElement('div');
        overlay.id = 'activeMissionsOverlay';
        overlay.className = 'meeting-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', 'Active Missions');
        overlay.innerHTML =
            '<div class="meeting-backdrop" id="amBackdrop"></div>' +
            '<div class="meeting-panel">' +
                '<div class="meeting-header" style="padding:16px 24px;border-bottom:1px solid var(--border-subtle);display:flex;align-items:center;gap:12px;">' +
                    '<button id="amClose" aria-label="Close" style="background:var(--bg-tertiary);border:1px solid var(--border-subtle);border-radius:8px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:14px;color:var(--text-secondary);">←</button>' +
                    '<div style="flex:1;font-size:18px;font-weight:700;color:var(--text-primary);">' +
                        '<span aria-hidden="true">🎯</span> Active Missions' +
                    '</div>' +
                '</div>' +
                '<div id="amContent" style="flex:1;overflow-y:auto;padding:24px;max-width:900px;margin:0 auto;width:100%;">' +
                '</div>' +
            '</div>';
        document.body.appendChild(overlay);

        var amBackdropEl = document.getElementById('amBackdrop');
        var amCloseEl = document.getElementById('amClose');
        if (amBackdropEl) amBackdropEl.addEventListener('click', close);
        if (amCloseEl) amCloseEl.addEventListener('click', function() {
            if (_selectedMission) {
                _selectedMission = null;
                renderList();
            } else {
                close();
            }
        });
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && overlay.classList.contains('open')) {
                if (_selectedMission) { _selectedMission = null; renderList(); }
                else close();
            }
        });
        console.log('[ActiveMissions] Overlay created');
    }

    /* ── Open / Close ───────────────────────────── */
    function open() {
        createOverlay();
        if (typeof window.closeAllPanels === 'function') window.closeAllPanels();
        var overlay = document.getElementById('activeMissionsOverlay');
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        _selectedMission = null;
        _missions = isDemoMode() ? getDemoMissions() : (_missions || []);
        renderList();
        console.log('[ActiveMissions] Opened with', _missions.length, 'missions');
    }

    function close() {
        var overlay = document.getElementById('activeMissionsOverlay');
        if (overlay) overlay.classList.remove('open');
        document.body.style.overflow = '';
        _selectedMission = null;
        console.log('[ActiveMissions] Closed');
    }

    /* ── Render: Mission List ───────────────────── */
    function renderList() {
        var el = document.getElementById('amContent');
        if (!el) return;

        var active = _missions.filter(function(m) { return m.status === 'active'; });
        var queued = _missions.filter(function(m) { return m.status === 'queued'; });
        var completed = _missions.filter(function(m) { return m.status === 'completed'; });

        var html = '';

        // Active missions
        if (active.length > 0) {
            html += '<div style="margin-bottom:24px;">';
            html += '<div style="font-size:13px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">🔴 Active (' + active.length + ')</div>';
            active.forEach(function(m) { html += renderMissionCard(m); });
            html += '</div>';
        }

        // Queued missions
        if (queued.length > 0) {
            html += '<div style="margin-bottom:24px;">';
            html += '<div style="font-size:13px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">⏳ Queued (' + queued.length + ')</div>';
            queued.forEach(function(m) { html += renderMissionCard(m); });
            html += '</div>';
        }

        // Completed
        if (completed.length > 0) {
            html += '<div style="margin-bottom:24px;">';
            html += '<div style="font-size:13px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">✅ Completed Today (' + completed.length + ')</div>';
            completed.forEach(function(m) { html += renderMissionCard(m); });
            html += '</div>';
        }

        if (_missions.length === 0) {
            html = '<div style="text-align:center;padding:60px 20px;">' +
                '<div style="font-size:48px;margin-bottom:16px;">🎯</div>' +
                '<div style="font-size:16px;font-weight:600;color:var(--text-primary);margin-bottom:8px;">No Missions Yet</div>' +
                '<div style="font-size:13px;color:var(--text-tertiary);line-height:1.6;">Missions are created from your task list or chat.<br>Ask your CEO agent to start one.</div>' +
                '</div>';
        }

        el.innerHTML = html;

        // Bind click handlers
        el.querySelectorAll('[data-mission-id]').forEach(function(card) {
            card.addEventListener('click', function() {
                _selectedMission = card.dataset.missionId;
                renderDetail(_selectedMission);
            });
        });
    }

    function renderMissionCard(m) {
        var agentNames = (m.agents || []).map(function(id) {
            var agents = (window.Exec && Array.isArray(window.Exec.AGENTS)) ? window.Exec.AGENTS : [];
            var agent = agents.find(function(a) { return a.id === id; });
            return agent ? agent.name : id;
        }).join(', ');

        var statusColor = m.status === 'active' ? 'var(--exec-blue,#007AFF)' :
                          m.status === 'queued' ? 'var(--text-tertiary,#AEAEB2)' :
                          'var(--exec-green,#30D158)';

        var progressBar = m.status !== 'completed' && m.progress > 0
            ? '<div style="margin-top:8px;height:4px;background:var(--bg-tertiary,#F2F2F7);border-radius:2px;overflow:hidden;">' +
              '<div style="width:' + m.progress + '%;height:100%;background:' + statusColor + ';border-radius:2px;transition:width 0.3s;"></div></div>'
            : '';

        var timeStr = '';
        if (m.status === 'active' && m.startedAt) {
            var mins = Math.floor((Date.now() - new Date(m.startedAt).getTime()) / 60000);
            timeStr = mins + 'm ago';
        } else if (m.completedAt) {
            var hrs = Math.floor((Date.now() - new Date(m.completedAt).getTime()) / 3600000);
            timeStr = hrs > 0 ? hrs + 'h ago' : Math.floor((Date.now() - new Date(m.completedAt).getTime()) / 60000) + 'm ago';
        }

        return '<div data-mission-id="' + m.id + '" style="background:var(--bg-primary,#FFFFFF);border:1px solid var(--border-subtle,#F2F2F7);border-radius:14px;padding:16px;margin-bottom:10px;cursor:pointer;transition:all 0.15s;' +
            (m.status === 'completed' ? 'opacity:0.7;' : '') + '" onmouseover="this.style.borderColor=\'var(--exec-blue,#007AFF)\';this.style.transform=\'translateY(-1px)\'" onmouseout="this.style.borderColor=\'var(--border-subtle,#F2F2F7)\';this.style.transform=\'none\'">' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:4px;">' +
                '<span style="font-size:14px;font-weight:700;color:var(--text-primary);flex:1;">' + esc(m.title) + '</span>' +
                '<span style="font-size:12px;font-weight:600;color:' + statusColor + ';">' +
                    (m.status === 'active' ? m.progress + '%' : m.status === 'queued' ? 'Queued' : '✓ Done') +
                '</span>' +
            '</div>' +
            '<div style="font-size:12px;color:var(--text-tertiary);display:flex;gap:8px;align-items:center;">' +
                '<span>' + esc(agentNames || 'Unassigned') + '</span>' +
                (timeStr ? '<span>•</span><span>' + timeStr + '</span>' : '') +
                (m.files && m.files.length > 0 ? '<span>•</span><span>📄 ' + m.files.length + ' files</span>' : '') +
            '</div>' +
            progressBar +
        '</div>';
    }

    /* ── Exports ────────────────────────────────── */
    window.ActiveMissions = { open: open, close: close };
    window.openActiveMissions = open;
    console.log('[ActiveMissions] Module loaded');
})();
    /* ── Render: Mission Detail ─────────────────── */
    function renderDetail(missionId) {
        var el = document.getElementById('amContent');
        if (!el) return;

        if (!Array.isArray(_missions)) _missions = [];
        var m = _missions.find(function(mi) { return mi.id === missionId; });
        if (!m) { renderList(); return; }

        var todosHtml = (m.todos || []).map(function(t, i) {
            return '<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border-subtle,#F2F2F7);">' +
                '<span style="font-size:16px;cursor:pointer;" data-todo-idx="' + i + '">' + (t.done ? '✅' : '⬜') + '</span>' +
                '<span style="font-size:14px;color:var(--text-primary);' + (t.done ? 'text-decoration:line-through;opacity:0.5;' : '') + '">' + esc(t.text) + '</span>' +
            '</div>';
        }).join('');

        var agentsHtml = (m.agents || []).map(function(id) {
            var agents = (window.Exec && Array.isArray(window.Exec.AGENTS)) ? window.Exec.AGENTS : [];
            var agent = agents.find(function(a) { return a.id === id; });
            var name = agent ? agent.name : id;
            var role = agent ? agent.role : '';
            var avatar = agent ? agent.avatar : '#avatar-ceo';
            return '<div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:var(--bg-secondary,#F9F9F9);border-radius:10px;">' +
                '<div style="width:32px;height:32px;border-radius:50%;overflow:hidden;background:var(--bg-tertiary);"><svg viewBox="0 0 48 48" style="width:100%;height:100%;"><use href="' + avatar + '"/></svg></div>' +
                '<div><div style="font-size:13px;font-weight:600;color:var(--text-primary);">' + esc(name) + '</div>' +
                '<div style="font-size:11px;color:var(--text-tertiary);">' + esc(role) + ' • 🟢 Active</div></div>' +
            '</div>';
        }).join('');

        var chatHtml = (m.chat || []).map(function(msg) {
            var agents = (window.Exec && Array.isArray(window.Exec.AGENTS)) ? window.Exec.AGENTS : [];
            var agent = agents.find(function(a) { return a.id === msg.agent; });
            var name = agent ? agent.name : msg.agent;
            return '<div style="margin-bottom:12px;">' +
                '<div style="font-size:11px;color:var(--text-tertiary);margin-bottom:2px;">' + esc(name) + ' • ' + msg.time + '</div>' +
                '<div class="markdown-body" style="font-size:13px;color:var(--text-primary);line-height:1.5;padding:8px 12px;background:var(--bg-secondary,#F9F9F9);border-radius:10px;">' + (window.MarkdownRenderer ? window.MarkdownRenderer.render(msg.text) : esc(msg.text)) + '</div>' +
            '</div>';
        }).join('');

        var filesHtml = (m.files || []).map(function(f) {
            return '<div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--bg-secondary,#F9F9F9);border-radius:8px;margin-bottom:6px;">' +
                '<span style="font-size:14px;">📄</span>' +
                '<span style="font-size:13px;color:var(--text-primary);flex:1;">' + esc(f.name) + '</span>' +
                '<span style="font-size:11px;color:var(--text-tertiary);">' + esc(f.size) + '</span>' +
            '</div>';
        }).join('');

        var statusBadge = m.status === 'active'
            ? '<span style="padding:4px 12px;border-radius:20px;background:rgba(0,122,255,0.1);color:var(--exec-blue);font-size:12px;font-weight:600;">🟢 Active</span>'
            : m.status === 'queued'
            ? '<span style="padding:4px 12px;border-radius:20px;background:rgba(174,174,178,0.1);color:var(--text-tertiary);font-size:12px;font-weight:600;">⏳ Queued</span>'
            : '<span style="padding:4px 12px;border-radius:20px;background:rgba(48,209,88,0.1);color:var(--exec-green,#30D158);font-size:12px;font-weight:600;">✅ Completed</span>';

        var html = '<div style="margin-bottom:20px;display:flex;align-items:center;gap:12px;">' +
            '<h2 style="margin:0;font-size:20px;font-weight:700;color:var(--text-primary);flex:1;">' + esc(m.title) + '</h2>' +
            statusBadge +
        '</div>';

        // Progress bar for active
        if (m.status === 'active') {
            html += '<div style="margin-bottom:24px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
                '<span style="font-size:12px;font-weight:600;color:var(--text-secondary);">Progress</span>' +
                '<span style="font-size:12px;font-weight:700;color:var(--exec-blue);">' + m.progress + '%</span>' +
                '</div>' +
                '<div style="height:6px;background:var(--bg-tertiary);border-radius:3px;overflow:hidden;">' +
                '<div style="width:' + m.progress + '%;height:100%;background:var(--exec-blue);border-radius:3px;transition:width 0.5s;"></div>' +
                '</div></div>';
        }

        // Sections in a grid
        html += '<div style="display:grid;grid-template-columns:1fr;gap:20px;">';

        // TODOs
        if (todosHtml) {
            html += '<div style="background:var(--bg-primary);border:1px solid var(--border-subtle);border-radius:14px;padding:16px;">' +
                '<div style="font-size:13px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">📝 Live TODO</div>' +
                todosHtml + '</div>';
        }

        // Agents
        if (agentsHtml) {
            html += '<div style="background:var(--bg-primary);border:1px solid var(--border-subtle);border-radius:14px;padding:16px;">' +
                '<div style="font-size:13px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">🤖 Active Agents</div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' + agentsHtml + '</div></div>';
        }

        // Chat
        if (chatHtml) {
            html += '<div style="background:var(--bg-primary);border:1px solid var(--border-subtle);border-radius:14px;padding:16px;">' +
                '<div style="font-size:13px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">💬 Mission Chat</div>' +
                chatHtml + '</div>';
        }

        // Files
        if (filesHtml) {
            html += '<div style="background:var(--bg-primary);border:1px solid var(--border-subtle);border-radius:14px;padding:16px;">' +
                '<div style="font-size:13px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">📁 Files</div>' +
                filesHtml + '</div>';
        }

        html += '</div>'; // close grid

        el.innerHTML = html;

        // Bind todo toggles
        el.querySelectorAll('[data-todo-idx]').forEach(function(toggle) {
            toggle.addEventListener('click', function() {
                var idx = parseInt(toggle.dataset.todoIdx);
                if (m.todos[idx]) {
                    m.todos[idx].done = !m.todos[idx].done;
                    // Recalculate progress
                    var doneCount = m.todos.filter(function(t) { return t.done; }).length;
                    m.progress = Math.round(doneCount / m.todos.length * 100);
                    if (m.progress === 100 && m.status === 'active') {
                        m.status = 'completed';
                        m.completedAt = new Date().toISOString();
                    }
                    localStorage.setItem('spawnkit-missions', JSON.stringify(_missions));
                    renderDetail(missionId);
                }
            });
        });
    }
