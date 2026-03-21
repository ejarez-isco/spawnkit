/**
 * SpawnKit Theme Template — Starter App
 * 
 * This file demonstrates how to use the SpawnKit SDK to build a theme.
 * It renders agents, missions, and crons from SpawnKit.data.
 * 
 * Getting started:
 *   1. Copy this folder to server/office-yourtheme/
 *   2. Update theme.json with your theme details
 *   3. Customize this file and styles.css
 *   4. The SDK handles all data fetching, auth, and real-time updates
 */

(function() {
    'use strict';

    // ── Wait for SDK ────────────────────────────────────────────────────────

    function waitForSDK(callback) {
        if (window.SpawnKit && SpawnKit.data) {
            callback();
        } else {
            // SDK not ready yet — wait for init
            var checkInterval = setInterval(function() {
                if (window.SpawnKit && SpawnKit.data) {
                    clearInterval(checkInterval);
                    callback();
                }
            }, 100);
        }
    }

    // ── Render Functions ────────────────────────────────────────────────────

    function renderAgents(agents) {
        var grid = document.getElementById('agents-grid');
        if (!grid) return;

        if (!agents || agents.length === 0) {
            grid.innerHTML = '<div class="empty-state">No agents found</div>';
            return;
        }

        grid.innerHTML = agents.map(function(agent) {
            var statusClass = (agent.status === 'active' || agent.status === 'working' || 
                              agent.status === 'building' || agent.status === 'creating') 
                              ? 'active' : 'idle';
            return '<div class="agent-card">'
                + '<div class="agent-emoji">' + (agent.emoji || '🤖') + '</div>'
                + '<div class="agent-name">' + escapeHtml(agent.name || agent.id) + '</div>'
                + '<div class="agent-role">' + escapeHtml(agent.role || 'Agent') + '</div>'
                + '<div class="agent-status ' + statusClass + '">' + escapeHtml(agent.status || 'unknown') + '</div>'
                + '<div class="agent-task" style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:6px;">' 
                + escapeHtml(agent.currentTask || '') + '</div>'
                + '</div>';
        }).join('');
    }

    function renderMissions(missions) {
        var list = document.getElementById('missions-list');
        if (!list) return;

        if (!missions || missions.length === 0) {
            list.innerHTML = '<div class="empty-state">No active missions</div>';
            return;
        }

        list.innerHTML = missions.map(function(mission) {
            var progress = Math.round((mission.progress || 0) * 100);
            return '<div class="list-item">'
                + '<div>'
                + '<div class="item-name">' + escapeHtml(mission.name || mission.title || 'Untitled') + '</div>'
                + '<div class="item-meta">' + escapeHtml(mission.status || 'unknown') + ' — ' + progress + '%</div>'
                + '</div>'
                + '</div>';
        }).join('');
    }

    function renderCrons(crons) {
        var list = document.getElementById('crons-list');
        if (!list) return;

        if (!crons || crons.length === 0) {
            list.innerHTML = '<div class="empty-state">No scheduled jobs</div>';
            return;
        }

        list.innerHTML = crons.map(function(cron) {
            return '<div class="list-item">'
                + '<div>'
                + '<div class="item-name">' + (cron.emoji || '⏰') + ' ' + escapeHtml(cron.name || 'Unnamed') + '</div>'
                + '<div class="item-meta">' + escapeHtml(cron.schedule || '') + '</div>'
                + '</div>'
                + '<div class="item-meta">' + escapeHtml(cron.status || '') + '</div>'
                + '</div>';
        }).join('');
    }

    function updateStatus() {
        var badge = document.getElementById('connection-status');
        var modeBadge = document.getElementById('mode-badge');
        if (!badge) return;

        if (SpawnKit.mode === 'live') {
            badge.textContent = '● Connected';
            badge.className = 'status-badge connected';
        } else {
            badge.textContent = '○ Demo Mode';
            badge.className = 'status-badge';
        }

        if (modeBadge) {
            modeBadge.textContent = SpawnKit.mode === 'live' ? 'LIVE' : 'DEMO';
        }
    }

    function renderAll() {
        var data = SpawnKit.data;
        if (!data) return;

        renderAgents(data.agents);
        renderMissions(data.missions);
        renderCrons(data.crons);
        updateStatus();
    }

    // ── Utilities ───────────────────────────────────────────────────────────

    function escapeHtml(str) {
        if (!str) return '';
        var div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ── Initialize ──────────────────────────────────────────────────────────

    waitForSDK(function() {
        console.log('🎨 Theme initialized in ' + SpawnKit.mode + ' mode');

        // Initial render
        renderAll();

        // Subscribe to data updates
        SpawnKit.on('data:refresh', function() {
            renderAll();
        });

        // Mode change
        SpawnKit.on('mode:live', function() {
            updateStatus();
        });

        // Agent status changes
        SpawnKit.on('agent:status', function(event) {
            console.log('Agent ' + event.name + ': ' + event.oldStatus + ' → ' + event.newStatus);
        });

        // New missions
        SpawnKit.on('mission:new', function(mission) {
            console.log('New mission: ' + mission.title);
            renderMissions(SpawnKit.data.missions);
        });
    });

})();
