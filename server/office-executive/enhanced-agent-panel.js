// Enhanced Agent Management Panel v1.7.0
// Adds real-time metrics, performance tracking, and advanced controls

class EnhancedAgentPanel {
    constructor() {
        this.agents = new Map();
        this.metricsInterval = null;
        this.perfHistory = new Map();
        this.init();
    }

    init() {
        this.setupMetricsPanel();
        this.setupPerformanceTracking();
        this.startRealTimeUpdates();
        console.log('[v1.7.0] Enhanced Agent Panel initialized');
    }

    setupMetricsPanel() {
        // Add enhanced metrics to existing agent cards
        const agentRooms = document.querySelectorAll('.exec-room');
        agentRooms.forEach(room => {
            this.enhanceAgentCard(room);
        });

        // Add global agent control panel
        this.addGlobalControlPanel();
    }

    enhanceAgentCard(room) {
        const agentId = room.dataset.agent;
        const detail = room.querySelector('.agent-detail');
        
        if (!detail) return;

        // Add performance metrics
        const perfMetrics = document.createElement('div');
        perfMetrics.className = 'agent-perf-metrics';
        perfMetrics.innerHTML = `
            <div class="perf-metric">
                <span class="perf-label">CPU</span>
                <div class="perf-bar">
                    <div class="perf-fill" data-metric="cpu"></div>
                </div>
                <span class="perf-value" data-value="cpu">--</span>
            </div>
            <div class="perf-metric">
                <span class="perf-label">Memory</span>
                <div class="perf-bar">
                    <div class="perf-fill" data-metric="memory"></div>
                </div>
                <span class="perf-value" data-value="memory">--</span>
            </div>
            <div class="perf-metric">
                <span class="perf-label">Tasks/h</span>
                <div class="perf-bar">
                    <div class="perf-fill" data-metric="throughput"></div>
                </div>
                <span class="perf-value" data-value="throughput">--</span>
            </div>
        `;

        // Add action buttons
        const actionPanel = document.createElement('div');
        actionPanel.className = 'agent-actions';
        actionPanel.innerHTML = `
            <button class="action-btn action-btn--restart" title="Restart Agent">
                🔄
            </button>
            <button class="action-btn action-btn--pause" title="Pause Agent">
                ⏸️
            </button>
            <button class="action-btn action-btn--config" title="Configure">
                ⚙️
            </button>
        `;

        detail.appendChild(perfMetrics);
        detail.appendChild(actionPanel);

        // Bind action handlers
        this.bindAgentActions(room, agentId);
    }

    addGlobalControlPanel() {
        // Insert after mission desk
        const missionDesk = document.querySelector('.mission-desk');
        if (!missionDesk) return;

        const globalPanel = document.createElement('div');
        globalPanel.className = 'global-agent-panel';
        globalPanel.innerHTML = `
            <div class="gap-header">
                <h3 class="gap-title">🤖 Agent Fleet Control</h3>
                <div class="gap-actions">
                    <button class="gap-btn gap-btn--start-all">▶️ Start All</button>
                    <button class="gap-btn gap-btn--pause-all">⏸️ Pause All</button>
                    <button class="gap-btn gap-btn--restart-all">🔄 Restart All</button>
                </div>
            </div>
            <div class="gap-metrics">
                <div class="gap-metric">
                    <span class="gap-metric-label">Active Agents</span>
                    <span class="gap-metric-value" id="activeAgentCount">--</span>
                </div>
                <div class="gap-metric">
                    <span class="gap-metric-label">Total Tasks</span>
                    <span class="gap-metric-value" id="totalTaskCount">--</span>
                </div>
                <div class="gap-metric">
                    <span class="gap-metric-label">Avg Response</span>
                    <span class="gap-metric-value" id="avgResponseTime">--</span>
                </div>
            </div>
        `;

        missionDesk.insertAdjacentElement('afterend', globalPanel);
        this.bindGlobalActions();
    }

