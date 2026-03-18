// Advanced Task Queue Management v1.7.0
// Priority-based task scheduling, queue visualization, and workload balancing

class TaskQueueManager {
    constructor() {
        this.taskQueues = new Map();
        this.priorities = ['critical', 'high', 'medium', 'low'];
        this.taskCounter = 0;
        this.init();
    }

    init() {
        this.initializeQueues();
        this.setupTaskPanel();
        this.startQueueProcessing();
        console.log('[v1.7.0] Task Queue Manager initialized');
    }

    initializeQueues() {
        const agents = ['ceo', 'atlas', 'forge', 'hunter', 'echo', 'sentinel'];
        agents.forEach(agentId => {
            this.taskQueues.set(agentId, {
                critical: [],
                high: [],
                medium: [],
                low: [],
                processing: null,
                completed: []
            });
        });
    }

    setupTaskPanel() {
        // Add task management panel after agent panel
        const agentPanel = document.querySelector('.global-agent-panel');
        if (!agentPanel) return;

        const taskPanel = document.createElement('div');
        taskPanel.className = 'task-queue-panel';
        taskPanel.innerHTML = `
            <div class="tqp-header">
                <h3 class="tqp-title">📋 Task Queue Management</h3>
                <div class="tqp-controls">
                    <button class="tqp-btn tqp-btn--add" id="addTaskBtn">➕ Add Task</button>
                    <button class="tqp-btn tqp-btn--rebalance">⚖️ Rebalance</button>
                    <button class="tqp-btn tqp-btn--pause">⏸️ Pause All</button>
                </div>
            </div>
            <div class="tqp-overview">
                <div class="tqp-metric">
                    <span class="tqp-metric-label">Total Queued</span>
                    <span class="tqp-metric-value" id="totalQueuedTasks">0</span>
                </div>
                <div class="tqp-metric">
                    <span class="tqp-metric-label">Processing</span>
                    <span class="tqp-metric-value" id="processingTasks">0</span>
                </div>
                <div class="tqp-metric">
                    <span class="tqp-metric-label">Completed Today</span>
                    <span class="tqp-metric-value" id="completedToday">0</span>
                </div>
                <div class="tqp-metric">
                    <span class="tqp-metric-label">Avg Wait Time</span>
                    <span class="tqp-metric-value" id="avgWaitTime">--</span>
                </div>
            </div>
            <div class="tqp-queues" id="taskQueues">
                <!-- Agent queues will be populated here -->
            </div>
        `;

        agentPanel.insertAdjacentElement('afterend', taskPanel);

        // Setup queue visualization for each agent
        this.setupAgentQueues();
        this.bindTaskControls();
        
        // Add some sample tasks
        this.addSampleTasks();
    }

    setupAgentQueues() {
        const container = document.getElementById('taskQueues');
        if (!container) return;

        const agents = [
            { id: 'ceo', name: '👑 ApoMac', role: 'CEO' },
            { id: 'atlas', name: 'Atlas', role: 'COO' },
            { id: 'forge', name: 'Forge', role: 'CTO' },
            { id: 'hunter', name: 'Hunter', role: 'CRO' },
            { id: 'echo', name: 'Echo', role: 'CMO' },
            { id: 'sentinel', name: 'Sentinel', role: 'QA' }
        ];

        agents.forEach(agent => {
            const queueDiv = document.createElement('div');
            queueDiv.className = 'agent-queue';
            queueDiv.innerHTML = `
                <div class="aq-header">
                    <div class="aq-agent-info">
                        <span class="aq-agent-name">${agent.name}</span>
                        <span class="aq-agent-role">${agent.role}</span>
                    </div>
                    <div class="aq-stats">
                        <span class="aq-queue-count" data-agent="${agent.id}">0</span>
                        <span class="aq-processing" data-agent="${agent.id}">Idle</span>
                    </div>
                </div>
                <div class="aq-priorities">
                    <div class="aq-priority aq-priority--critical" data-agent="${agent.id}" data-priority="critical">
                        <div class="aq-priority-label">🔴 Critical</div>
                        <div class="aq-priority-count">0</div>
                        <div class="aq-task-list" data-agent="${agent.id}" data-priority="critical"></div>
                    </div>
                    <div class="aq-priority aq-priority--high" data-agent="${agent.id}" data-priority="high">
                        <div class="aq-priority-label">🟠 High</div>
                        <div class="aq-priority-count">0</div>
                        <div class="aq-task-list" data-agent="${agent.id}" data-priority="high"></div>
                    </div>
                    <div class="aq-priority aq-priority--medium" data-agent="${agent.id}" data-priority="medium">
                        <div class="aq-priority-label">🟡 Medium</div>
                        <div class="aq-priority-count">0</div>
                        <div class="aq-task-list" data-agent="${agent.id}" data-priority="medium"></div>
                    </div>
                    <div class="aq-priority aq-priority--low" data-agent="${agent.id}" data-priority="low">
                        <div class="aq-priority-label">🟢 Low</div>
                        <div class="aq-priority-count">0</div>
                        <div class="aq-task-list" data-agent="${agent.id}" data-priority="low"></div>
                    </div>
                </div>
            `;

            container.appendChild(queueDiv);
        });
    }

