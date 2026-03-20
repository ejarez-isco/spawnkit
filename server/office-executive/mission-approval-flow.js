/**
 * Mission Approval Flow — SpawnKit Executive Office
 * 
 * Provides inline mission approval buttons and handles mission lifecycle:
 * - Brainstorm presentation with approval buttons
 * - Mission creation with Telegram topic integration
 * - Task tracking with granular updates
 * - 3D house visualization status sync
 * 
 * Integration Points:
 * - Mission Desk (mission-desk.js)
 * - Mission Control (modules/mission-control.js) 
 * - 3D Mission Houses (mission-houses.js)
 * - Backend API (/api/oc/missions/*)
 */
(function() {
    'use strict';

    var LOG_PREFIX = '[MissionApproval]';
    function log() { console.log.apply(console, [LOG_PREFIX].concat(Array.prototype.slice.call(arguments))); }
    function warn() { console.warn.apply(console, [LOG_PREFIX].concat(Array.prototype.slice.call(arguments))); }
    function err() { console.error.apply(console, [LOG_PREFIX].concat(Array.prototype.slice.call(arguments))); }

    // ── Mission Approval States ──────────────────────────────────────
    var APPROVAL_STATES = {
        PENDING: 'pending',
        APPROVED: 'approved', 
        CANCELLED: 'cancelled',
        EXECUTING: 'executing',
        COMPLETED: 'completed'
    };

    // ── Core Mission Approval API ────────────────────────────────────
    var MissionApproval = {
        // Render approval buttons for a brainstorm response
        renderApprovalButtons: function(brainstormData, containerId) {
            var container = document.getElementById(containerId);
            if (!container) {
                warn('Container not found:', containerId);
                return;
            }

            var approvalHtml = `
                <div class="ma-approval-section" data-brainstorm-id="${brainstormData.id || 'temp'}">
                    <div class="ma-approval-header">
                        <h3>🎯 Mission Proposal</h3>
                        <div class="ma-confidence ma-confidence--${brainstormData.confidence || 'medium'}">
                            ${this.getConfidenceIcon(brainstormData.confidence)} ${brainstormData.confidence || 'Medium'} Confidence
                        </div>
                    </div>
                    
                    <div class="ma-mission-preview">
                        <div class="ma-mission-goal">${this.esc(brainstormData.goal || brainstormData.name || 'Mission Goal')}</div>
                        <div class="ma-mission-description">${this.esc(brainstormData.description || '')}</div>
                        
                        ${brainstormData.tasks && brainstormData.tasks.length ? `
                            <div class="ma-task-preview">
                                <div class="ma-task-count">${brainstormData.tasks.length} tasks identified</div>
                                <div class="ma-task-list">
                                    ${brainstormData.tasks.slice(0, 3).map(task => `
                                        <div class="ma-task-item">
                                            <span class="ma-task-icon">📋</span>
                                            <span class="ma-task-text">${this.esc(task.text || task.name || task)}</span>
                                        </div>
                                    `).join('')}
                                    ${brainstormData.tasks.length > 3 ? `
                                        <div class="ma-task-more">+ ${brainstormData.tasks.length - 3} more tasks</div>
                                    ` : ''}
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div class="ma-approval-actions">
                        <button class="ma-btn ma-btn--approve" onclick="MissionApproval.approveMission('${brainstormData.id || 'temp'}')">
                            <span class="ma-btn-icon">✅</span>
                            <span class="ma-btn-text">Approve & Create</span>
                        </button>
                        <button class="ma-btn ma-btn--cancel" onclick="MissionApproval.cancelMission('${brainstormData.id || 'temp'}')">
                            <span class="ma-btn-icon">❌</span>
                            <span class="ma-btn-text">Cancel</span>
                        </button>
                    </div>
                </div>
            `;

            container.innerHTML = approvalHtml;
            log('Rendered approval buttons for brainstorm:', brainstormData.id);
        },

        // Approve mission and create 3D house
        approveMission: function(brainstormId) {
            log('Approving mission:', brainstormId);
            
            // Get brainstorm data from cache/storage
            var brainstormData = this.getBrainstormData(brainstormId);
            if (!brainstormData) {
                this.showError('Mission data not found. Please try again.');
                return;
            }

            // Update UI to show executing state
            this.updateApprovalState(brainstormId, APPROVAL_STATES.APPROVED);

            // Create mission via API
            this.createMission(brainstormData)
                .then(function(mission) {
                    log('Mission created successfully:', mission.id);
                    MissionApproval.updateApprovalState(brainstormId, APPROVAL_STATES.EXECUTING);
                    
                    // Create 3D mission house
                    if (window.MissionHouses && window.MissionHouses.addHouse) {
                        window.MissionHouses.addHouse(mission);
                        log('3D mission house created for:', mission.id);
                    }

                    // Redirect to mission topic/chat if available
                    if (mission.telegramTopicId) {
                        MissionApproval.redirectToMissionTopic(mission);
                    } else if (window.openMissionControl) {
                        window.openMissionControl(mission.id);
                    }
                })
                .catch(function(error) {
                    err('Failed to create mission:', error);
                    MissionApproval.updateApprovalState(brainstormId, APPROVAL_STATES.PENDING);
                    MissionApproval.showError('Failed to create mission: ' + error.message);
                });
        },

        // Cancel mission
        cancelMission: function(brainstormId) {
            log('Cancelling mission:', brainstormId);
            this.updateApprovalState(brainstormId, APPROVAL_STATES.CANCELLED);
            
            // Hide approval section after animation
            setTimeout(function() {
                var section = document.querySelector('[data-brainstorm-id="' + brainstormId + '"]');
                if (section) {
                    section.style.opacity = '0';
                    section.style.transform = 'scale(0.95)';
                    setTimeout(function() { section.remove(); }, 300);
                }
            }, 100);
        },

        // Create mission via backend API
        createMission: function(brainstormData) {
            var apiUrl = window.OC_API_URL || window.location.origin;
            var missionPayload = {
                name: brainstormData.name || brainstormData.goal || 'New Mission',
                description: brainstormData.description || brainstormData.goal || '',
                goal: brainstormData.goal || brainstormData.name || '',
                tasks: brainstormData.tasks || [],
                agents: brainstormData.agents || ['Sycopa'],
                icon: brainstormData.icon || this.selectMissionIcon(brainstormData),
                source: 'executive_approval',
                create_telegram_topic: true, // Request Telegram topic creation
                metadata: {
                    brainstormId: brainstormData.id,
                    confidence: brainstormData.confidence,
                    approvedAt: new Date().toISOString()
                }
            };

            return fetch(apiUrl + '/api/oc/missions/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(missionPayload)
            })
            .then(function(response) {
                if (!response.ok) throw new Error('HTTP ' + response.status);
                return response.json();
            })
            .then(function(data) {
                if (!data.ok) throw new Error(data.error || 'Unknown error');
                return data.mission;
            });
        },

        // ── UI State Management ──────────────────────────────────────
        updateApprovalState: function(brainstormId, state) {
            var section = document.querySelector('[data-brainstorm-id="' + brainstormId + '"]');
            if (!section) return;

            var actions = section.querySelector('.ma-approval-actions');
            if (!actions) return;

            switch(state) {
                case APPROVAL_STATES.APPROVED:
                    actions.innerHTML = `
                        <div class="ma-status ma-status--approved">
                            <span class="ma-status-icon">⏳</span>
                            <span class="ma-status-text">Creating mission...</span>
                        </div>
                    `;
                    section.classList.add('ma-approved');
                    break;

                case APPROVAL_STATES.EXECUTING:
                    actions.innerHTML = `
                        <div class="ma-status ma-status--executing">
                            <span class="ma-status-icon">🚀</span>
                            <span class="ma-status-text">Mission active!</span>
                            <button class="ma-btn ma-btn--secondary ma-btn--small" onclick="window.openMissionControl && window.openMissionControl()">
                                View Progress
                            </button>
                        </div>
                    `;
                    section.classList.add('ma-executing');
                    break;

                case APPROVAL_STATES.CANCELLED:
                    actions.innerHTML = `
                        <div class="ma-status ma-status--cancelled">
                            <span class="ma-status-icon">❌</span>
                            <span class="ma-status-text">Mission cancelled</span>
                        </div>
                    `;
                    section.classList.add('ma-cancelled');
                    break;
            }
        },

        showError: function(message) {
            // Use existing toast system if available
            if (window.showToast) {
                window.showToast('❌ ' + message, 'error');
            } else if (window.Exec && window.Exec.showToast) {
                window.Exec.showToast('❌ ' + message);
            } else {
                alert('Error: ' + message);
            }
        },

        // ── Helper Functions ──────────────────────────────────────────
        getBrainstormData: function(brainstormId) {
            // Try to get from cache/storage
            try {
                var cached = sessionStorage.getItem('ma-brainstorm-' + brainstormId);
                if (cached) return JSON.parse(cached);
            } catch(e) {}
            
            // Fallback - try to extract from DOM
            return this.extractBrainstormFromDOM(brainstormId);
        },

        cacheBrainstormData: function(brainstormId, data) {
            try {
                sessionStorage.setItem('ma-brainstorm-' + brainstormId, JSON.stringify(data));
            } catch(e) { warn('Failed to cache brainstorm data:', e); }
        },

        extractBrainstormFromDOM: function(brainstormId) {
            var section = document.querySelector('[data-brainstorm-id="' + brainstormId + '"]');
            if (!section) return null;

            var goalEl = section.querySelector('.ma-mission-goal');
            var descEl = section.querySelector('.ma-mission-description');
            var taskItems = section.querySelectorAll('.ma-task-item .ma-task-text');

            return {
                id: brainstormId,
                name: goalEl ? goalEl.textContent : null,
                goal: goalEl ? goalEl.textContent : null,
                description: descEl ? descEl.textContent : null,
                tasks: Array.from(taskItems).map(function(item) {
                    return { text: item.textContent, status: 'pending' };
                })
            };
        },

        selectMissionIcon: function(brainstormData) {
            var MISSION_ICONS = ['🌐','📱','🎮','🛡️','🔮','📦','🎯','⚗️','🗂️','🚀','💎','🏗️'];
            var text = (brainstormData.name || brainstormData.goal || '').toLowerCase();
            
            if (text.includes('build') || text.includes('develop')) return '🏗️';
            if (text.includes('research') || text.includes('analyze')) return '🔍';
            if (text.includes('design') || text.includes('create')) return '🎨';
            if (text.includes('test') || text.includes('debug')) return '🧪';
            if (text.includes('deploy') || text.includes('launch')) return '🚀';
            
            return MISSION_ICONS[Math.floor(Math.random() * MISSION_ICONS.length)];
        },

        getConfidenceIcon: function(confidence) {
            switch(confidence) {
                case 'high': return '🟢';
                case 'medium': return '🟡';
                case 'low': return '🔴';
                default: return '🟡';
            }
        },

        redirectToMissionTopic: function(mission) {
            if (mission.telegramTopicId && window.parent) {
                // Try to redirect to Telegram topic
                var topicUrl = 'https://t.me/c/' + Math.abs(mission.telegramGroupId || -1003753447849).toString() + '/' + mission.telegramTopicId;
                log('Redirecting to Telegram topic:', topicUrl);
                window.parent.postMessage({
                    type: 'redirect_to_topic',
                    url: topicUrl,
                    missionId: mission.id
                }, '*');
            }
        },

        esc: function(s) {
            return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
        }
    };

    // ── CSS Styles ────────────────────────────────────────────────────
    var style = document.createElement('style');
    style.textContent = `
        .ma-approval-section {
            margin: 24px 0;
            padding: 20px;
            background: var(--bg-secondary, rgba(255,255,255,0.06));
            border: 1px solid var(--border-medium, rgba(255,255,255,0.12));
            border-radius: 16px;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .ma-approval-section.ma-approved {
            border-color: #30D158;
            background: rgba(48, 209, 88, 0.08);
        }

        .ma-approval-section.ma-executing {
            border-color: #007AFF;
            background: rgba(0, 122, 255, 0.08);
        }

        .ma-approval-section.ma-cancelled {
            border-color: #FF453A;
            background: rgba(255, 69, 58, 0.08);
            opacity: 0.6;
        }

        .ma-approval-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 16px;
            gap: 12px;
        }

        .ma-approval-header h3 {
            font-size: 16px;
            font-weight: 700;
            color: var(--text-primary, #FFFFFF);
            margin: 0;
        }

        .ma-confidence {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 4px 10px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 600;
        }

        .ma-confidence--high {
            background: rgba(48, 209, 88, 0.15);
            color: #30D158;
        }

        .ma-confidence--medium {
            background: rgba(255, 214, 10, 0.15);
            color: #FFD60A;
        }

        .ma-confidence--low {
            background: rgba(255, 69, 58, 0.15);
            color: #FF453A;
        }

        .ma-mission-preview {
            margin-bottom: 20px;
        }

        .ma-mission-goal {
            font-size: 15px;
            font-weight: 600;
            color: var(--text-primary, #FFFFFF);
            margin-bottom: 8px;
            line-height: 1.4;
        }

        .ma-mission-description {
            font-size: 13px;
            color: var(--text-secondary, rgba(255,255,255,0.7));
            line-height: 1.5;
            margin-bottom: 16px;
        }

        .ma-task-preview {
            background: rgba(0,0,0,0.2);
            border-radius: 12px;
            padding: 12px;
        }

        .ma-task-count {
            font-size: 12px;
            font-weight: 600;
            color: var(--text-tertiary, rgba(255,255,255,0.5));
            margin-bottom: 8px;
        }

        .ma-task-list {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .ma-task-item {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 12px;
            color: var(--text-secondary, rgba(255,255,255,0.8));
        }

        .ma-task-icon {
            font-size: 14px;
            flex-shrink: 0;
        }

        .ma-task-text {
            flex: 1;
            line-height: 1.3;
        }

        .ma-task-more {
            font-size: 11px;
            color: var(--text-tertiary, rgba(255,255,255,0.5));
            font-style: italic;
            margin-top: 4px;
        }

        .ma-approval-actions {
            display: flex;
            gap: 12px;
            align-items: center;
        }

        .ma-btn {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 10px 18px;
            border-radius: 12px;
            border: none;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
            font-family: inherit;
        }

        .ma-btn:hover {
            transform: translateY(-1px);
        }

        .ma-btn:active {
            transform: scale(0.98);
        }

        .ma-btn--approve {
            background: #30D158;
            color: #FFFFFF;
        }

        .ma-btn--approve:hover {
            background: #28CD4F;
            box-shadow: 0 4px 12px rgba(48, 209, 88, 0.3);
        }

        .ma-btn--cancel {
            background: rgba(255,255,255,0.1);
            color: var(--text-secondary, rgba(255,255,255,0.8));
            border: 1px solid var(--border-medium, rgba(255,255,255,0.2));
        }

        .ma-btn--cancel:hover {
            background: rgba(255,255,255,0.15);
            color: var(--text-primary, #FFFFFF);
        }

        .ma-btn--secondary {
            background: var(--exec-blue, #007AFF);
            color: #FFFFFF;
        }

        .ma-btn--secondary:hover {
            background: #0056CC;
        }

        .ma-btn--small {
            padding: 6px 12px;
            font-size: 12px;
        }

        .ma-status {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 0;
        }

        .ma-status-icon {
            font-size: 16px;
        }

        .ma-status-text {
            font-size: 14px;
            font-weight: 600;
        }

        .ma-status--approved .ma-status-text {
            color: #30D158;
        }

        .ma-status--executing .ma-status-text {
            color: #007AFF;
        }

        .ma-status--cancelled .ma-status-text {
            color: #FF453A;
        }

        /* Responsive adjustments */
        @media (max-width: 600px) {
            .ma-approval-section {
                margin: 16px 0;
                padding: 16px;
            }

            .ma-approval-header {
                flex-direction: column;
                align-items: flex-start;
                gap: 8px;
            }

            .ma-approval-actions {
                flex-direction: column;
                width: 100%;
            }

            .ma-btn {
                justify-content: center;
                width: 100%;
            }
        }
    `;
    document.head.appendChild(style);

    // ── Global Export ─────────────────────────────────────────────────
    window.MissionApproval = MissionApproval;

    log('Mission Approval Flow initialized');

})();