    setupPerformanceTracking() {
        // Initialize performance history for each agent
        const agentIds = ['ceo', 'atlas', 'forge', 'hunter', 'echo', 'sentinel'];
        agentIds.forEach(id => {
            this.perfHistory.set(id, {
                cpu: [],
                memory: [],
                throughput: [],
                responseTime: []
            });
        });
    }

    startRealTimeUpdates() {
        this.metricsInterval = setInterval(() => {
            this.updateAgentMetrics();
        }, 5000); // Update every 5 seconds
    }

    updateAgentMetrics() {
        const agentIds = ['ceo', 'atlas', 'forge', 'hunter', 'echo', 'sentinel'];
        
        agentIds.forEach(agentId => {
            // Simulate real metrics (replace with actual API calls)
            const metrics = this.generateMetrics(agentId);
            this.updateAgentDisplay(agentId, metrics);
            this.updateHistory(agentId, metrics);
        });

        this.updateGlobalMetrics();
    }

    generateMetrics(agentId) {
        // Simulate realistic metrics based on agent activity
        const base = {
            ceo: { cpu: 45, memory: 60, throughput: 12 },
            atlas: { cpu: 35, memory: 45, throughput: 8 },
            forge: { cpu: 75, memory: 80, throughput: 5 },
            hunter: { cpu: 50, memory: 55, throughput: 14 },
            echo: { cpu: 20, memory: 30, throughput: 3 },
            sentinel: { cpu: 40, memory: 50, throughput: 7 }
        }[agentId] || { cpu: 30, memory: 40, throughput: 5 };

        // Add realistic variance
        return {
            cpu: Math.max(0, Math.min(100, base.cpu + (Math.random() - 0.5) * 20)),
            memory: Math.max(0, Math.min(100, base.memory + (Math.random() - 0.5) * 15)),
            throughput: Math.max(0, base.throughput + (Math.random() - 0.5) * 4),
            responseTime: 150 + Math.random() * 200
        };
    }

    updateAgentDisplay(agentId, metrics) {
        const room = document.querySelector(`[data-agent="${agentId}"]`);
        if (!room) return;

        // Update CPU
        const cpuFill = room.querySelector('[data-metric="cpu"]');
        const cpuValue = room.querySelector('[data-value="cpu"]');
        if (cpuFill && cpuValue) {
            cpuFill.style.width = `${metrics.cpu}%`;
            cpuFill.style.backgroundColor = this.getMetricColor(metrics.cpu, 'cpu');
            cpuValue.textContent = `${metrics.cpu.toFixed(1)}%`;
        }

        // Update Memory
        const memFill = room.querySelector('[data-metric="memory"]');
        const memValue = room.querySelector('[data-value="memory"]');
        if (memFill && memValue) {
            memFill.style.width = `${metrics.memory}%`;
            memFill.style.backgroundColor = this.getMetricColor(metrics.memory, 'memory');
            memValue.textContent = `${metrics.memory.toFixed(1)}%`;
        }

        // Update Throughput
        const thrFill = room.querySelector('[data-metric="throughput"]');
        const thrValue = room.querySelector('[data-value="throughput"]');
        if (thrFill && thrValue) {
            const thrPercent = Math.min(100, (metrics.throughput / 20) * 100);
            thrFill.style.width = `${thrPercent}%`;
            thrFill.style.backgroundColor = this.getMetricColor(thrPercent, 'throughput');
            thrValue.textContent = `${metrics.throughput.toFixed(1)}`;
        }
    }

    updateHistory(agentId, metrics) {
        const history = this.perfHistory.get(agentId);
        if (!history) return;

        Object.keys(metrics).forEach(metric => {
            history[metric].push(metrics[metric]);
            if (history[metric].length > 60) { // Keep last 60 samples (5 minutes)
                history[metric].shift();
            }
        });
    }

