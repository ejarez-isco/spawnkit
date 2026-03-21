/* city-panels.js — Office City overlay panel system (IIFE) */
(function() {
    'use strict';

    var currentPanel = null;
    var panelContainer = null;

    // ── Initialize Panel Container ──
    function initPanelContainer() {
        if (panelContainer) return panelContainer;
        
        panelContainer = document.createElement('div');
        panelContainer.id = 'city-panel-container';
        panelContainer.style.cssText = 
            'position: fixed; inset: 0; z-index: 1000; display: none; ' +
            'background: linear-gradient(145deg, var(--city-dark), var(--city-navy)); ' +
            'backdrop-filter: blur(10px);';
        
        document.body.appendChild(panelContainer);
        return panelContainer;
    }

    // ── Inject Panel CSS ──
    var style = document.createElement('style');
    style.textContent = 
        '.city-panel { width: 100%; height: 100%; display: flex; flex-direction: column; ' +
        'font-family: Inter, sans-serif; color: #f8fafc; opacity: 0; transform: translateY(20px); ' +
        'transition: opacity 0.3s ease, transform 0.3s ease; }' +
        
        '.city-panel.visible { opacity: 1; transform: translateY(0); }' +
        
        '.city-panel-header { display: flex; align-items: center; gap: 12px; padding: 16px 20px; ' +
        'background: rgba(15,23,42,0.8); border-bottom: 1px solid rgba(148,163,184,0.2); ' +
        'backdrop-filter: blur(15px); min-height: 60px; }' +
        
        '.city-back-btn { width: 40px; height: 40px; border-radius: 50%; ' +
        'background: rgba(59,130,246,0.1); border: 1px solid rgba(59,130,246,0.3); ' +
        'color: #3b82f6; cursor: pointer; display: flex; align-items: center; justify-content: center; ' +
        'font-size: 18px; transition: all 0.2s ease; }' +
        
        '.city-back-btn:hover { background: rgba(59,130,246,0.2); transform: scale(1.05); }' +
        
        '.city-panel-title { font-size: 24px; font-weight: 700; color: #f8fafc; }' +
        
        '.city-panel-badge { background: rgba(59,130,246,0.15); border: 1px solid rgba(59,130,246,0.3); ' +
        'color: #3b82f6; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 500; }' +
        
        '.city-panel-content { flex: 1; padding: 20px; overflow-y: auto; }' +
        
        '.city-card { background: rgba(15,23,42,0.6); border: 1px solid var(--city-border); ' +
        'border-radius: 12px; padding: 16px; margin-bottom: 16px; ' +
        'transition: border-color 0.2s ease, transform 0.2s ease; }' +
        
        '.city-card:hover { border-color: rgba(59,130,246,0.4); transform: translateY(-1px); }' +
        
        '.city-grid { display: grid; gap: 16px; }' +
        '.city-grid.cols-2 { grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }' +
        '.city-grid.cols-3 { grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); }' +
        
        '.mission-card { display: flex; align-items: center; gap: 12px; }' +
        '.mission-icon { font-size: 24px; }' +
        '.mission-details { flex: 1; }' +
        '.mission-name { font-weight: 600; color: #f8fafc; margin-bottom: 4px; }' +
        '.mission-status { display: inline-block; padding: 2px 6px; border-radius: 4px; ' +
        'font-size: 11px; font-weight: 500; }' +
        '.mission-status.active { background: rgba(34,197,94,0.2); color: #22c55e; }' +
        '.mission-status.pending { background: rgba(245,158,11,0.2); color: #f59e0b; }' +
        '.mission-status.complete { background: rgba(99,102,241,0.2); color: #6366f1; }' +
        '.mission-progress { margin-top: 8px; height: 4px; background: rgba(148,163,184,0.2); ' +
        'border-radius: 2px; overflow: hidden; }' +
        '.mission-progress-fill { height: 100%; background: linear-gradient(90deg, #3b82f6, #6366f1); ' +
        'transition: width 0.3s ease; }' +
        
        '.agent-status-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }' +
        '.agent-card { background: rgba(30,41,59,0.4); border: 1px solid rgba(148,163,184,0.1); ' +
        'border-radius: 8px; padding: 12px; }' +
        '.agent-name { font-weight: 600; color: #f8fafc; margin-bottom: 6px; }' +
        '.agent-status { display: flex; align-items: center; gap: 6px; font-size: 12px; }' +
        '.agent-status-dot { width: 8px; height: 8px; border-radius: 50%; }' +
        '.agent-status-dot.online { background: #22c55e; }' +
        '.agent-status-dot.busy { background: #f59e0b; }' +
        '.agent-status-dot.offline { background: #64748b; }' +
        
        '.chat-container { display: flex; flex-direction: column; height: 400px; }' +
        '.chat-messages { flex: 1; overflow-y: auto; padding: 12px; background: rgba(30,41,59,0.3); ' +
        'border-radius: 8px; margin-bottom: 12px; }' +
        '.chat-message { margin-bottom: 12px; }' +
        '.chat-sender { font-weight: 600; color: #3b82f6; font-size: 12px; }' +
        '.chat-content { color: #cbd5e1; font-size: 14px; margin-top: 2px; }' +
        '.chat-time { color: #64748b; font-size: 11px; margin-top: 2px; }' +
        '.chat-input { display: flex; gap: 8px; }' +
        '.chat-input input { flex: 1; background: rgba(15,23,42,0.5); border: 1px solid rgba(148,163,184,0.3); ' +
        'border-radius: 8px; padding: 10px; color: #f8fafc; font-size: 14px; }' +
        '.chat-input input:focus { outline: none; border-color: rgba(59,130,246,0.5); }' +
        '.chat-send-btn { background: rgba(59,130,246,0.8); border: none; border-radius: 8px; ' +
        'padding: 10px 16px; color: white; cursor: pointer; font-weight: 500; }' +
        
        '.metric-card { text-align: center; }' +
        '.metric-value { font-size: 32px; font-weight: 700; color: #3b82f6; }' +
        '.metric-label { color: #94a3b8; font-size: 12px; margin-top: 4px; }' +
        
        '.skill-list { display: flex; flex-direction: column; gap: 12px; }' +
        '.skill-item { background: rgba(30,41,59,0.4); border: 1px solid rgba(148,163,184,0.1); ' +
        'border-radius: 8px; padding: 12px; }' +
        '.skill-name { font-weight: 600; color: #f8fafc; }' +
        '.skill-desc { color: #94a3b8; font-size: 13px; margin-top: 4px; }' +
        '.skill-triggers { color: #64748b; font-size: 11px; margin-top: 6px; }';
    
    document.head.appendChild(style);

    // ── Panel Renderers ──
    function renderMissionsPanel() {
        var content = '<div class="city-grid cols-2">';
        
        // Fetch missions data
        var missions = getMissionsData();
        
        if (missions.length === 0) {
            content += '<div class="city-card"><div style="text-align: center; color: #64748b; padding: 20px;">No active missions — create one with /mission</div></div>';
        } else {
            missions.forEach(function(mission) {
                var progress = mission.completed / mission.total * 100;
                content += '<div class="city-card mission-card">' +
                          '<div class="mission-icon">' + mission.icon + '</div>' +
                          '<div class="mission-details">' +
                          '<div class="mission-name">' + mission.name + '</div>' +
                          '<span class="mission-status ' + mission.status + '">' + mission.status.toUpperCase() + '</span>' +
                          '<div style="margin-top: 6px; font-size: 12px; color: #94a3b8;">' + mission.completed + '/' + mission.total + ' tasks</div>' +
                          '<div class="mission-progress">' +
                          '<div class="mission-progress-fill" style="width: ' + progress + '%"></div>' +
                          '</div>' +
                          '</div>' +
                          '</div>';
            });
        }
        
        content += '</div>';
        return content;
    }

    function renderChatPanel() {
        var messages = getChatData();
        var content = '<div class="chat-container">' +
                     '<div class="chat-messages" id="city-chat-messages">';
        
        if (messages.length === 0) {
            content += '<div style="text-align:center; color:#64748b; padding:40px 20px;">No messages yet — start a conversation</div>';
        }
        
        messages.forEach(function(msg) {
            content += '<div class="chat-message">' +
                      '<div class="chat-sender">' + msg.sender + '</div>' +
                      '<div class="chat-content">' + msg.content + '</div>' +
                      '<div class="chat-time">' + msg.time + '</div>' +
                      '</div>';
        });
        
        content += '</div>' +
                  '<div class="chat-input">' +
                  '<input type="text" id="city-chat-input" placeholder="Type a message...">' +
                  '<button class="chat-send-btn" onclick="sendChatMessage()">Send</button>' +
                  '</div>' +
                  '</div>';
        
        return content;
    }

    function renderDashboardPanel() {
        var agents = getAgentsData();
        var stats = getSystemStats();
        
        var content = '';
        if (agents.length === 0) {
            content += '<div class="city-card" style="text-align:center; color:#64748b; padding:20px;">No active agents — connect to OpenClaw to see live data</div>';
        }
        content += '<div class="city-grid cols-3 agent-status-grid">';
        
        agents.forEach(function(agent) {
            content += '<div class="agent-card">' +
                      '<div class="agent-name">' + agent.name + '</div>' +
                      '<div class="agent-status">' +
                      '<div class="agent-status-dot ' + agent.status + '"></div>' +
                      '<span>' + agent.currentAction + '</span>' +
                      '</div>' +
                      '<div style="font-size: 11px; color: #64748b; margin-top: 4px;">Zone: ' + agent.zone + '</div>' +
                      '</div>';
        });
        
        content += '</div>' +
                  '<div style="margin-top: 24px;">' +
                  '<div class="city-grid cols-3">';
        
        stats.forEach(function(stat) {
            content += '<div class="city-card metric-card">' +
                      '<div class="metric-value">' + stat.value + '</div>' +
                      '<div class="metric-label">' + stat.label + '</div>' +
                      '</div>';
        });
        
        content += '</div></div>';
        return content;
    }

    function renderSkillsPanel() {
        var skills = getSkillsData();
        var content = '<div class="skill-list">';
        
        skills.forEach(function(skill) {
            content += '<div class="skill-item">' +
                      '<div class="skill-name">' + skill.name + '</div>' +
                      '<div class="skill-desc">' + skill.description + '</div>' +
                      '<div class="skill-triggers">Triggered ' + skill.triggers + ' times</div>' +
                      '</div>';
        });
        
        content += '</div>';
        return content;
    }

    function renderArenaPanel() {
        return '<div class="city-card">' +
               '<div style="text-align: center; padding: 40px;">' +
               '<div style="font-size: 48px; margin-bottom: 16px;">⚡</div>' +
               '<div style="font-size: 18px; font-weight: 600; margin-bottom: 8px;">Arena</div>' +
               '<div style="color: #64748b;">Combat simulation and training ground</div>' +
               '<button style="margin-top: 16px; background: rgba(59,130,246,0.8); border: none; ' +
               'border-radius: 8px; padding: 10px 20px; color: white; cursor: pointer;">Enter Arena</button>' +
               '</div>' +
               '</div>';
    }

    function renderDistrictsPanel() {
        return '<div class="city-card">' +
               '<div style="text-align: center; padding: 40px;">' +
               '<div style="font-size: 48px; margin-bottom: 16px;">🏘️</div>' +
               '<div style="font-size: 18px; font-weight: 600; margin-bottom: 8px;">Allied Districts</div>' +
               '<div style="color: #64748b;">Connected city networks</div>' +
               '<div style="margin-top: 20px; color: #94a3b8;">No allied districts configured</div>' +
               '</div>' +
               '</div>';
    }

    // ── Data Fetchers (real SDK data, no mocks) ──
    function getMissionsData() {
        try {
            var sk = window.SpawnKit;
            if (sk && sk.data && sk.data.missions && Array.isArray(sk.data.missions)) {
                return sk.data.missions.map(function(m) {
                    var tasks = m.tasks || [];
                    var completed = tasks.filter(function(t) {
                        return t.status === 'done' || t.status === 'complete';
                    }).length;
                    return {
                        icon: m.icon || '🎯',
                        name: m.name || 'Unnamed Mission',
                        status: m.status || 'active',
                        completed: completed,
                        total: tasks.length || 1
                    };
                });
            }
        } catch (e) { console.error('[CityPanels] Missions error:', e); }
        return [];
    }

    function getChatData() {
        try {
            var sk = window.SpawnKit;
            if (sk && sk.data && sk.data.events && Array.isArray(sk.data.events)) {
                return sk.data.events.slice(-20).map(function(ev) {
                    return {
                        sender: ev.agent || ev.from || 'System',
                        content: ev.text || ev.message || ev.summary || '',
                        time: ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString() : ''
                    };
                });
            }
        } catch (e) { console.error('[CityPanels] Chat error:', e); }
        return [];
    }

    function getAgentsData() {
        try {
            var sk = window.SpawnKit;
            if (sk && sk.data && sk.data.sessions && Array.isArray(sk.data.sessions)) {
                return sk.data.sessions.map(function(s) {
                    var isActive = s.status === 'running' || s.status === 'active' || (s.lastActivity && (Date.now() - new Date(s.lastActivity).getTime()) < 300000);
                    return {
                        name: s.label || s.name || s.sessionKey || 'Agent',
                        status: s.status === 'running' ? 'busy' : (isActive ? 'online' : 'offline'),
                        currentAction: s.task ? s.task.substring(0, 40) : (s.model || 'Idle'),
                        zone: s.runtime || 'main'
                    };
                });
            }
        } catch (e) { console.error('[CityPanels] Agents error:', e); }
        return [];
    }

    function getSystemStats() {
        try {
            var sk = window.SpawnKit;
            var missions = getMissionsData();
            var agents = getAgentsData();
            var activeAgents = agents.filter(function(a) { return a.status !== 'offline'; }).length;
            return [
                { value: String(activeAgents), label: 'Active Agents' },
                { value: String(missions.length), label: 'Missions' },
                { value: String(agents.length), label: 'Total Sessions' }
            ];
        } catch (e) { return []; }
    }

    function getSkillsData() {
        try {
            var sk = window.SpawnKit;
            if (sk && sk.data && sk.data.skills && Array.isArray(sk.data.skills)) {
                return sk.data.skills.map(function(s) {
                    return {
                        name: s.name || 'Unknown',
                        description: s.description || '',
                        triggers: s.triggers || 0
                    };
                });
            }
        } catch (e) { console.error('[CityPanels] Skills error:', e); }
        return [];
    }

    // ── Panel Management ──
    function openCityPanel(panelId) {
        initPanelContainer();
        
        var panelConfig = {
            'missions': { title: '📋 Mission Control', render: renderMissionsPanel },
            'chat': { title: '💬 Comms Channel', render: renderChatPanel },
            'dashboard': { title: '📊 City Analytics', render: renderDashboardPanel },
            'skills': { title: '📋 Skill Registry', render: renderSkillsPanel },
            'arena': { title: '⚡ Arena', render: renderArenaPanel },
            'districts': { title: '🏘️ Allied Districts', render: renderDistrictsPanel }
        };
        
        var config = panelConfig[panelId];
        if (!config) {
            console.error('Unknown panel:', panelId);
            return;
        }
        
        var panel = document.createElement('div');
        panel.className = 'city-panel';
        
        var header = document.createElement('div');
        header.className = 'city-panel-header';
        header.innerHTML = 
            '<div class="city-back-btn">←</div>' +
            '<div class="city-panel-title">' + config.title + '</div>' +
            '<div class="city-panel-badge">ACTIVE</div>';
        
        var content = document.createElement('div');
        content.className = 'city-panel-content';
        content.innerHTML = config.render();
        
        panel.appendChild(header);
        panel.appendChild(content);
        
        panelContainer.innerHTML = '';
        panelContainer.appendChild(panel);
        panelContainer.style.display = 'block';
        
        // Animation
        setTimeout(function() {
            panel.classList.add('visible');
        }, 10);
        
        // Back button handler
        header.querySelector('.city-back-btn').addEventListener('click', closeCityPanel);
        
        currentPanel = panelId;
        console.log('🏙️ [Panels] Opened:', panelId);
    }

    function closeCityPanel() {
        if (!panelContainer || !currentPanel) return;
        
        var panel = panelContainer.querySelector('.city-panel');
        if (panel) {
            panel.classList.remove('visible');
            setTimeout(function() {
                panelContainer.style.display = 'none';
                panelContainer.innerHTML = '';
                currentPanel = null;
            }, 300);
        }
        
        console.log('🏙️ [Panels] Closed');
    }

    // ── Chat Functions ──
    window.sendChatMessage = function() {
        var input = document.getElementById('city-chat-input');
        if (!input || !input.value.trim()) return;
        
        var message = input.value.trim();
        input.value = '';
        
        // Add message to UI immediately
        var messagesContainer = document.getElementById('city-chat-messages');
        if (messagesContainer) {
            var msgDiv = document.createElement('div');
            msgDiv.className = 'chat-message';
            msgDiv.innerHTML = 
                '<div class="chat-sender">You</div>' +
                '<div class="chat-content">' + message + '</div>' +
                '<div class="chat-time">Just now</div>';
            messagesContainer.appendChild(msgDiv);
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
        
        // Send via API
        try {
            if (window.SpawnKit && window.SpawnKit.sendMessage) {
                window.SpawnKit.sendMessage(message);
            } else {
                fetch(API_URL + '/api/oc/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message: message, sender: 'User' })
                }).catch(function(e) {
                    console.error('Chat send failed:', e);
                });
            }
        } catch (e) {
            console.error('Chat error:', e);
        }
    };

    // ── Keyboard Handler ──
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && currentPanel) {
            e.preventDefault();
            closeCityPanel();
        }
        
        // Enter key in chat input
        if (e.key === 'Enter' && e.target.id === 'city-chat-input') {
            e.preventDefault();
            sendChatMessage();
        }
    });

    // ── Export API ──
    window.openCityPanel = openCityPanel;
    window.closeCityPanel = closeCityPanel;
    window.CityPanels = {
        open: openCityPanel,
        close: closeCityPanel
    };

    console.log('🏙️ [City Panels] System initialized');

})();