// Smart Notification System v1.7.0
// Intelligent alerts, notification center, and priority-based messaging

class SmartNotificationSystem {
    constructor() {
        this.notifications = [];
        this.settings = {
            sound: true,
            desktop: true,
            filters: ['all'],
            priority: 'medium'
        };
        this.notificationId = 0;
        this.init();
    }

    init() {
        this.createNotificationCenter();
        this.setupNotificationPanel();
        this.startNotificationEngine();
        this.setupEventListeners();
        console.log('[v1.7.0] Smart Notification System initialized');
    }

    createNotificationCenter() {
        // Add notification button to header
        const header = document.querySelector('.tqp-header') || document.querySelector('.gap-header');
        if (!header) return;

        const notificationBtn = document.createElement('button');
        notificationBtn.className = 'notification-bell';
        notificationBtn.innerHTML = `
            🔔
            <span class="notification-badge" id="notificationBadge">0</span>
        `;
        notificationBtn.onclick = () => this.toggleNotificationPanel();

        header.appendChild(notificationBtn);
    }

    setupNotificationPanel() {
        // Create sliding notification panel
        const panel = document.createElement('div');
        panel.className = 'notification-panel';
        panel.id = 'notificationPanel';
        panel.innerHTML = `
            <div class="np-header">
                <h3 class="np-title">🔔 Notifications</h3>
                <div class="np-actions">
                    <button class="np-btn np-btn--clear" onclick="window.smartNotifications.clearAll()">Clear All</button>
                    <button class="np-btn np-btn--settings" onclick="window.smartNotifications.openSettings()">⚙️</button>
                </div>
            </div>
            <div class="np-filters">
                <button class="np-filter active" data-filter="all">All</button>
                <button class="np-filter" data-filter="critical">Critical</button>
                <button class="np-filter" data-filter="system">System</button>
                <button class="np-filter" data-filter="task">Tasks</button>
                <button class="np-filter" data-filter="agent">Agents</button>
            </div>
            <div class="np-list" id="notificationList">
                <div class="np-empty">No notifications yet</div>
            </div>
        `;

        document.body.appendChild(panel);
        this.bindFilterControls();
    }

    setupEventListeners() {
        // Listen to existing events and create notifications
        document.addEventListener('click', (e) => {
            if (e.target.matches('.action-btn--restart')) {
                const agentId = e.target.closest('[data-agent]')?.dataset.agent;
                this.notify('Agent restarted', `${agentId} has been restarted successfully`, 'system', 'info');
            }
            if (e.target.matches('.gap-btn--start-all')) {
                this.notify('Fleet started', 'All agents have been started', 'system', 'success');
            }
            if (e.target.matches('.tqp-btn--add')) {
                this.notify('Task created', 'New task added to queue', 'task', 'info');
            }
        });

        // Simulate some real-time notifications
        this.simulateNotifications();
    }

    startNotificationEngine() {
        // Check for notification-worthy events
        setInterval(() => {
            this.checkSystemHealth();
            this.checkTaskDeadlines();
            this.checkAgentPerformance();
        }, 15000); // Every 15 seconds
    }

    notify(title, message, category = 'system', priority = 'info', options = {}) {
        const notification = {
            id: ++this.notificationId,
            title,
            message,
            category,
            priority,
            timestamp: new Date(),
            read: false,
            actions: options.actions || []
        };

        this.notifications.unshift(notification);
        this.updateNotificationBadge();
        this.displayToast(notification);
        this.updateNotificationPanel();

        // Desktop notification if enabled
        if (this.settings.desktop && this.shouldNotify(priority)) {
            this.showDesktopNotification(notification);
        }

        // Sound if enabled
        if (this.settings.sound && this.shouldNotify(priority)) {
            this.playNotificationSound(priority);
        }

        return notification.id;
    }

    shouldNotify(priority) {
        const priorityLevels = { low: 0, info: 1, medium: 2, high: 3, critical: 4 };
        const settingLevel = priorityLevels[this.settings.priority] || 1;
        const notificationLevel = priorityLevels[priority] || 1;
        return notificationLevel >= settingLevel;
    }

