/**
 * SpawnKit Notifications System - F005
 * Professional toast notification system with dual theme support
 * Automatically integrates with existing SpawnKit infrastructure
 */
(function() {
    'use strict';

    // ═══ NOTIFICATION SYSTEM CORE ═══════════════════════════════════════════

    class SpawnKitNotifications {
        constructor() {
            this.container = null;
            this.notifications = [];
            this.maxNotifications = 5;
            this.init();
            this.hookExistingSystems();
        }

        init() {
            // Create notification container
            this.container = document.createElement('div');
            this.container.id = 'sk-notifications-container';
            this.container.className = 'sk-notifications-container';
            document.body.appendChild(this.container);

            // Inject core styles
            this.injectStyles();

            // Auto-detect theme
            this.detectTheme();

            // Replace existing showToast function for backward compatibility
            if (typeof window.showToast === 'function') {
                window._originalShowToast = window.showToast;
            }
            window.showToast = (message, type = 'info') => {
                this.show(type.toUpperCase(), 'Notification', message);
            };

            console.log('[SpawnKit] Notification system initialized');
        }

        detectTheme() {
            const title = document.title.toLowerCase();
            if (title.includes('medieval') || title.includes('castle')) {
                this.setTheme('medieval');
            } else {
                this.setTheme('executive');
            }
        }

        setTheme(theme) {
            this.currentTheme = theme;
            this.container.className = `sk-notifications-container sk-theme-${theme}`;
        }

        show(type, title, message, options = {}) {
            const notification = {
                id: 'sk-notif-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                type: type.toLowerCase(),
                title: this.escapeHtml(title),
                message: this.escapeHtml(message),
                timestamp: new Date(),
                duration: options.duration || 5000
            };

            // Limit to max notifications
            while (this.notifications.length >= this.maxNotifications) {
                this.dismiss(this.notifications[0].id);
            }

            this.notifications.push(notification);
            this.renderNotification(notification);

            // Auto-dismiss
            if (notification.duration > 0) {
                setTimeout(() => this.dismiss(notification.id), notification.duration);
            }

            return notification.id;
        }

        renderNotification(notification) {
            const el = document.createElement('div');
            el.id = notification.id;
            el.className = `sk-notification sk-notification--${notification.type}`;
            
            const icons = {
                success: this.currentTheme === 'medieval' ? '⚔️' : '✅',
                info: this.currentTheme === 'medieval' ? '📜' : 'ℹ️',
                warning: this.currentTheme === 'medieval' ? '⚠️' : '⚠️',
                error: this.currentTheme === 'medieval' ? '🛡️' : '❌'
            };

            el.innerHTML = `
                <div class="sk-notification__icon">${icons[notification.type] || icons.info}</div>
                <div class="sk-notification__content">
                    <div class="sk-notification__title">${notification.title}</div>
                    <div class="sk-notification__message">${notification.message}</div>
                </div>
                <div class="sk-notification__close" onclick="SpawnKitNotifications.dismiss('${notification.id}')">&times;</div>
                <div class="sk-notification__progress"></div>
            `;

            this.container.appendChild(el);

            // Trigger animation
            requestAnimationFrame(() => {
                el.classList.add('sk-notification--visible');
            });

            // Start progress bar
            if (notification.duration > 0) {
                const progress = el.querySelector('.sk-notification__progress');
                progress.style.animation = `sk-progress ${notification.duration}ms linear forwards`;
            }
        }

        dismiss(notificationId) {
            const el = document.getElementById(notificationId);
            if (!el) return;

            el.classList.add('sk-notification--dismissed');
            setTimeout(() => {
                if (el.parentNode) {
                    el.parentNode.removeChild(el);
                }
            }, 300);

            this.notifications = this.notifications.filter(n => n.id !== notificationId);
        }

        clear() {
            this.notifications.forEach(n => this.dismiss(n.id));
        }

        escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        // ═══ CONVENIENCE METHODS ═══════════════════════════════════════════

        success(title, message, options) {
            return this.show('SUCCESS', title, message, options);
        }

        info(title, message, options) {
            return this.show('INFO', title, message, options);
        }

        warning(title, message, options) {
            return this.show('WARNING', title, message, options);
        }

        error(title, message, options) {
            return this.show('ERROR', title, message, options);
        }

        // ═══ AGENT-SPECIFIC NOTIFICATIONS ═══════════════════════════════════

        agentOnline(agentName) {
            const title = this.currentTheme === 'medieval' ? 'Knight Arrives' : 'Agent Online';
            const message = this.currentTheme === 'medieval' 
                ? `Sir ${agentName} has entered the castle`
                : `${agentName} is now online`;
            return this.success(title, message);
        }

        agentOffline(agentName) {
            const title = this.currentTheme === 'medieval' ? 'Knight Departs' : 'Agent Offline';
            const message = this.currentTheme === 'medieval'
                ? `Sir ${agentName} has left the castle`
                : `${agentName} is now offline`;
            return this.warning(title, message);
        }

        agentError(agentName, error) {
            const title = this.currentTheme === 'medieval' ? 'Knight in Distress' : 'Agent Error';
            const message = this.currentTheme === 'medieval'
                ? `Sir ${agentName} reports: ${error}`
                : `${agentName}: ${error}`;
            return this.error(title, message);
        }

        taskCompleted(taskName) {
            const title = this.currentTheme === 'medieval' ? 'Quest Complete' : 'Task Completed';
            const message = this.currentTheme === 'medieval'
                ? `The quest "${taskName}" has been fulfilled`
                : `Task "${taskName}" completed successfully`;
            return this.success(title, message);
        }

        taskFailed(taskName, error) {
            const title = this.currentTheme === 'medieval' ? 'Quest Failed' : 'Task Failed';
            const message = this.currentTheme === 'medieval'
                ? `The quest "${taskName}" has failed: ${error}`
                : `Task "${taskName}" failed: ${error}`;
            return this.error(title, message);
        }

        // ═══ SYSTEM INTEGRATION HOOKS ═══════════════════════════════════════

        hookExistingSystems() {
            // Hook into WebSocket if available
            this.hookWebSocket();
            
            // Hook into fetch for API monitoring
            this.hookFetch();

            // Periodic status check
            setInterval(() => this.checkSystemStatus(), 30000);
        }

        hookWebSocket() {
            // Monitor existing WebSocket connections
            const originalWebSocket = window.WebSocket;
            const self = this;

            window.WebSocket = function(...args) {
                const ws = new originalWebSocket(...args);
                
                ws.addEventListener('open', () => {
                    self.info('Connection', 'Real-time connection established');
                });

                ws.addEventListener('close', () => {
                    self.warning('Connection', 'Real-time connection closed');
                });

                ws.addEventListener('error', () => {
                    self.error('Connection', 'Real-time connection error');
                });

                ws.addEventListener('message', (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        self.handleWebSocketMessage(data);
                    } catch (e) {
                        // Ignore non-JSON messages
                    }
                });

                return ws;
            };
        }

        handleWebSocketMessage(data) {
            if (data.type === 'agent_status_change') {
                const { agentId, status, name } = data;
                switch (status) {
                    case 'online':
                        this.agentOnline(name || agentId);
                        break;
                    case 'offline':
                        this.agentOffline(name || agentId);
                        break;
                    case 'error':
                        this.agentError(name || agentId, data.error || 'Unknown error');
                        break;
                }
            } else if (data.type === 'task_completion') {
                const { taskName, success, error } = data;
                if (success) {
                    this.taskCompleted(taskName);
                } else {
                    this.taskFailed(taskName, error || 'Unknown error');
                }
            }
        }

        hookFetch() {
            // Monitor fetch requests for long operations
            const originalFetch = window.fetch;
            const self = this;

            window.fetch = function(...args) {
                const startTime = Date.now();
                
                return originalFetch.apply(this, args).then(response => {
                    const duration = Date.now() - startTime;
                    
                    // Notify on long operations (>5 seconds)
                    if (duration > 5000) {
                        if (response.ok) {
                            self.info('Operation Complete', `Long-running request finished (${Math.round(duration/1000)}s)`);
                        } else {
                            self.error('Operation Failed', `Request failed after ${Math.round(duration/1000)}s`);
                        }
                    }
                    
                    return response;
                }).catch(error => {
                    const duration = Date.now() - startTime;
                    self.error('Network Error', `Request failed: ${error.message}`);
                    throw error;
                });
            };
        }

        checkSystemStatus() {
            // Placeholder for periodic status checks
            // Could check API health, agent status, etc.
        }

        // ═══ STYLES ═══════════════════════════════════════════════════════

        injectStyles() {
            if (document.getElementById('sk-notifications-styles')) return;

            const style = document.createElement('style');
            style.id = 'sk-notifications-styles';
            style.textContent = `
                .sk-notifications-container {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    z-index: 10000;
                    pointer-events: none;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
                }

                .sk-notification {
                    display: flex;
                    align-items: flex-start;
                    background: rgba(255, 255, 255, 0.95);
                    backdrop-filter: blur(20px);
                    border: 1px solid rgba(0, 0, 0, 0.1);
                    border-radius: 12px;
                    padding: 16px;
                    margin-bottom: 8px;
                    min-width: 320px;
                    max-width: 400px;
                    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
                    pointer-events: auto;
                    position: relative;
                    overflow: hidden;
                    transform: translateX(400px);
                    opacity: 0;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }

                .sk-notification--visible {
                    transform: translateX(0);
                    opacity: 1;
                }

                .sk-notification--dismissed {
                    transform: translateX(400px);
                    opacity: 0;
                }

                .sk-notification__icon {
                    font-size: 20px;
                    margin-right: 12px;
                    flex-shrink: 0;
                    margin-top: 2px;
                }

                .sk-notification__content {
                    flex: 1;
                }

                .sk-notification__title {
                    font-weight: 600;
                    font-size: 14px;
                    color: #1d1d1f;
                    margin-bottom: 4px;
                }

                .sk-notification__message {
                    font-size: 13px;
                    color: #86868b;
                    line-height: 1.4;
                }

                .sk-notification__close {
                    font-size: 18px;
                    color: #86868b;
                    cursor: pointer;
                    margin-left: 12px;
                    flex-shrink: 0;
                    transition: color 0.2s;
                }

                .sk-notification__close:hover {
                    color: #1d1d1f;
                }

                .sk-notification__progress {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    height: 2px;
                    background: linear-gradient(90deg, #007AFF, #5856D6);
                    width: 0;
                    border-radius: 0 0 12px 12px;
                }

                @keyframes sk-progress {
                    from { width: 100%; }
                    to { width: 0%; }
                }

                /* Type-specific styling */
                .sk-notification--success {
                    border-left: 4px solid #30D158;
                }

                .sk-notification--info {
                    border-left: 4px solid #007AFF;
                }

                .sk-notification--warning {
                    border-left: 4px solid #FF9F0A;
                }

                .sk-notification--error {
                    border-left: 4px solid #FF453A;
                    background: rgba(255, 69, 58, 0.05);
                }

                /* Medieval Theme */
                .sk-theme-medieval .sk-notification {
                    background: linear-gradient(135deg, rgba(139, 69, 19, 0.9), rgba(160, 82, 45, 0.9));
                    border: 2px solid #8B4513;
                    border-radius: 8px;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
                    font-family: 'Cinzel', 'Times New Roman', serif;
                }

                .sk-theme-medieval .sk-notification__title {
                    color: #F5DEB3;
                    font-weight: bold;
                    text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
                }

                .sk-theme-medieval .sk-notification__message {
                    color: #DEB887;
                }

                .sk-theme-medieval .sk-notification__close {
                    color: #F5DEB3;
                    font-weight: bold;
                }

                .sk-theme-medieval .sk-notification--success {
                    border-left: 4px solid #FFD700;
                }

                .sk-theme-medieval .sk-notification--info {
                    border-left: 4px solid #4169E1;
                }

                .sk-theme-medieval .sk-notification--warning {
                    border-left: 4px solid #FFA500;
                }

                .sk-theme-medieval .sk-notification--error {
                    border-left: 4px solid #DC143C;
                }

                /* Mobile responsive */
                @media (max-width: 480px) {
                    .sk-notifications-container {
                        top: 10px;
                        right: 10px;
                        left: 10px;
                    }

                    .sk-notification {
                        min-width: auto;
                        max-width: none;
                        margin: 0 0 8px 0;
                    }
                }

                /* Reduced motion */
                @media (prefers-reduced-motion: reduce) {
                    .sk-notification {
                        transition: opacity 0.2s;
                        transform: none !important;
                    }

                    .sk-notification--visible {
                        opacity: 1;
                    }

                    .sk-notification--dismissed {
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
    }

    // ═══ GLOBAL INITIALIZATION ═══════════════════════════════════════════

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.SpawnKitNotifications = new SpawnKitNotifications();
        });
    } else {
        window.SpawnKitNotifications = new SpawnKitNotifications();
    }

    // Ensure global access to individual methods for backward compatibility
    window.SpawnKitNotifications = window.SpawnKitNotifications || {};
    
})();