    updateGlobalMetrics() {
        // Count active agents
        const activeAgents = document.querySelectorAll('.agent-status-dot--active').length;
        const activeCount = document.getElementById('activeAgentCount');
        if (activeCount) activeCount.textContent = activeAgents;

        // Calculate total tasks
        const taskElements = document.querySelectorAll('.agent-detail-value');
        let totalTasks = 0;
        taskElements.forEach((el, index) => {
            if (index % 3 === 2) { // Every 3rd element is tasks count
                const tasks = parseInt(el.textContent) || 0;
                totalTasks += tasks;
            }
        });
        const totalCount = document.getElementById('totalTaskCount');
        if (totalCount) totalCount.textContent = totalTasks;

        // Calculate average response time
        let avgResponse = 0;
        this.perfHistory.forEach(history => {
            if (history.responseTime.length > 0) {
                const recent = history.responseTime.slice(-5);
                avgResponse += recent.reduce((a, b) => a + b, 0) / recent.length;
            }
        });
        avgResponse = avgResponse / this.perfHistory.size;
        const avgTime = document.getElementById('avgResponseTime');
        if (avgTime) avgTime.textContent = `${avgResponse.toFixed(0)}ms`;
    }

    getMetricColor(value, type) {
        if (type === 'throughput') {
            // Higher throughput = better (green)
            if (value > 70) return '#22c55e';
            if (value > 40) return '#eab308';
            return '#ef4444';
        } else {
            // Lower CPU/Memory = better (green)
            if (value > 80) return '#ef4444';
            if (value > 60) return '#eab308';
            return '#22c55e';
        }
    }

    bindAgentActions(room, agentId) {
        const restartBtn = room.querySelector('.action-btn--restart');
        const pauseBtn = room.querySelector('.action-btn--pause');
        const configBtn = room.querySelector('.action-btn--config');

        if (restartBtn) {
            restartBtn.onclick = () => this.restartAgent(agentId);
        }
        if (pauseBtn) {
            pauseBtn.onclick = () => this.pauseAgent(agentId);
        }
        if (configBtn) {
            configBtn.onclick = () => this.configureAgent(agentId);
        }
    }

    bindGlobalActions() {
        const startAllBtn = document.querySelector('.gap-btn--start-all');
        const pauseAllBtn = document.querySelector('.gap-btn--pause-all');
        const restartAllBtn = document.querySelector('.gap-btn--restart-all');

        if (startAllBtn) {
            startAllBtn.onclick = () => this.startAllAgents();
        }
        if (pauseAllBtn) {
            pauseAllBtn.onclick = () => this.pauseAllAgents();
        }
        if (restartAllBtn) {
            restartAllBtn.onclick = () => this.restartAllAgents();
        }
    }

    async restartAgent(agentId) {
        console.log(`🔄 Restarting agent: ${agentId}`);
        // TODO: Implement actual restart API call
        this.showActionFeedback(`Agent ${agentId} restarted`, 'success');
    }

    async pauseAgent(agentId) {
        console.log(`⏸️ Pausing agent: ${agentId}`);
        // TODO: Implement actual pause API call
        this.showActionFeedback(`Agent ${agentId} paused`, 'info');
    }

    async configureAgent(agentId) {
        console.log(`⚙️ Configuring agent: ${agentId}`);
        // TODO: Open configuration modal
        this.showActionFeedback(`Configuration for ${agentId}`, 'info');
    }

    async startAllAgents() {
        console.log('▶️ Starting all agents');
        this.showActionFeedback('All agents started', 'success');
    }

    async pauseAllAgents() {
        console.log('⏸️ Pausing all agents');
        this.showActionFeedback('All agents paused', 'info');
    }

    async restartAllAgents() {
        console.log('🔄 Restarting all agents');
        this.showActionFeedback('All agents restarted', 'success');
    }

    showActionFeedback(message, type = 'info') {
        // Create temporary notification
        const notification = document.createElement('div');
        notification.className = `action-notification action-notification--${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            border-radius: 8px;
            font-weight: 500;
            z-index: 10000;
            animation: slideInRight 0.3s ease-out;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-in';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    destroy() {
        if (this.metricsInterval) {
            clearInterval(this.metricsInterval);
        }
    }
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.enhancedAgentPanel = new EnhancedAgentPanel();
});
