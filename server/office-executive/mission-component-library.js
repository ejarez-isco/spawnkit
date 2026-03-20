/**
 * Mission Component Library — Reusable SpawnKit mission management components
 * 
 * Provides exportable, framework-agnostic components for mission UX patterns:
 * - Mission cards and lists
 * - Task tracking components
 * - Status indicators and progress bars
 * - Chat integration components
 * - Approval flow widgets
 * 
 * Can be used across different SpawnKit themes and external projects.
 * Follows modern web component patterns with vanilla JS for maximum compatibility.
 */
(function() {
    'use strict';

    var LOG_PREFIX = '[MissionComponents]';
    function log() { console.log.apply(console, [LOG_PREFIX].concat(Array.prototype.slice.call(arguments))); }

    // ── Component Registry ────────────────────────────────────────────
    var components = {};

    // ── Utility Functions ─────────────────────────────────────────────
    function esc(s) {
        return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    function fmt(text) {
        return esc(text)
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    function timeAgo(timestamp) {
        if (!timestamp) return '—';
        var now = Date.now();
        var time = new Date(timestamp).getTime();
        var diff = now - time;
        var seconds = Math.floor(diff / 1000);
        var minutes = Math.floor(seconds / 60);
        var hours = Math.floor(minutes / 60);
        var days = Math.floor(hours / 24);

        if (days > 0) return days + 'd ago';
        if (hours > 0) return hours + 'h ago';
        if (minutes > 0) return minutes + 'm ago';
        return 'Just now';
    }

    function duration(ms) {
        if (!ms) return '0s';
        var seconds = Math.floor(ms / 1000);
        var minutes = Math.floor(seconds / 60);
        var hours = Math.floor(minutes / 60);

        if (hours > 0) return hours + 'h ' + (minutes % 60) + 'm';
        if (minutes > 0) return minutes + 'm ' + (seconds % 60) + 's';
        return seconds + 's';
    }

    // ── Mission Card Component ────────────────────────────────────────
    components.MissionCard = function(mission, options) {
        options = options || {};
        var className = 'mc-mission-card ' + (options.className || '');
        var theme = options.theme || 'default';

        var statusConfig = {
            pending: { color: '#8E8E93', icon: '⏳', label: 'Pending' },
            active: { color: '#30D158', icon: '🚀', label: 'Active' },
            completing: { color: '#FF9F0A', icon: '⚡', label: 'Completing' },
            completed: { color: '#007AFF', icon: '✅', label: 'Completed' },
            error: { color: '#FF453A', icon: '❌', label: 'Error' },
            archived: { color: '#636366', icon: '📦', label: 'Archived' }
        };

        var status = statusConfig[mission.status] || statusConfig.pending;
        var progress = mission.progress || 0;
        var taskCount = mission.tasks ? mission.tasks.length : 0;
        var completedTasks = mission.tasks ? mission.tasks.filter(t => t.status === 'completed').length : 0;

        return `
            <div class="${className}" data-mission-id="${mission.id}" data-theme="${theme}">
                <div class="mc-card-header">
                    <div class="mc-card-icon">${mission.icon || '🎯'}</div>
                    <div class="mc-card-info">
                        <div class="mc-card-title">${esc(mission.name)}</div>
                        <div class="mc-card-meta">
                            <span class="mc-status" style="color: ${status.color}">
                                ${status.icon} ${status.label}
                            </span>
                            ${taskCount > 0 ? `<span class="mc-task-count">${completedTasks}/${taskCount} tasks</span>` : ''}
                        </div>
                    </div>
                    ${options.actions ? `<div class="mc-card-actions">${options.actions}</div>` : ''}
                </div>
                
                ${mission.description ? `
                    <div class="mc-card-description">${fmt(mission.description)}</div>
                ` : ''}

                ${taskCount > 0 ? `
                    <div class="mc-card-progress">
                        <div class="mc-progress-bar">
                            <div class="mc-progress-fill" style="width: ${Math.round((completedTasks / taskCount) * 100)}%; background-color: ${status.color}"></div>
                        </div>
                        <div class="mc-progress-text">${Math.round((completedTasks / taskCount) * 100)}% complete</div>
                    </div>
                ` : ''}

                <div class="mc-card-footer">
                    <div class="mc-card-agents">
                        ${mission.agents ? mission.agents.map(agent => `<span class="mc-agent-badge">${agent}</span>`).join('') : ''}
                    </div>
                    <div class="mc-card-time">${timeAgo(mission.created || mission.updated)}</div>
                </div>
            </div>
        `;
    };

    // ── Task List Component ───────────────────────────────────────────
    components.TaskList = function(tasks, options) {
        options = options || {};
        var className = 'mc-task-list ' + (options.className || '');
        var editable = options.editable || false;

        if (!tasks || tasks.length === 0) {
            return `<div class="${className}"><div class="mc-task-empty">No tasks yet.</div></div>`;
        }

        var tasksHtml = tasks.map(function(task, index) {
            var statusIcon = task.status === 'completed' ? '✅' :
                           task.status === 'active' ? '🔄' :
                           task.status === 'error' ? '❌' : '⏳';
            
            var statusClass = 'mc-task-status--' + (task.status || 'pending');

            return `
                <div class="mc-task-item ${statusClass}" data-task-id="${task.id || index}">
                    ${editable ? `
                        <button class="mc-task-toggle" onclick="MissionComponents.toggleTask('${task.id || index}')">
                            ${statusIcon}
                        </button>
                    ` : `<span class="mc-task-icon">${statusIcon}</span>`}
                    
                    <div class="mc-task-content">
                        <div class="mc-task-text">${fmt(task.text || task.name || 'Untitled task')}</div>
                        ${task.description ? `<div class="mc-task-description">${fmt(task.description)}</div>` : ''}
                        ${task.assignedAgent ? `<div class="mc-task-agent">Assigned to: ${esc(task.assignedAgent)}</div>` : ''}
                    </div>

                    ${task.subtasks && task.subtasks.length > 0 ? `
                        <div class="mc-task-subtasks">
                            ${task.subtasks.map(subtask => `
                                <div class="mc-subtask">
                                    <span class="mc-subtask-icon">${subtask.status === 'completed' ? '✅' : '○'}</span>
                                    <span class="mc-subtask-text">${esc(subtask.text)}</span>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}

                    <div class="mc-task-meta">
                        ${task.updated ? `<span class="mc-task-time">${timeAgo(task.updated)}</span>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        return `<div class="${className}">${tasksHtml}</div>`;
    };

    // ── Status Badge Component ────────────────────────────────────────
    components.StatusBadge = function(status, options) {
        options = options || {};
        var className = 'mc-status-badge ' + (options.className || '');
        var size = options.size || 'medium';

        var statusConfig = {
            pending: { color: '#8E8E93', bg: 'rgba(142,142,147,0.1)', icon: '⏳', label: 'Pending' },
            active: { color: '#30D158', bg: 'rgba(48,209,88,0.1)', icon: '🚀', label: 'Active' },
            completing: { color: '#FF9F0A', bg: 'rgba(255,159,10,0.1)', icon: '⚡', label: 'Completing' },
            completed: { color: '#007AFF', bg: 'rgba(0,122,255,0.1)', icon: '✅', label: 'Completed' },
            error: { color: '#FF453A', bg: 'rgba(255,69,58,0.1)', icon: '❌', label: 'Error' },
            archived: { color: '#636366', bg: 'rgba(99,99,102,0.1)', icon: '📦', label: 'Archived' }
        };

        var config = statusConfig[status] || statusConfig.pending;
        var sizeClass = 'mc-badge--' + size;

        return `
            <span class="${className} ${sizeClass}" 
                  data-status="${status}"
                  style="color: ${config.color}; background-color: ${config.bg}; border-color: ${config.color};">
                <span class="mc-badge-icon">${config.icon}</span>
                <span class="mc-badge-text">${config.label}</span>
            </span>
        `;
    };

    // ── Progress Ring Component ───────────────────────────────────────
    components.ProgressRing = function(progress, options) {
        options = options || {};
        var size = options.size || 48;
        var strokeWidth = options.strokeWidth || 4;
        var className = 'mc-progress-ring ' + (options.className || '');
        var color = options.color || '#007AFF';
        var backgroundColor = options.backgroundColor || 'rgba(255,255,255,0.1)';

        var radius = (size - strokeWidth) / 2;
        var circumference = 2 * Math.PI * radius;
        var strokeDasharray = circumference;
        var strokeDashoffset = circumference - (progress / 100) * circumference;

        return `
            <div class="${className}" style="width: ${size}px; height: ${size}px;">
                <svg width="${size}" height="${size}" style="transform: rotate(-90deg);">
                    <circle cx="${size/2}" cy="${size/2}" r="${radius}"
                            fill="transparent"
                            stroke="${backgroundColor}"
                            stroke-width="${strokeWidth}"/>
                    <circle cx="${size/2}" cy="${size/2}" r="${radius}"
                            fill="transparent"
                            stroke="${color}"
                            stroke-width="${strokeWidth}"
                            stroke-dasharray="${strokeDasharray}"
                            stroke-dashoffset="${strokeDashoffset}"
                            stroke-linecap="round"
                            style="transition: stroke-dashoffset 0.3s ease;"/>
                </svg>
                <div class="mc-progress-text" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: ${size/4}px; font-weight: 600; color: ${color};">
                    ${Math.round(progress)}%
                </div>
            </div>
        `;
    };

    // ── Chat Bubble Component ─────────────────────────────────────────
    components.ChatBubble = function(message, options) {
        options = options || {};
        var className = 'mc-chat-bubble ' + (options.className || '');
        var type = options.type || 'ai'; // 'ai' or 'user'
        var theme = options.theme || 'default';

        var avatar = options.avatar || (type === 'ai' ? '🤖' : '👤');
        var alignment = type === 'user' ? 'right' : 'left';
        var bubbleClass = 'mc-bubble--' + type;

        return `
            <div class="${className} mc-bubble--${alignment}" data-type="${type}" data-theme="${theme}">
                ${type === 'ai' ? `<div class="mc-bubble-avatar">${avatar}</div>` : ''}
                <div class="mc-bubble-content ${bubbleClass}">
                    <div class="mc-bubble-text">${fmt(message.text || message.content || '')}</div>
                    <div class="mc-bubble-meta">
                        <span class="mc-bubble-time">${timeAgo(message.timestamp || message.created)}</span>
                        ${message.agent ? `<span class="mc-bubble-agent">${esc(message.agent)}</span>` : ''}
                    </div>
                </div>
                ${type === 'user' ? `<div class="mc-bubble-avatar">${avatar}</div>` : ''}
            </div>
        `;
    };

    // ── Agent List Component ──────────────────────────────────────────
    components.AgentList = function(agents, options) {
        options = options || {};
        var className = 'mc-agent-list ' + (options.className || '');
        var layout = options.layout || 'horizontal'; // 'horizontal' or 'vertical'
        var size = options.size || 'medium';

        if (!agents || agents.length === 0) {
            return `<div class="${className}"><div class="mc-agents-empty">No agents assigned.</div></div>`;
        }

        var agentsHtml = agents.map(function(agent) {
            var statusIcon = agent.status === 'active' ? '🟢' :
                           agent.status === 'busy' ? '🟡' : '⚪';

            return `
                <div class="mc-agent-item mc-agent--${size}" data-agent-id="${agent.id || agent}">
                    <div class="mc-agent-avatar">
                        ${agent.avatar || '👤'}
                        <div class="mc-agent-status">${statusIcon}</div>
                    </div>
                    <div class="mc-agent-info">
                        <div class="mc-agent-name">${esc(agent.name || agent)}</div>
                        ${agent.role ? `<div class="mc-agent-role">${esc(agent.role)}</div>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        return `<div class="${className} mc-agents--${layout}">${agentsHtml}</div>`;
    };

    // ── Mission Timeline Component ────────────────────────────────────
    components.Timeline = function(events, options) {
        options = options || {};
        var className = 'mc-timeline ' + (options.className || '');
        var maxEvents = options.maxEvents || 10;

        if (!events || events.length === 0) {
            return `<div class="${className}"><div class="mc-timeline-empty">No events yet.</div></div>`;
        }

        var eventsHtml = events.slice(0, maxEvents).map(function(event) {
            var eventType = event.type || 'info';
            var iconMap = {
                created: '🎯',
                started: '🚀',
                task_completed: '✅',
                task_failed: '❌',
                agent_joined: '👤',
                comment: '💬',
                status_change: '🔄',
                info: 'ℹ️'
            };
            var icon = iconMap[eventType] || iconMap.info;

            return `
                <div class="mc-timeline-item mc-timeline--${eventType}">
                    <div class="mc-timeline-icon">${icon}</div>
                    <div class="mc-timeline-content">
                        <div class="mc-timeline-text">${fmt(event.text || event.description)}</div>
                        <div class="mc-timeline-meta">
                            <span class="mc-timeline-time">${timeAgo(event.timestamp || event.created)}</span>
                            ${event.agent ? `<span class="mc-timeline-agent">${esc(event.agent)}</span>` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        return `<div class="${className}">${eventsHtml}</div>`;
    };

    // ── Quick Stats Component ─────────────────────────────────────────
    components.QuickStats = function(mission, options) {
        options = options || {};
        var className = 'mc-quick-stats ' + (options.className || '');
        var layout = options.layout || 'grid'; // 'grid' or 'inline'

        var taskCount = mission.tasks ? mission.tasks.length : 0;
        var completedTasks = mission.tasks ? mission.tasks.filter(t => t.status === 'completed').length : 0;
        var agentCount = mission.agents ? mission.agents.length : 0;
        var elapsedTime = mission.created ? Date.now() - new Date(mission.created).getTime() : 0;

        var stats = [
            { icon: '📋', label: 'Tasks', value: `${completedTasks}/${taskCount}` },
            { icon: '👥', label: 'Agents', value: agentCount },
            { icon: '⏱️', label: 'Duration', value: duration(elapsedTime) },
            { icon: '📊', label: 'Progress', value: taskCount > 0 ? Math.round((completedTasks / taskCount) * 100) + '%' : '0%' }
        ];

        var statsHtml = stats.map(function(stat) {
            return `
                <div class="mc-stat-item">
                    <div class="mc-stat-icon">${stat.icon}</div>
                    <div class="mc-stat-info">
                        <div class="mc-stat-value">${stat.value}</div>
                        <div class="mc-stat-label">${stat.label}</div>
                    </div>
                </div>
            `;
        }).join('');

        return `<div class="${className} mc-stats--${layout}">${statsHtml}</div>`;
    };

    // ── Component Event Handlers ──────────────────────────────────────
    var MissionComponents = {
        // Toggle task completion
        toggleTask: function(taskId) {
            var taskEl = document.querySelector('[data-task-id="' + taskId + '"]');
            if (!taskEl) return;

            var isCompleted = taskEl.classList.contains('mc-task-status--completed');
            var newStatus = isCompleted ? 'pending' : 'completed';
            
            taskEl.className = taskEl.className.replace(/mc-task-status--\w+/, 'mc-task-status--' + newStatus);
            
            var toggleBtn = taskEl.querySelector('.mc-task-toggle');
            if (toggleBtn) {
                toggleBtn.textContent = newStatus === 'completed' ? '✅' : '⏳';
            }

            // Emit event for listeners
            var event = new CustomEvent('task-toggled', {
                detail: { taskId: taskId, status: newStatus }
            });
            document.dispatchEvent(event);

            log('Task toggled:', taskId, newStatus);
        },

        // Render component to element
        render: function(componentName, data, options, targetElement) {
            if (!components[componentName]) {
                console.error('Component not found:', componentName);
                return;
            }

            var html = components[componentName](data, options);
            
            if (typeof targetElement === 'string') {
                targetElement = document.getElementById(targetElement);
            }
            
            if (targetElement) {
                targetElement.innerHTML = html;
            } else {
                console.error('Target element not found');
            }
        },

        // Get component HTML without rendering
        get: function(componentName, data, options) {
            if (!components[componentName]) {
                console.error('Component not found:', componentName);
                return '';
            }
            return components[componentName](data, options);
        },

        // Register custom component
        register: function(name, componentFn) {
            components[name] = componentFn;
            log('Registered component:', name);
        },

        // Get list of available components
        list: function() {
            return Object.keys(components);
        }
    };

    // ── Component Styles ──────────────────────────────────────────────
    var style = document.createElement('style');
    style.textContent = `
        /* Mission Card */
        .mc-mission-card {
            background: var(--bg-secondary, rgba(255,255,255,0.06));
            border: 1px solid var(--border-medium, rgba(255,255,255,0.12));
            border-radius: 12px;
            padding: 16px;
            margin-bottom: 12px;
            transition: all 0.2s ease;
            position: relative;
        }
        .mc-mission-card:hover {
            border-color: var(--exec-blue, #007AFF);
            transform: translateY(-1px);
        }
        .mc-card-header {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            margin-bottom: 12px;
        }
        .mc-card-icon {
            font-size: 24px;
            flex-shrink: 0;
        }
        .mc-card-info {
            flex: 1;
            min-width: 0;
        }
        .mc-card-title {
            font-size: 15px;
            font-weight: 600;
            color: var(--text-primary, #FFFFFF);
            margin-bottom: 4px;
            line-height: 1.3;
        }
        .mc-card-meta {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 12px;
        }
        .mc-status {
            font-weight: 500;
        }
        .mc-task-count {
            color: var(--text-secondary, rgba(255,255,255,0.7));
        }
        .mc-card-actions {
            flex-shrink: 0;
        }
        .mc-card-description {
            font-size: 13px;
            line-height: 1.4;
            color: var(--text-secondary, rgba(255,255,255,0.8));
            margin-bottom: 12px;
        }
        .mc-card-progress {
            margin: 12px 0;
        }
        .mc-progress-bar {
            height: 4px;
            background: rgba(255,255,255,0.1);
            border-radius: 2px;
            overflow: hidden;
            margin-bottom: 4px;
        }
        .mc-progress-fill {
            height: 100%;
            border-radius: 2px;
            transition: width 0.3s ease;
        }
        .mc-progress-text {
            font-size: 11px;
            color: var(--text-tertiary, rgba(255,255,255,0.6));
            text-align: right;
        }
        .mc-card-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 12px;
        }
        .mc-card-agents {
            display: flex;
            gap: 6px;
        }
        .mc-agent-badge {
            background: rgba(0,122,255,0.1);
            color: #007AFF;
            padding: 2px 6px;
            border-radius: 6px;
            font-size: 10px;
            font-weight: 500;
        }
        .mc-card-time {
            font-size: 11px;
            color: var(--text-tertiary, rgba(255,255,255,0.6));
        }

        /* Task List */
        .mc-task-list {
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .mc-task-item {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            padding: 10px;
            background: rgba(0,0,0,0.2);
            border-radius: 8px;
            transition: background 0.2s ease;
        }
        .mc-task-item:hover {
            background: rgba(0,0,0,0.3);
        }
        .mc-task-status--completed {
            opacity: 0.6;
        }
        .mc-task-status--completed .mc-task-text {
            text-decoration: line-through;
        }
        .mc-task-toggle {
            background: none;
            border: none;
            font-size: 16px;
            cursor: pointer;
            padding: 0;
            width: 20px;
            text-align: center;
        }
        .mc-task-icon {
            font-size: 16px;
            width: 20px;
            text-align: center;
            flex-shrink: 0;
        }
        .mc-task-content {
            flex: 1;
            min-width: 0;
        }
        .mc-task-text {
            font-size: 13px;
            line-height: 1.4;
            color: var(--text-primary, #FFFFFF);
            margin-bottom: 2px;
        }
        .mc-task-description {
            font-size: 12px;
            color: var(--text-secondary, rgba(255,255,255,0.7));
            margin-bottom: 4px;
        }
        .mc-task-agent {
            font-size: 11px;
            color: var(--exec-blue, #007AFF);
        }
        .mc-task-subtasks {
            margin-top: 6px;
            padding-left: 12px;
        }
        .mc-subtask {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 11px;
            color: var(--text-secondary, rgba(255,255,255,0.7));
            margin-bottom: 2px;
        }
        .mc-task-meta {
            font-size: 10px;
            color: var(--text-tertiary, rgba(255,255,255,0.5));
            margin-top: 4px;
        }
        .mc-task-empty {
            text-align: center;
            padding: 20px;
            color: var(--text-tertiary, rgba(255,255,255,0.5));
            font-size: 13px;
        }

        /* Status Badge */
        .mc-status-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 4px 8px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 500;
            border: 1px solid transparent;
            white-space: nowrap;
        }
        .mc-badge--small {
            padding: 2px 6px;
            font-size: 10px;
        }
        .mc-badge--large {
            padding: 6px 12px;
            font-size: 12px;
        }
        .mc-badge-icon {
            font-size: 1.1em;
        }

        /* Progress Ring */
        .mc-progress-ring {
            position: relative;
            display: inline-block;
        }

        /* Chat Bubble */
        .mc-chat-bubble {
            display: flex;
            gap: 8px;
            margin-bottom: 12px;
            max-width: 80%;
        }
        .mc-bubble--right {
            align-self: flex-end;
            flex-direction: row-reverse;
        }
        .mc-bubble-avatar {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: rgba(255,255,255,0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            flex-shrink: 0;
        }
        .mc-bubble-content {
            max-width: 100%;
        }
        .mc-bubble--ai {
            background: rgba(255,255,255,0.06);
            border: 1px solid rgba(255,255,255,0.12);
            border-radius: 16px 16px 16px 4px;
            padding: 10px 12px;
        }
        .mc-bubble--user {
            background: var(--exec-blue, #007AFF);
            color: #FFFFFF;
            border-radius: 16px 16px 4px 16px;
            padding: 10px 12px;
        }
        .mc-bubble-text {
            font-size: 14px;
            line-height: 1.4;
            margin-bottom: 4px;
        }
        .mc-bubble-meta {
            display: flex;
            gap: 8px;
            font-size: 11px;
            opacity: 0.7;
        }

        /* Agent List */
        .mc-agent-list {
            display: flex;
            gap: 8px;
        }
        .mc-agents--vertical {
            flex-direction: column;
        }
        .mc-agent-item {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .mc-agents--vertical .mc-agent-item {
            padding: 8px;
            background: rgba(255,255,255,0.04);
            border-radius: 8px;
        }
        .mc-agent-avatar {
            position: relative;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: rgba(255,255,255,0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            flex-shrink: 0;
        }
        .mc-agent--small .mc-agent-avatar {
            width: 24px;
            height: 24px;
            font-size: 12px;
        }
        .mc-agent--large .mc-agent-avatar {
            width: 40px;
            height: 40px;
            font-size: 20px;
        }
        .mc-agent-status {
            position: absolute;
            bottom: -2px;
            right: -2px;
            font-size: 8px;
        }
        .mc-agent-info {
            min-width: 0;
        }
        .mc-agent-name {
            font-size: 12px;
            font-weight: 500;
            color: var(--text-primary, #FFFFFF);
            line-height: 1.2;
        }
        .mc-agent-role {
            font-size: 10px;
            color: var(--text-secondary, rgba(255,255,255,0.7));
            line-height: 1.2;
        }
        .mc-agents-empty {
            text-align: center;
            padding: 12px;
            color: var(--text-tertiary, rgba(255,255,255,0.5));
            font-size: 12px;
        }

        /* Timeline */
        .mc-timeline {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        .mc-timeline-item {
            display: flex;
            gap: 10px;
        }
        .mc-timeline-icon {
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: rgba(255,255,255,0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            flex-shrink: 0;
        }
        .mc-timeline-content {
            flex: 1;
            min-width: 0;
        }
        .mc-timeline-text {
            font-size: 13px;
            line-height: 1.4;
            color: var(--text-primary, #FFFFFF);
            margin-bottom: 2px;
        }
        .mc-timeline-meta {
            display: flex;
            gap: 8px;
            font-size: 11px;
            color: var(--text-tertiary, rgba(255,255,255,0.6));
        }
        .mc-timeline-empty {
            text-align: center;
            padding: 20px;
            color: var(--text-tertiary, rgba(255,255,255,0.5));
            font-size: 13px;
        }

        /* Quick Stats */
        .mc-quick-stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
            gap: 12px;
        }
        .mc-stats--inline {
            display: flex;
            gap: 16px;
            overflow-x: auto;
        }
        .mc-stat-item {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 10px 12px;
            background: rgba(255,255,255,0.04);
            border-radius: 8px;
            min-width: 0;
        }
        .mc-stats--inline .mc-stat-item {
            flex-shrink: 0;
        }
        .mc-stat-icon {
            font-size: 18px;
            flex-shrink: 0;
        }
        .mc-stat-info {
            min-width: 0;
        }
        .mc-stat-value {
            font-size: 15px;
            font-weight: 600;
            color: var(--text-primary, #FFFFFF);
            line-height: 1.2;
        }
        .mc-stat-label {
            font-size: 11px;
            color: var(--text-secondary, rgba(255,255,255,0.7));
            line-height: 1.2;
        }

        /* Responsive adjustments */
        @media (max-width: 600px) {
            .mc-mission-card {
                padding: 12px;
            }
            .mc-card-header {
                flex-direction: column;
                gap: 8px;
                align-items: flex-start;
            }
            .mc-card-actions {
                width: 100%;
            }
            .mc-quick-stats {
                grid-template-columns: repeat(2, 1fr);
            }
            .mc-agents--horizontal {
                flex-wrap: wrap;
            }
        }
    `;
    document.head.appendChild(style);

    // ── Global Export ─────────────────────────────────────────────────
    window.MissionComponents = MissionComponents;

    // Also export individual components for direct access
    window.MissionComponents.components = components;

    log('Mission Component Library loaded');

})();