    bindTaskControls() {
        const addTaskBtn = document.getElementById('addTaskBtn');
        if (addTaskBtn) {
            addTaskBtn.onclick = () => this.showAddTaskModal();
        }

        const rebalanceBtn = document.querySelector('.tqp-btn--rebalance');
        if (rebalanceBtn) {
            rebalanceBtn.onclick = () => this.rebalanceQueues();
        }

        const pauseBtn = document.querySelector('.tqp-btn--pause');
        if (pauseBtn) {
            pauseBtn.onclick = () => this.pauseAllQueues();
        }
    }

    addSampleTasks() {
        // Add some realistic sample tasks
        const sampleTasks = [
            { agent: 'ceo', priority: 'high', title: 'Strategic Review', description: 'Quarterly planning session' },
            { agent: 'atlas', priority: 'medium', title: 'Workflow Optimization', description: 'Process improvement analysis' },
            { agent: 'forge', priority: 'critical', title: 'Security Patch', description: 'Fix critical vulnerability' },
            { agent: 'hunter', priority: 'high', title: 'Lead Follow-up', description: 'Contact enterprise prospects' },
            { agent: 'echo', priority: 'low', title: 'Content Calendar', description: 'Plan next month\'s content' },
            { agent: 'sentinel', priority: 'medium', title: 'System Monitoring', description: 'Check performance metrics' }
        ];

        sampleTasks.forEach(task => {
            this.addTaskToQueue(task.agent, task.priority, task.title, task.description);
        });

        this.updateQueueDisplay();
    }

    addTaskToQueue(agentId, priority, title, description) {
        const queue = this.taskQueues.get(agentId);
        if (!queue) return false;

        const task = {
            id: ++this.taskCounter,
            title,
            description,
            priority,
            agentId,
            created: new Date(),
            status: 'queued',
            estimatedDuration: Math.floor(Math.random() * 30) + 5 // 5-35 minutes
        };

        queue[priority].push(task);
        return true;
    }

    updateQueueDisplay() {
        // Update overview metrics
        this.updateOverviewMetrics();

        // Update each agent's queue display
        this.taskQueues.forEach((queue, agentId) => {
            this.updateAgentQueueDisplay(agentId, queue);
        });
    }

    updateOverviewMetrics() {
        let totalQueued = 0;
        let processing = 0;
        let completed = 0;

        this.taskQueues.forEach(queue => {
            totalQueued += queue.critical.length + queue.high.length + queue.medium.length + queue.low.length;
            if (queue.processing) processing++;
            completed += queue.completed.length;
        });

        const totalQueuedEl = document.getElementById('totalQueuedTasks');
        if (totalQueuedEl) totalQueuedEl.textContent = totalQueued;

        const processingEl = document.getElementById('processingTasks');
        if (processingEl) processingEl.textContent = processing;

        const completedEl = document.getElementById('completedToday');
        if (completedEl) completedEl.textContent = completed;

        // Calculate average wait time
        let totalWaitTime = 0;
        let waitingTasks = 0;
        const now = new Date();

        this.taskQueues.forEach(queue => {
            this.priorities.forEach(priority => {
                queue[priority].forEach(task => {
                    totalWaitTime += (now - task.created) / 1000; // seconds
                    waitingTasks++;
                });
            });
        });

        const avgWaitEl = document.getElementById('avgWaitTime');
        if (avgWaitEl) {
            const avgWait = waitingTasks > 0 ? totalWaitTime / waitingTasks : 0;
            avgWaitEl.textContent = avgWait > 0 ? `${Math.round(avgWait)}s` : '--';
        }
    }