    displayToast(notification) {
        const toast = document.createElement('div');
        toast.className = `notification-toast notification-toast--${notification.priority}`;
        toast.innerHTML = `
            <div class="nt-icon">${this.getNotificationIcon(notification.category)}</div>
            <div class="nt-content">
                <div class="nt-title">${notification.title}</div>
                <div class="nt-message">${notification.message}</div>
            </div>
            <button class="nt-close" onclick="this.parentElement.remove()">×</button>
        `;

        // Position toast
        toast.style.cssText = `
            position: fixed;
            top: ${20 + document.querySelectorAll('.notification-toast').length * 80}px;
            right: 20px;
            z-index: 10000;
            animation: slideInRight 0.3s ease-out;
        `;

        document.body.appendChild(toast);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease-in';
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    getNotificationIcon(category) {
        const icons = {
            system: '⚙️',
            task: '📋',
            agent: '🤖',
            critical: '🚨',
            success: '✅',
            warning: '⚠️',
            error: '❌'
        };
        return icons[category] || '📢';
    }

    updateNotificationBadge() {
        const badge = document.getElementById('notificationBadge');
        if (badge) {
            const unreadCount = this.notifications.filter(n => !n.read).length;
            badge.textContent = unreadCount;
            badge.style.display = unreadCount > 0 ? 'block' : 'none';
        }
    }

    updateNotificationPanel() {
        const list = document.getElementById('notificationList');
        if (!list) return;

        const activeFilter = document.querySelector('.np-filter.active')?.dataset.filter || 'all';
        const filteredNotifications = activeFilter === 'all' 
            ? this.notifications 
            : this.notifications.filter(n => n.category === activeFilter);

        if (filteredNotifications.length === 0) {
            list.innerHTML = '<div class="np-empty">No notifications</div>';
            return;
        }

        list.innerHTML = filteredNotifications.map(notification => `
            <div class="notification-item ${notification.read ? 'notification-item--read' : ''}" data-id="${notification.id}">
                <div class="ni-header">
                    <span class="ni-icon">${this.getNotificationIcon(notification.category)}</span>
                    <span class="ni-title">${notification.title}</span>
                    <span class="ni-time">${this.formatTimeAgo(notification.timestamp)}</span>
                </div>
                <div class="ni-message">${notification.message}</div>
                <div class="ni-actions">
                    ${notification.actions.map(action => `
                        <button class="ni-action" onclick="window.smartNotifications.executeAction('${action.id}', ${notification.id})">${action.label}</button>
                    `).join('')}
                    <button class="ni-dismiss" onclick="window.smartNotifications.dismissNotification(${notification.id})">Dismiss</button>
                </div>
            </div>
        `).join('');
    }

    toggleNotificationPanel() {
        const panel = document.getElementById('notificationPanel');
        if (!panel) return;

        const isOpen = panel.classList.contains('notification-panel--open');
        panel.classList.toggle('notification-panel--open', !isOpen);

        if (!isOpen) {
            // Mark all as read when opening
            this.notifications.forEach(n => n.read = true);
            this.updateNotificationBadge();
            this.updateNotificationPanel();
        }
    }

    bindFilterControls() {
        document.addEventListener('click', (e) => {
            if (e.target.matches('.np-filter')) {
                document.querySelectorAll('.np-filter').forEach(btn => btn.classList.remove('active'));
                e.target.classList.add('active');
                this.updateNotificationPanel();
            }
        });
    }

    checkSystemHealth() {
        // Simulate system health checks
        if (Math.random() < 0.05) { // 5% chance
            this.notify('System Alert', 'High CPU usage detected on Forge', 'system', 'medium', {
                actions: [
                    { id: 'restart_forge', label: 'Restart Forge' },
                    { id: 'check_logs', label: 'Check Logs' }
                ]
            });
        }
    }

    checkTaskDeadlines() {
        // Check for overdue tasks
        if (window.taskQueueManager) {
            const now = new Date();
            let overdueFound = false;
            
            window.taskQueueManager.taskQueues.forEach((queue, agentId) => {
                ['critical', 'high'].forEach(priority => {
                    queue[priority].forEach(task => {
                        const age = (now - task.created) / (1000 * 60); // minutes
                        if (age > task.estimatedDuration && !overdueFound) {
                            this.notify('Task Overdue', `${task.title} is taking longer than expected`, 'task', 'high');
                            overdueFound = true;
                        }
                    });
                });
            });
        }
    }

    checkAgentPerformance() {
        // Check for performance issues
        if (window.enhancedAgentPanel && Math.random() < 0.03) { // 3% chance
            this.notify('Performance Alert', 'Sentinel CPU usage above 85%', 'agent', 'medium');
        }
    }

    simulateNotifications() {
        // Add some sample notifications for demo
        setTimeout(() => {
            this.notify('Welcome!', 'Smart Notification System is now active', 'system', 'info');
        }, 2000);

        setTimeout(() => {
            this.notify('Task Completed', 'Strategic Review has been completed by ApoMac', 'task', 'info');
        }, 8000);

        setTimeout(() => {
            this.notify('New User Signup', 'Enterprise customer signed up for Pro plan', 'system', 'high');
        }, 15000);
    }

    formatTimeAgo(timestamp) {
        const now = new Date();
        const diff = Math.floor((now - timestamp) / 1000);
        
        if (diff < 60) return 'now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
        return `${Math.floor(diff / 86400)}d`;
    }

    dismissNotification(id) {
        this.notifications = this.notifications.filter(n => n.id !== id);
        this.updateNotificationPanel();
        this.updateNotificationBadge();
    }

    clearAll() {
        this.notifications = [];
        this.updateNotificationPanel();
        this.updateNotificationBadge();
    }

    executeAction(actionId, notificationId) {
        console.log(`Executing action ${actionId} for notification ${notificationId}`);
        this.notify('Action Executed', `Performed action: ${actionId}`, 'system', 'info');
    }

    openSettings() {
        alert('Notification settings would open here');
    }

    showDesktopNotification(notification) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(notification.title, {
                body: notification.message,
                icon: '/favicon.ico'
            });
        }
    }

    playNotificationSound(priority) {
        // Simple audio feedback
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const frequency = priority === 'critical' ? 800 : priority === 'high' ? 600 : 400;
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    }
}

// Auto-initialize
document.addEventListener('DOMContentLoaded', () => {
    window.smartNotifications = new SmartNotificationSystem();
    
    // Request desktop notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
});
