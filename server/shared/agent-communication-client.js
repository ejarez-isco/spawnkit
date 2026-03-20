/**
 * F013: Agent Communication Client
 * Frontend interface for agent-to-agent messaging
 */
(function() {
    'use strict';

    // ═══ AGENT COMMUNICATION CLIENT ═══════════════════════════════════════

    class AgentCommunicationClient {
        constructor() {
            this.baseUrl = window.location.origin;
            this.authToken = localStorage.getItem('spawnkit-token') || 'demo';
            this.activeAgents = new Map();
            this.messageListeners = new Set();
            this.pollingInterval = null;
            this.init();
        }

        init() {
            this.startPolling();
            this.injectStyles();
            console.log('[AgentComm] Client initialized');
        }

        // ═══ API METHODS ═══════════════════════════════════════════════

        async sendMessage(from, to, type, payload, priority = 'normal') {
            try {
                const response = await fetch(`${this.baseUrl}/api/oc/agents/message`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.authToken}`
                    },
                    body: JSON.stringify({
                        from,
                        to,
                        type,
                        payload,
                        priority
                    })
                });

                const result = await response.json();
                
                if (result.success) {
                    console.log(`[AgentComm] Message sent: ${from} → ${to} (${type})`);
                    this.notifyListeners('messageSent', { from, to, type, payload });
                } else {
                    console.error('[AgentComm] Send failed:', result.error);
                    this.showError(`Failed to send message: ${result.error}`);
                }

                return result;
            } catch (error) {
                console.error('[AgentComm] Send error:', error);
                this.showError(`Communication error: ${error.message}`);
                return { success: false, error: error.message };
            }
        }

        async broadcastMessage(from, channel, type, payload) {
            try {
                const response = await fetch(`${this.baseUrl}/api/oc/agents/broadcast`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.authToken}`
                    },
                    body: JSON.stringify({
                        from,
                        channel,
                        type,
                        payload
                    })
                });

                const result = await response.json();
                
                if (result.success) {
                    console.log(`[AgentComm] Broadcast sent: ${from} → ${channel} (${result.sentCount} recipients)`);
                    this.notifyListeners('broadcastSent', { from, channel, type, payload, ...result });
                } else {
                    console.error('[AgentComm] Broadcast failed:', result.error);
                    this.showError(`Failed to broadcast: ${result.error}`);
                }

                return result;
            } catch (error) {
                console.error('[AgentComm] Broadcast error:', error);
                this.showError(`Broadcast error: ${error.message}`);
                return { success: false, error: error.message };
            }
        }

        async getMessages(agentId, limit = 20) {
            try {
                const response = await fetch(`${this.baseUrl}/api/oc/agents/${agentId}/messages?limit=${limit}`, {
                    headers: {
                        'Authorization': `Bearer ${this.authToken}`
                    }
                });

                const result = await response.json();
                return result.success ? result.messages : [];
            } catch (error) {
                console.error('[AgentComm] Get messages error:', error);
                return [];
            }
        }

        async registerAgent(agentId, name, status = 'online', capabilities = []) {
            try {
                const response = await fetch(`${this.baseUrl}/api/oc/agents/register`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.authToken}`
                    },
                    body: JSON.stringify({
                        agentId,
                        name,
                        status,
                        capabilities
                    })
                });

                const result = await response.json();
                
                if (result.success) {
                    console.log(`[AgentComm] Agent registered: ${agentId}`);
                } else {
                    console.error('[AgentComm] Registration failed:', result.error);
                }

                return result;
            } catch (error) {
                console.error('[AgentComm] Registration error:', error);
                return { success: false, error: error.message };
            }
        }

        async getActiveAgents() {
            try {
                const response = await fetch(`${this.baseUrl}/api/oc/agents/active`, {
                    headers: {
                        'Authorization': `Bearer ${this.authToken}`
                    }
                });

                const result = await response.json();
                
                if (result.success) {
                    // Update local cache
                    this.activeAgents.clear();
                    result.agents.forEach(agent => {
                        this.activeAgents.set(agent.id, agent);
                    });
                    
                    this.notifyListeners('agentsUpdated', { agents: result.agents });
                }

                return result.success ? result.agents : [];
            } catch (error) {
                console.error('[AgentComm] Get active agents error:', error);
                return [];
            }
        }

        // ═══ UI METHODS ═══════════════════════════════════════════════

        showCommunicationPanel() {
            if (document.getElementById('agentCommPanel')) {
                document.getElementById('agentCommPanel').classList.add('visible');
                return;
            }

            this.createCommunicationPanel();
        }

        hideCommunicationPanel() {
            const panel = document.getElementById('agentCommPanel');
            if (panel) {
                panel.classList.remove('visible');
            }
        }

        createCommunicationPanel() {
            const panelHTML = `
                <div id="agentCommPanel" class="agent-comm-panel">
                    <div class="comm-panel-header">
                        <h3>🤝 Agent Communication</h3>
                        <button class="comm-close" onclick="window.AgentComm.hideCommunicationPanel()">×</button>
                    </div>
                    
                    <div class="comm-tabs">
                        <button class="comm-tab active" data-tab="send">Send Message</button>
                        <button class="comm-tab" data-tab="broadcast">Broadcast</button>
                        <button class="comm-tab" data-tab="agents">Active Agents</button>
                        <button class="comm-tab" data-tab="logs">Message Log</button>
                    </div>
                    
                    <div class="comm-content">
                        <!-- Send Message Tab -->
                        <div class="comm-tab-content active" id="commSend">
                            <div class="comm-form">
                                <div class="form-row">
                                    <label>From Agent:</label>
                                    <select id="commFromAgent">
                                        <option value="chief-of-staff">Chief of Staff</option>
                                        <option value="qa-agent">QA Agent</option>
                                        <option value="cfo-agent">CFO Agent</option>
                                        <option value="briefing-agent">Briefing Agent</option>
                                    </select>
                                </div>
                                
                                <div class="form-row">
                                    <label>To Agent:</label>
                                    <select id="commToAgent">
                                        <option value="">Select recipient...</option>
                                    </select>
                                </div>
                                
                                <div class="form-row">
                                    <label>Message Type:</label>
                                    <select id="commMessageType">
                                        <option value="task-assignment">Task Assignment</option>
                                        <option value="status-update">Status Update</option>
                                        <option value="question">Question</option>
                                        <option value="response">Response</option>
                                        <option value="coordination">Coordination</option>
                                        <option value="alert">Alert</option>
                                    </select>
                                </div>
                                
                                <div class="form-row">
                                    <label>Message Details:</label>
                                    <textarea id="commMessageDetails" placeholder="Enter message content..." rows="3"></textarea>
                                </div>
                                
                                <button class="comm-send-btn" onclick="window.AgentComm.sendMessageFromPanel()">
                                    Send Message
                                </button>
                            </div>
                        </div>
                        
                        <!-- Broadcast Tab -->
                        <div class="comm-tab-content" id="commBroadcast">
                            <div class="comm-form">
                                <div class="form-row">
                                    <label>From Agent:</label>
                                    <select id="commBroadcastFrom">
                                        <option value="chief-of-staff">Chief of Staff</option>
                                        <option value="qa-agent">QA Agent</option>
                                        <option value="cfo-agent">CFO Agent</option>
                                        <option value="briefing-agent">Briefing Agent</option>
                                    </select>
                                </div>
                                
                                <div class="form-row">
                                    <label>Channel:</label>
                                    <select id="commBroadcastChannel">
                                        <option value="all-agents">All Agents</option>
                                        <option value="department-heads">Department Heads</option>
                                        <option value="user-notifications">User Notifications</option>
                                    </select>
                                </div>
                                
                                <div class="form-row">
                                    <label>Announcement:</label>
                                    <textarea id="commBroadcastMessage" placeholder="Enter broadcast message..." rows="3"></textarea>
                                </div>
                                
                                <button class="comm-send-btn" onclick="window.AgentComm.broadcastFromPanel()">
                                    Broadcast Message
                                </button>
                            </div>
                        </div>
                        
                        <!-- Active Agents Tab -->
                        <div class="comm-tab-content" id="commAgents">
                            <div id="activeAgentsList">
                                <div class="loading">Loading agents...</div>
                            </div>
                        </div>
                        
                        <!-- Message Log Tab -->
                        <div class="comm-tab-content" id="commLogs">
                            <div class="log-controls">
                                <select id="logAgentFilter">
                                    <option value="">All agents</option>
                                </select>
                                <button onclick="window.AgentComm.refreshLogs()">Refresh</button>
                            </div>
                            <div id="messageLogsList">
                                <div class="loading">Loading logs...</div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', panelHTML);
            
            // Attach event listeners
            this.attachPanelListeners();
            
            // Load initial data
            this.refreshActiveAgents();
            this.refreshLogs();
            
            // Show panel
            setTimeout(() => {
                document.getElementById('agentCommPanel').classList.add('visible');
            }, 10);
        }

        attachPanelListeners() {
            // Tab switching
            document.querySelectorAll('.comm-tab').forEach(tab => {
                tab.addEventListener('click', (e) => {
                    const targetTab = e.target.dataset.tab;
                    
                    // Update active tab
                    document.querySelectorAll('.comm-tab').forEach(t => t.classList.remove('active'));
                    document.querySelectorAll('.comm-tab-content').forEach(c => c.classList.remove('active'));
                    
                    e.target.classList.add('active');
                    document.getElementById('comm' + targetTab.charAt(0).toUpperCase() + targetTab.slice(1)).classList.add('active');
                });
            });
        }

        async sendMessageFromPanel() {
            const from = document.getElementById('commFromAgent').value;
            const to = document.getElementById('commToAgent').value;
            const type = document.getElementById('commMessageType').value;
            const details = document.getElementById('commMessageDetails').value;

            if (!from || !to || !details) {
                this.showError('Please fill in all fields');
                return;
            }

            const result = await this.sendMessage(from, to, type, { details });
            
            if (result.success) {
                document.getElementById('commMessageDetails').value = '';
                this.showSuccess('Message sent successfully');
                this.refreshLogs();
            }
        }

        async broadcastFromPanel() {
            const from = document.getElementById('commBroadcastFrom').value;
            const channel = document.getElementById('commBroadcastChannel').value;
            const message = document.getElementById('commBroadcastMessage').value;

            if (!from || !channel || !message) {
                this.showError('Please fill in all fields');
                return;
            }

            const result = await this.broadcastMessage(from, channel, 'status-update', { message });
            
            if (result.success) {
                document.getElementById('commBroadcastMessage').value = '';
                this.showSuccess(`Broadcast sent to ${result.sentCount} agents`);
                this.refreshLogs();
            }
        }

        async refreshActiveAgents() {
            const agents = await this.getActiveAgents();
            const container = document.getElementById('activeAgentsList');
            
            if (!container) return;
            
            if (agents.length === 0) {
                container.innerHTML = '<div class="no-agents">No active agents</div>';
                return;
            }
            
            const agentsHTML = agents.map(agent => `
                <div class="agent-item ${agent.isOnline ? 'online' : 'offline'}">
                    <div class="agent-status ${agent.status}"></div>
                    <div class="agent-info">
                        <div class="agent-name">${agent.name}</div>
                        <div class="agent-id">${agent.id}</div>
                        <div class="agent-last-seen">Last seen: ${this.formatTime(agent.lastSeen)}</div>
                    </div>
                </div>
            `).join('');
            
            container.innerHTML = agentsHTML;
            
            // Update recipient dropdown
            const toSelect = document.getElementById('commToAgent');
            if (toSelect) {
                const currentValue = toSelect.value;
                toSelect.innerHTML = '<option value="">Select recipient...</option>' +
                    agents.map(agent => `<option value="${agent.id}">${agent.name}</option>`).join('');
                toSelect.value = currentValue;
            }
        }

        async refreshLogs() {
            // For demo, show last messages from all agents
            const container = document.getElementById('messageLogsList');
            if (!container) return;
            
            container.innerHTML = '<div class="loading">Loading logs...</div>';
            
            // This is a simplified version - in production you'd want a proper message log API
            setTimeout(() => {
                container.innerHTML = '<div class="no-logs">Message logs will appear here when agents start communicating</div>';
            }, 500);
        }

        // ═══ UTILITY METHODS ═══════════════════════════════════════════

        formatTime(timestamp) {
            const date = new Date(timestamp);
            const now = new Date();
            const diff = now - date;
            
            if (diff < 60000) return 'Just now';
            if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
            if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
            return date.toLocaleDateString();
        }

        showSuccess(message) {
            if (window.SpawnKitNotifications) {
                window.SpawnKitNotifications.success('Communication', message);
            } else {
                console.log('[AgentComm] Success:', message);
            }
        }

        showError(message) {
            if (window.SpawnKitNotifications) {
                window.SpawnKitNotifications.error('Communication Error', message);
            } else {
                console.error('[AgentComm] Error:', message);
            }
        }

        // Event system
        addListener(callback) {
            this.messageListeners.add(callback);
        }

        removeListener(callback) {
            this.messageListeners.delete(callback);
        }

        notifyListeners(event, data) {
            this.messageListeners.forEach(callback => {
                try {
                    callback(event, data);
                } catch (error) {
                    console.error('[AgentComm] Listener error:', error);
                }
            });
        }

        // Polling for updates (in production, use WebSocket)
        startPolling() {
            if (this.pollingInterval) return;
            
            this.pollingInterval = setInterval(() => {
                this.getActiveAgents();
            }, 30000); // Poll every 30 seconds
        }

        stopPolling() {
            if (this.pollingInterval) {
                clearInterval(this.pollingInterval);
                this.pollingInterval = null;
            }
        }

        // CSS injection
        injectStyles() {
            if (document.getElementById('agent-comm-styles')) return;

            const style = document.createElement('style');
            style.id = 'agent-comm-styles';
            style.textContent = `
                .agent-comm-panel {
                    position: fixed;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    width: 600px;
                    max-width: 90vw;
                    height: 500px;
                    max-height: 90vh;
                    background: white;
                    border-radius: 12px;
                    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
                    z-index: 10000;
                    opacity: 0;
                    transform: translate(-50%, -50%) scale(0.9);
                    transition: all 0.3s ease;
                    display: none;
                    flex-direction: column;
                    overflow: hidden;
                }

                .agent-comm-panel.visible {
                    opacity: 1;
                    transform: translate(-50%, -50%) scale(1);
                    display: flex;
                }

                .comm-panel-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 20px 24px 16px;
                    border-bottom: 1px solid #e5e5e7;
                    background: linear-gradient(135deg, #f8f9fa, #e9ecef);
                }

                .comm-panel-header h3 {
                    margin: 0;
                    font-size: 18px;
                    font-weight: 600;
                    color: #333;
                }

                .comm-close {
                    background: none;
                    border: none;
                    font-size: 24px;
                    color: #999;
                    cursor: pointer;
                    padding: 4px 8px;
                    border-radius: 4px;
                    transition: all 0.2s ease;
                }

                .comm-close:hover {
                    background: rgba(0, 0, 0, 0.1);
                    color: #333;
                }

                .comm-tabs {
                    display: flex;
                    border-bottom: 1px solid #e5e5e7;
                    background: #f8f9fa;
                }

                .comm-tab {
                    flex: 1;
                    padding: 12px 16px;
                    background: none;
                    border: none;
                    font-size: 14px;
                    font-weight: 500;
                    color: #666;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .comm-tab:hover {
                    background: rgba(0, 122, 255, 0.1);
                    color: #007AFF;
                }

                .comm-tab.active {
                    background: white;
                    color: #007AFF;
                    border-bottom: 2px solid #007AFF;
                }

                .comm-content {
                    flex: 1;
                    overflow-y: auto;
                    padding: 20px 24px;
                }

                .comm-tab-content {
                    display: none;
                }

                .comm-tab-content.active {
                    display: block;
                }

                .comm-form {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }

                .form-row {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }

                .form-row label {
                    font-weight: 600;
                    color: #333;
                    font-size: 14px;
                }

                .form-row select,
                .form-row textarea {
                    padding: 10px 12px;
                    border: 1px solid #ddd;
                    border-radius: 6px;
                    font-size: 14px;
                    transition: border-color 0.2s ease;
                }

                .form-row select:focus,
                .form-row textarea:focus {
                    outline: none;
                    border-color: #007AFF;
                    box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.1);
                }

                .comm-send-btn {
                    padding: 12px 24px;
                    background: #007AFF;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    align-self: flex-start;
                }

                .comm-send-btn:hover {
                    background: #0056CC;
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(0, 122, 255, 0.3);
                }

                .agent-item {
                    display: flex;
                    align-items: center;
                    padding: 12px;
                    border: 1px solid #e5e5e7;
                    border-radius: 6px;
                    margin-bottom: 8px;
                    background: white;
                    transition: all 0.2s ease;
                }

                .agent-item:hover {
                    background: #f8f9fa;
                    border-color: #007AFF;
                }

                .agent-item.online {
                    border-left: 4px solid #30D158;
                }

                .agent-item.offline {
                    border-left: 4px solid #999;
                    opacity: 0.7;
                }

                .agent-status {
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    margin-right: 12px;
                }

                .agent-status.online {
                    background: #30D158;
                }

                .agent-status.offline {
                    background: #999;
                }

                .agent-info {
                    flex: 1;
                }

                .agent-name {
                    font-weight: 600;
                    color: #333;
                    margin-bottom: 2px;
                }

                .agent-id {
                    font-size: 12px;
                    color: #666;
                    font-family: monospace;
                    margin-bottom: 2px;
                }

                .agent-last-seen {
                    font-size: 11px;
                    color: #999;
                }

                .loading,
                .no-agents,
                .no-logs {
                    text-align: center;
                    color: #666;
                    font-style: italic;
                    padding: 40px 20px;
                }

                .log-controls {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 16px;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #e5e5e7;
                }

                .log-controls select,
                .log-controls button {
                    padding: 6px 12px;
                    border: 1px solid #ddd;
                    border-radius: 4px;
                    font-size: 12px;
                }

                .log-controls button {
                    background: #f8f9fa;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .log-controls button:hover {
                    background: #e9ecef;
                }
            `;

            document.head.appendChild(style);
        }
    }

    // ═══ GLOBAL INITIALIZATION ═══════════════════════════════════════════

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.AgentComm = new AgentCommunicationClient();
        });
    } else {
        window.AgentComm = new AgentCommunicationClient();
    }

    // Convenience functions for easy access
    window.sendAgentMessage = (from, to, type, payload) => {
        return window.AgentComm.sendMessage(from, to, type, payload);
    };

    window.broadcastToAgents = (from, channel, type, payload) => {
        return window.AgentComm.broadcastMessage(from, channel, type, payload);
    };

    window.showAgentComm = () => {
        return window.AgentComm.showCommunicationPanel();
    };

})();