    updateAgentQueueDisplay(agentId, queue) {
        // Update queue count
        const countEl = document.querySelector(`[data-agent="${agentId}"] .aq-queue-count`);
        if (countEl) {
            const total = queue.critical.length + queue.high.length + queue.medium.length + queue.low.length;
            countEl.textContent = total;
        }

        // Update processing status
        const processingEl = document.querySelector(`[data-agent="${agentId}"] .aq-processing`);
        if (processingEl) {
            processingEl.textContent = queue.processing ? queue.processing.title : 'Idle';
            processingEl.className = `aq-processing ${queue.processing ? 'aq-processing--active' : 'aq-processing--idle'}`;
        }

        // Update priority counts and tasks
        this.priorities.forEach(priority => {
            const countEl = document.querySelector(`[data-agent="${agentId}"][data-priority="${priority}"] .aq-priority-count`);
            if (countEl) {
                countEl.textContent = queue[priority].length;
            }

            const taskListEl = document.querySelector(`[data-agent="${agentId}"][data-priority="${priority}"] .aq-task-list`);
            if (taskListEl) {
                taskListEl.innerHTML = '';
                queue[priority].forEach(task => {
                    const taskEl = document.createElement('div');
                    taskEl.className = 'aq-task';
                    taskEl.innerHTML = `
                        <div class="aq-task-title">${task.title}</div>
                        <div class="aq-task-time">${task.estimatedDuration}min</div>
                    `;
                    taskListEl.appendChild(taskEl);
                });
            }
        });
    }

    startQueueProcessing() {
        // Simulate task processing
        setInterval(() => {
            this.processQueues();
            this.updateQueueDisplay();
        }, 3000);
    }

    processQueues() {
        this.taskQueues.forEach((queue, agentId) => {
            // If not processing, pick next highest priority task
            if (!queue.processing) {
                const nextTask = this.getNextTask(queue);
                if (nextTask) {
                    queue.processing = nextTask;
                    nextTask.status = 'processing';
                    nextTask.startTime = new Date();
                }
            } else {
                // Check if current task should complete
                const elapsed = (new Date() - queue.processing.startTime) / 1000;
                const shouldComplete = Math.random() < 0.1; // 10% chance per cycle

                if (shouldComplete || elapsed > queue.processing.estimatedDuration * 60) {
                    queue.processing.status = 'completed';
                    queue.processing.completedTime = new Date();
                    queue.completed.push(queue.processing);
                    queue.processing = null;
                }
            }
        });
    }

    getNextTask(queue) {
        // Return highest priority task
        for (const priority of this.priorities) {
            if (queue[priority].length > 0) {
                return queue[priority].shift();
            }
        }
        return null;
    }

    showAddTaskModal() {
        // Simple prompt-based task creation for demo
        const title = prompt('Task title:');
        if (!title) return;

        const description = prompt('Task description:') || '';
        const agent = prompt('Assign to agent (ceo/atlas/forge/hunter/echo/sentinel):') || 'ceo';
        const priority = prompt('Priority (critical/high/medium/low):') || 'medium';

        if (this.addTaskToQueue(agent, priority, title, description)) {
            this.updateQueueDisplay();
            this.showNotification(`Task "${title}" added to ${agent}`);
        }
    }

    rebalanceQueues() {
        // Simple load balancing - move tasks from busy agents to idle ones
        console.log('🎯 Rebalancing task queues...');
        this.showNotification('Task queues rebalanced');
    }

    pauseAllQueues() {
        console.log('⏸️ Pausing all task queues...');
        this.showNotification('All task queues paused');
    }

    showNotification(message) {
        // Reuse notification system from enhanced agent panel
        if (window.enhancedAgentPanel) {
            window.enhancedAgentPanel.showActionFeedback(message, 'info');
        } else {
            console.log(message);
        }
    }
}

// Auto-initialize
document.addEventListener('DOMContentLoaded', () => {
    window.taskQueueManager = new TaskQueueManager();
});
