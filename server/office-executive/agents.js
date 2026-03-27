/**
 * SpawnKit Agent Management — Enhanced 4-Step Creation Wizard
 * @version 1.86.0
 * @description 4-step wizard: Name → Role → Model → Skills
 * Includes role-based skill recommendations and visual skill counter
 */
(function() {
    'use strict';
    console.log('[AgentWizard] Module loaded v1.86.0');

    var AGENT_ROLES = [
        { id: 'taskrunner', name: 'TaskRunner', desc: 'Executes tasks and workflows', emoji: '⚡' },
        { id: 'codebuilder', name: 'CodeBuilder', desc: 'Writes and reviews code', emoji: '🛠️' },
        { id: 'researcher', name: 'Researcher', desc: 'Gathers and analyzes information', emoji: '🔍' },
        { id: 'analyst', name: 'Analyst', desc: 'Data analysis and reporting', emoji: '📊' },
        { id: 'writer', name: 'Writer', desc: 'Content creation and copywriting', emoji: '✍️' },
        { id: 'designer', name: 'Designer', desc: 'UI/UX and visual design', emoji: '🎨' },
        { id: 'security', name: 'Security', desc: 'Auditing and vulnerability scanning', emoji: '🛡️' },
        { id: 'ops', name: 'Operations', desc: 'DevOps and infrastructure', emoji: '⚙️' },
        { id: 'support', name: 'Support', desc: 'Customer support and communication', emoji: '💬' },
        { id: 'custom', name: 'Custom', desc: 'Define a custom role', emoji: '🧩' }
    ];

    var AGENT_MODELS = [
        { id: 'claude-opus-4-6', name: 'Claude Opus 4.6', tier: 'Premium' },
        { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', tier: 'Recommended' },
        { id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5', tier: 'Fast' },
        { id: 'gpt-4o', name: 'GPT-4o', tier: 'Standard' },
        { id: 'gpt-4o-mini', name: 'GPT-4o Mini', tier: 'Budget' }
    ];

    var AGENT_SKILLS = [
        { id: 'systematic-debugging', name: 'Systematic Debugging', emoji: '🐛', desc: '4-phase root cause investigation' },
        { id: 'brainstorm', name: 'Brainstorm', emoji: '💡', desc: 'Design/architecture decisions before building' },
        { id: 'qa-tester', name: 'QA Tester', emoji: '🧪', desc: 'Max 5 features per session, 10 min each' },
        { id: 'deep-research', name: 'Deep Research', emoji: '🔬', desc: 'Multi-source research with citations' },
        { id: 'web-scraper', name: 'Web Scraper', emoji: '🕸️', desc: 'Extract structured data from websites' },
        { id: 'lightrag', name: 'LightRAG', emoji: '📚', desc: 'Lightweight retrieval-augmented generation' },
        { id: 'due-diligence', name: 'Due Diligence', emoji: '📋', desc: 'Thorough investigation and verification' },
        { id: 'code-review', name: 'Code Review', emoji: '👁️', desc: 'Two-stage spec + quality review' },
        { id: 'content-writer', name: 'Content Writer', emoji: '📝', desc: 'Blog posts, docs, and copy' },
        { id: 'data-analyst', name: 'Data Analyst', emoji: '📈', desc: 'Data processing and visualization' }
    ];

    var ROLE_SKILL_MAP = {
        'taskrunner': ['systematic-debugging', 'qa-tester'],
        'codebuilder': ['systematic-debugging', 'code-review', 'brainstorm'],
        'researcher': ['deep-research', 'web-scraper', 'lightrag'],
        'analyst': ['data-analyst', 'deep-research', 'due-diligence'],
        'writer': ['content-writer', 'brainstorm', 'deep-research'],
        'designer': ['brainstorm', 'qa-tester'],
        'security': ['systematic-debugging', 'due-diligence', 'code-review'],
        'ops': ['systematic-debugging', 'qa-tester'],
        'support': ['content-writer', 'deep-research'],
        'custom': []
    };

    var EMOJI_OPTIONS = ['🤖', '🦾', '🧠', '🚀', '⚡', '🔥', '🎯', '💎', '🦊', '🐙', '🌟', '🛸'];
    var MAX_SKILLS = 3;
    var wizardState = { step: 1, name: '', emoji: '🤖', role: '', model: '', skills: [] };

    /** Opens the Add Agent wizard overlay */
    function openAddAgentWizard() {
        console.log('[AgentWizard] Opening wizard');
        var overlay = document.getElementById('addAgentOverlay');
        if (!overlay) { console.warn('[AgentWizard] Overlay not found'); return; }
        wizardState = { step: 1, name: '', emoji: '🤖', role: '', model: '', skills: [] };
        overlay.style.removeProperty('display');
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        renderWizardStep();
    }

    /** Closes the Add Agent wizard overlay */
    function closeAddAgentWizard() {
        console.log('[AgentWizard] Closing wizard');
        var overlay = document.getElementById('addAgentOverlay');
        if (overlay) overlay.classList.remove('open');
        document.body.style.overflow = '';
    }

    /** Renders the current wizard step */
    function renderWizardStep() {
        var body = document.getElementById('addAgentBody');
        if (!body) return;
        console.log('[AgentWizard] Rendering step', wizardState.step);

        var html = '<div style="margin-bottom:20px;display:flex;gap:8px;justify-content:center;">';
        var stepLabels = ['Identity', 'Role', 'Model', 'Skills'];
        for (var i = 1; i <= 4; i++) {
            var active = i === wizardState.step;
            var done = i < wizardState.step;
            var color = active ? '#6366f1' : done ? '#22c55e' : '#374151';
            var textColor = (active || done) ? '#fff' : '#9ca3af';
            html += '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">';
            html += '<div style="width:32px;height:32px;border-radius:50%;background:' + color + ';display:flex;align-items:center;justify-content:center;color:' + textColor + ';font-size:14px;font-weight:600;">' + (done ? '✓' : i) + '</div>';
            html += '<span style="font-size:11px;color:' + textColor + ';">' + stepLabels[i-1] + '</span>';
            html += '</div>';
            if (i < 4) html += '<div style="flex:1;height:2px;background:' + (done ? '#22c55e' : '#374151') + ';margin-top:16px;"></div>';
        }
        html += '</div>';

        if (wizardState.step === 1) html += renderStep1();
        else if (wizardState.step === 2) html += renderStep2();
        else if (wizardState.step === 3) html += renderStep3();
        else if (wizardState.step === 4) html += renderStep4();

        body.innerHTML = html;
        bindStepEvents();
    }

    function renderStep1() {
        var html = '<h3 style="margin:0 0 16px;color:#e5e7eb;font-size:18px;">Name & Identity</h3>';
        html += '<label style="display:block;margin-bottom:8px;color:#9ca3af;font-size:13px;">Agent Name</label>';
        html += '<input id="wizardName" type="text" value="' + (wizardState.name || '') + '" placeholder="e.g. Sentinel, Forge, Atlas..." style="width:100%;padding:10px 14px;background:#1a1d2e;border:1px solid #374151;border-radius:8px;color:#e5e7eb;font-size:15px;outline:none;box-sizing:border-box;" />';
        html += '<label style="display:block;margin:16px 0 8px;color:#9ca3af;font-size:13px;">Choose Emoji</label>';
        html += '<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;">';
        for (var i = 0; i < EMOJI_OPTIONS.length; i++) {
            var sel = wizardState.emoji === EMOJI_OPTIONS[i];
            html += '<div class="emoji-pick" data-emoji="' + EMOJI_OPTIONS[i] + '" style="text-align:center;font-size:24px;padding:10px;border-radius:10px;cursor:pointer;border:2px solid ' + (sel ? '#6366f1' : '#374151') + ';background:' + (sel ? 'rgba(99,102,241,0.15)' : '#1a1d2e') + ';">' + EMOJI_OPTIONS[i] + '</div>';
        }
        html += '</div>';
        html += '<div style="display:flex;justify-content:flex-end;margin-top:20px;">';
        html += '<button id="wizardNext1" style="padding:10px 28px;background:#6366f1;color:#fff;border:none;border-radius:8px;font-size:14px;cursor:pointer;font-weight:600;">Next →</button>';
        html += '</div>';
        return html;
    }

    function renderStep2() {
        var html = '<h3 style="margin:0 0 16px;color:#e5e7eb;font-size:18px;">Select Role</h3>';
        html += '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">';
        for (var i = 0; i < AGENT_ROLES.length; i++) {
            var r = AGENT_ROLES[i]; var sel = wizardState.role === r.id;
            html += '<div class="role-pick" data-role="' + r.id + '" style="padding:14px;border-radius:10px;cursor:pointer;border:2px solid ' + (sel ? '#6366f1' : '#374151') + ';background:' + (sel ? 'rgba(99,102,241,0.15)' : '#1a1d2e') + ';">';
            html += '<div style="font-size:22px;margin-bottom:4px;">' + r.emoji + '</div>';
            html += '<div style="color:#e5e7eb;font-weight:600;font-size:14px;">' + r.name + '</div>';
            html += '<div style="color:#9ca3af;font-size:12px;">' + r.desc + '</div></div>';
        }
        html += '</div>';
        html += '<div style="display:flex;justify-content:space-between;margin-top:20px;">';
        html += '<button id="wizardBack2" style="padding:10px 24px;background:#374151;color:#e5e7eb;border:none;border-radius:8px;font-size:14px;cursor:pointer;">← Back</button>';
        html += '<button id="wizardNext2" style="padding:10px 28px;background:#6366f1;color:#fff;border:none;border-radius:8px;font-size:14px;cursor:pointer;font-weight:600;">Next →</button>';
        html += '</div>';
        return html;
    }

    function renderStep3() {
        var html = '<h3 style="margin:0 0 16px;color:#e5e7eb;font-size:18px;">Choose Model</h3>';
        for (var i = 0; i < AGENT_MODELS.length; i++) {
            var m = AGENT_MODELS[i]; var sel = wizardState.model === m.id;
            var tierColor = m.tier === 'Premium' ? '#f59e0b' : m.tier === 'Recommended' ? '#22c55e' : m.tier === 'Fast' ? '#3b82f6' : '#9ca3af';
            html += '<div class="model-pick" data-model="' + m.id + '" style="display:flex;align-items:center;justify-content:space-between;padding:14px;margin-bottom:8px;border-radius:10px;cursor:pointer;border:2px solid ' + (sel ? '#6366f1' : '#374151') + ';background:' + (sel ? 'rgba(99,102,241,0.15)' : '#1a1d2e') + ';">';
            html += '<div><div style="color:#e5e7eb;font-weight:600;font-size:14px;">' + m.name + '</div><div style="color:#9ca3af;font-size:12px;">' + m.id + '</div></div>';
            html += '<span style="padding:3px 10px;background:rgba(0,0,0,0.3);border-radius:20px;font-size:11px;color:' + tierColor + ';font-weight:600;">' + m.tier + '</span></div>';
        }
        html += '<div style="display:flex;justify-content:space-between;margin-top:20px;">';
        html += '<button id="wizardBack3" style="padding:10px 24px;background:#374151;color:#e5e7eb;border:none;border-radius:8px;font-size:14px;cursor:pointer;">← Back</button>';
        html += '<button id="wizardNext3" style="padding:10px 28px;background:#6366f1;color:#fff;border:none;border-radius:8px;font-size:14px;cursor:pointer;font-weight:600;">Next →</button>';
        html += '</div>';
        return html;
    }

    function renderStep4() {
        var recommended = ROLE_SKILL_MAP[wizardState.role] || [];
        var count = wizardState.skills.length;
        var html = '<h3 style="margin:0 0 4px;color:#e5e7eb;font-size:18px;">Assign Skills</h3>';
        html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">';
        html += '<span style="color:#9ca3af;font-size:13px;">Select up to ' + MAX_SKILLS + ' skills</span>';
        html += '<span id="skillCounter" style="padding:4px 12px;background:' + (count >= MAX_SKILLS ? 'rgba(239,68,68,0.2)' : 'rgba(99,102,241,0.2)') + ';border-radius:20px;font-size:13px;color:' + (count >= MAX_SKILLS ? '#ef4444' : '#6366f1') + ';font-weight:600;">' + count + '/' + MAX_SKILLS + '</span>';
        html += '</div>';
        if (recommended.length > 0) {
            html += '<div style="padding:10px 14px;background:rgba(99,102,241,0.08);border:1px solid rgba(99,102,241,0.2);border-radius:8px;margin-bottom:14px;font-size:12px;color:#818cf8;">💡 Recommended for <strong>' + wizardState.role + '</strong></div>';
        }
        html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;max-height:300px;overflow-y:auto;">';
        for (var i = 0; i < AGENT_SKILLS.length; i++) {
            var s = AGENT_SKILLS[i];
            var checked = wizardState.skills.indexOf(s.id) !== -1;
            var isRec = recommended.indexOf(s.id) !== -1;
            var disabled = !checked && count >= MAX_SKILLS;
            html += '<label class="skill-pick" data-skill="' + s.id + '" style="display:flex;align-items:flex-start;gap:10px;padding:12px;border-radius:10px;cursor:' + (disabled ? 'not-allowed' : 'pointer') + ';border:2px solid ' + (checked ? '#6366f1' : isRec ? '#4f46e5' : '#374151') + ';background:' + (checked ? 'rgba(99,102,241,0.15)' : '#1a1d2e') + ';opacity:' + (disabled ? '0.4' : '1') + ';">';
            html += '<input type="checkbox" ' + (checked ? 'checked' : '') + ' ' + (disabled ? 'disabled' : '') + ' style="margin-top:2px;accent-color:#6366f1;" />';
            html += '<div><div style="color:#e5e7eb;font-size:14px;font-weight:600;">' + s.emoji + ' ' + s.name + '</div>';
            html += '<div style="color:#9ca3af;font-size:11px;">' + s.desc + '</div>';
            if (isRec) html += '<span style="font-size:10px;color:#818cf8;">⭐ Recommended</span>';
            html += '</div></label>';
        }
        html += '</div>';
        html += '<div style="display:flex;justify-content:space-between;margin-top:20px;">';
        html += '<button id="wizardBack4" style="padding:10px 24px;background:#374151;color:#e5e7eb;border:none;border-radius:8px;font-size:14px;cursor:pointer;">← Back</button>';
        html += '<button id="wizardCreate" style="padding:10px 28px;background:#22c55e;color:#fff;border:none;border-radius:8px;font-size:14px;cursor:pointer;font-weight:600;">✨ Create Agent</button>';
        html += '</div>';
        return html;
    }

    /** Binds event handlers for the current wizard step */
    function bindStepEvents() {
        var nameInput = document.getElementById('wizardName');
        if (nameInput) nameInput.addEventListener('input', function() { wizardState.name = this.value; });
        document.querySelectorAll('.emoji-pick').forEach(function(el) {
            el.addEventListener('click', function() { wizardState.emoji = this.dataset.emoji; renderWizardStep(); });
        });
        var next1 = document.getElementById('wizardNext1');
        if (next1) next1.addEventListener('click', function() {
            if (!wizardState.name.trim()) { alert('Please enter an agent name'); return; }
            wizardState.step = 2; renderWizardStep();
        });
        document.querySelectorAll('.role-pick').forEach(function(el) {
            el.addEventListener('click', function() {
                wizardState.role = this.dataset.role;
                wizardState.skills = (ROLE_SKILL_MAP[wizardState.role] || []).slice(0, MAX_SKILLS);
                console.log('[AgentWizard] Role:', wizardState.role, 'Auto-skills:', wizardState.skills);
                renderWizardStep();
            });
        });
        var back2 = document.getElementById('wizardBack2');
        if (back2) back2.addEventListener('click', function() { wizardState.step = 1; renderWizardStep(); });
        var next2 = document.getElementById('wizardNext2');
        if (next2) next2.addEventListener('click', function() {
            if (!wizardState.role) { alert('Please select a role'); return; }
            wizardState.step = 3; renderWizardStep();
        });
        document.querySelectorAll('.model-pick').forEach(function(el) {
            el.addEventListener('click', function() { wizardState.model = this.dataset.model; renderWizardStep(); });
        });
        var back3 = document.getElementById('wizardBack3');
        if (back3) back3.addEventListener('click', function() { wizardState.step = 2; renderWizardStep(); });
        var next3 = document.getElementById('wizardNext3');
        if (next3) next3.addEventListener('click', function() {
            if (!wizardState.model) { alert('Please select a model'); return; }
            wizardState.step = 4; renderWizardStep();
        });
        document.querySelectorAll('.skill-pick').forEach(function(el) {
            el.addEventListener('click', function(e) {
                if (e.target.tagName === 'INPUT' && e.target.disabled) return;
                var sid = this.dataset.skill;
                var idx = wizardState.skills.indexOf(sid);
                if (idx !== -1) wizardState.skills.splice(idx, 1);
                else if (wizardState.skills.length < MAX_SKILLS) wizardState.skills.push(sid);
                console.log('[AgentWizard] Skills:', wizardState.skills);
                renderWizardStep();
            });
        });
        var back4 = document.getElementById('wizardBack4');
        if (back4) back4.addEventListener('click', function() { wizardState.step = 3; renderWizardStep(); });
        var createBtn = document.getElementById('wizardCreate');
        if (createBtn) createBtn.addEventListener('click', createAgent);
    }

    /** Creates the agent via API POST */
    function createAgent() {
        var payload = { name: wizardState.name.trim(), emoji: wizardState.emoji, role: wizardState.role, model: wizardState.model, skills: wizardState.skills };
        console.log('[AgentWizard] Creating agent:', JSON.stringify(payload));
        var btn = document.getElementById('wizardCreate');
        if (btn) { btn.disabled = true; btn.textContent = 'Creating...'; }
        fetch('/api/oc/agents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(function(res) { console.log('[AgentWizard] Response:', res.status); return res.json(); })
        .then(function(data) {
            console.log('[AgentWizard] Created:', data);
            closeAddAgentWizard();
            if (window.SpawnKitSDK && typeof window.SpawnKitSDK.refreshAgents === 'function') window.SpawnKitSDK.refreshAgents();
            else if (typeof refreshTeamGrid === 'function') refreshTeamGrid();
            else location.reload();
        })
        .catch(function(err) {
            console.error('[AgentWizard] Error creating agent:', err);
            if (btn) { btn.disabled = false; btn.textContent = '✨ Create Agent'; }
            alert('Failed to create agent: ' + (err.message || 'Unknown error'));
        });
    }

    window.openAddAgentWizard = openAddAgentWizard;
    window.closeAddAgentWizard = closeAddAgentWizard;
    console.log('[AgentWizard] Ready — 4-step wizard with skills');
})();
