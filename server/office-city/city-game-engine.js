/**
 * Office City Game Engine
 * Handles agent action system - polling sessions and mapping actions to zones
 * This is an IIFE (Immediately Invoked Function Expression) for browser compatibility
 */
(function() {
    'use strict';
    
    // Action to zone mapping configuration
    var ACTION_CONFIG = {
        coding: { 
            zone: 'studio', 
            emoji: '💻', 
            aura: 0x3B82F6, 
            label: 'Coding at Studio', 
            particle: 'sparks' 
        },
        debugging: { 
            zone: 'studio', 
            emoji: '🔧', 
            aura: 0xEF4444, 
            label: 'Debugging', 
            particle: 'sparks' 
        },
        reviewing: { 
            zone: 'security', 
            emoji: '📋', 
            aura: 0x8B5CF6, 
            label: 'Code Review', 
            particle: 'scan' 
        },
        researching: { 
            zone: 'lab', 
            emoji: '📊', 
            aura: 0x06B6D4, 
            label: 'Analyzing Data', 
            particle: 'data' 
        },
        communicating: { 
            zone: 'comms', 
            emoji: '📡', 
            aura: 0x10B981, 
            label: 'Broadcasting', 
            particle: null 
        },
        planning: { 
            zone: 'hq', 
            emoji: '📐', 
            aura: 0xF59E0B, 
            label: 'Strategy Meeting', 
            particle: 'glow' 
        },
        deploying: { 
            zone: 'street', 
            emoji: '🚀', 
            aura: 0x22C55E, 
            label: 'Deploying to Prod', 
            particle: 'confetti' 
        },
        guarding: { 
            zone: 'security', 
            emoji: '🔒', 
            aura: 0x7C3AED, 
            label: 'Security Patrol', 
            particle: null 
        },
        working: { 
            zone: 'studio', 
            emoji: '⚡', 
            aura: 0xF97316, 
            label: 'In the Zone', 
            particle: null 
        },
        idle: { 
            zone: 'lounge', 
            emoji: '☕', 
            aura: null, 
            label: 'Coffee Break', 
            particle: null 
        },
        error: { 
            zone: 'security', 
            emoji: '🚨', 
            aura: 0xDC2626, 
            label: 'Incident Response', 
            particle: 'alert' 
        }
    };
    
    // Zone position coordinates
    var ZONE_POSITIONS = {
        hq: { x: 0, z: 0 },
        studio: { x: 15, z: 10 },
        lab: { x: -15, z: 10 },
        comms: { x: 10, z: -15 },
        security: { x: -10, z: -15 },
        lounge: { x: 0, z: 20 },
        hub: { x: -8, z: 18 },
        street: { x: 5, z: 15 },
        parking: { x: 12, z: -5 }
    };
    
    // City agents definition
    var CITY_AGENTS = {
        sycopa: { 
            name: 'Sycopa', 
            title: 'CEO', 
            icon: '🏢', 
            vehicle: null, 
            zone: 'hq' 
        },
        forge: { 
            name: 'Forge', 
            title: 'CTO', 
            icon: '🔧', 
            vehicle: 'pickup', 
            zone: 'studio' 
        },
        hunter: { 
            name: 'Hunter', 
            title: 'CRO', 
            icon: '💰', 
            vehicle: 'sports', 
            zone: 'street' 
        },
        echo: { 
            name: 'Echo', 
            title: 'CMO', 
            icon: '📢', 
            vehicle: 'bicycle', 
            zone: 'comms' 
        },
        atlas: { 
            name: 'Atlas', 
            title: 'COO', 
            icon: '📊', 
            vehicle: 'suv', 
            zone: 'lab' 
        },
        sentinel: { 
            name: 'Sentinel', 
            title: 'Auditor', 
            icon: '🔒', 
            vehicle: 'police', 
            zone: 'security' 
        }
    };
    
    // Game engine state
    var pollingInterval = null;
    var isPolling = false;
    var lastSessionData = {};
    var agentStates = {};
    var movementTweens = {};
    var pollingFrequency = 5000; // 5 seconds
    
    /**
     * Poll the sessions API and update agent states
     */
    function pollSessions() {
        if (!window.cityApp) {
            console.warn('CityApp not available yet, skipping poll');
            return;
        }
        
        fetch('/api/oc/sessions')
            .then(function(response) {
                if (!response.ok) {
                    throw new Error('Failed to fetch sessions: ' + response.status);
                }
                return response.json();
            })
            .then(function(data) {
                processSessionData(data);
            })
            .catch(function(error) {
                console.error('Error polling sessions:', error);
                // Don't show toast for every error to avoid spam
                if (error.message.indexOf('Failed to fetch') === -1) {
                    if (window.cityApp) {
                        window.cityApp.showToast('Session polling error', 'warning');
                    }
                }
            });
    }
    
    /**
     * Process session data and update agents
     */
    function processSessionData(sessionData) {
        var sessions = sessionData.sessions || [];
        
        // Track which agents we've seen in this update
        var activeAgents = new Set();
        
        sessions.forEach(function(session) {
            var agentId = extractAgentId(session);
            var action = extractAction(session);
            
            if (agentId && CITY_AGENTS[agentId]) {
                activeAgents.add(agentId);
                
                // Check if action changed
                var previousState = agentStates[agentId];
                if (!previousState || previousState.action !== action) {
                    updateAgentAction(agentId, action);
                }
            }
        });
        
        // Set inactive agents to idle
        Object.keys(CITY_AGENTS).forEach(function(agentId) {
            if (!activeAgents.has(agentId)) {
                var previousState = agentStates[agentId];
                if (!previousState || previousState.action !== 'idle') {
                    updateAgentAction(agentId, 'idle');
                }
            }
        });
        
        lastSessionData = sessionData;
    }
    
    /**
     * Extract agent ID from session data
     */
    function extractAgentId(session) {
        // Try to match agent names from session label or runtime info
        var sessionText = (session.label || '').toLowerCase();
        var runtimeText = (session.runtime || '').toLowerCase();
        var fullText = sessionText + ' ' + runtimeText;
        
        // Look for agent names in the text
        for (var agentId in CITY_AGENTS) {
            var agentName = CITY_AGENTS[agentId].name.toLowerCase();
            if (fullText.indexOf(agentName) !== -1) {
                return agentId;
            }
        }
        
        // Fallback: try to match by session type or patterns
        if (fullText.indexOf('main') !== -1) {
            return 'sycopa'; // CEO handles main sessions
        }
        
        return null;
    }
    
    /**
     * Extract action from session data
     */
    function extractAction(session) {
        var sessionText = (session.label || '').toLowerCase();
        var runtimeText = (session.runtime || '').toLowerCase();
        var fullText = sessionText + ' ' + runtimeText;
        
        // Check for action keywords in order of priority
        var actionPatterns = {
            error: ['error', 'failed', 'exception', 'crash'],
            debugging: ['debug', 'fix', 'troubleshoot', 'investigate'],
            coding: ['code', 'develop', 'implement', 'build'],
            reviewing: ['review', 'audit', 'check', 'inspect'],
            deploying: ['deploy', 'release', 'publish', 'ship'],
            researching: ['research', 'analyze', 'study', 'data'],
            communicating: ['message', 'chat', 'communicate', 'broadcast'],
            planning: ['plan', 'strategy', 'meeting', 'design'],
            guarding: ['guard', 'security', 'monitor', 'watch'],
            working: ['working', 'busy', 'active', 'processing']
        };
        
        for (var action in actionPatterns) {
            var patterns = actionPatterns[action];
            for (var i = 0; i < patterns.length; i++) {
                if (fullText.indexOf(patterns[i]) !== -1) {
                    return action;
                }
            }
        }
        
        // Default to idle if no action detected
        return 'idle';
    }
    
    /**
     * Update agent action and move to appropriate zone
     */
    function updateAgentAction(agentId, action) {
        var actionConfig = ACTION_CONFIG[action];
        if (!actionConfig) {
            console.warn('Unknown action:', action);
            actionConfig = ACTION_CONFIG.idle;
        }
        
        var agent = CITY_AGENTS[agentId];
        if (!agent) {
            console.warn('Unknown agent:', agentId);
            return;
        }
        
        // Update agent state
        agentStates[agentId] = {
            action: action,
            zone: actionConfig.zone,
            emoji: actionConfig.emoji,
            aura: actionConfig.aura,
            label: actionConfig.label,
            particle: actionConfig.particle,
            lastUpdate: Date.now()
        };
        
        // Move agent to zone
        moveAgentToZone(agentId, actionConfig.zone);
        
        // Update visual indicators
        updateAgentEmoji(agentId, actionConfig.emoji);
        updateAgentAura(agentId, actionConfig.aura);
        
        // Trigger particle effect if specified
        if (actionConfig.particle) {
            triggerParticleEffect(agentId, actionConfig.particle);
        }
        
        console.log('Agent', agent.name, 'action updated:', action, '→', actionConfig.zone);
    }
    
    /**
     * Move agent to specified zone with smooth animation
     */
    function moveAgentToZone(agentId, zoneName) {
        var targetPosition = ZONE_POSITIONS[zoneName];
        if (!targetPosition) {
            console.warn('Unknown zone:', zoneName);
            return;
        }
        
        var agent = window.cityApp.agents.get(agentId);
        if (!agent || !agent.group) {
            // Agent not yet created in 3D scene
            return;
        }
        
        var startPosition = {
            x: agent.group.position.x,
            z: agent.group.position.z
        };
        
        // Cancel any existing movement
        if (movementTweens[agentId]) {
            clearInterval(movementTweens[agentId]);
        }
        
        // Create smooth movement animation
        var duration = 2000; // 2 seconds
        var startTime = Date.now();
        
        movementTweens[agentId] = setInterval(function() {
            var elapsed = Date.now() - startTime;
            var progress = Math.min(elapsed / duration, 1);
            
            // Easing function (ease-out cubic)
            var eased = 1 - Math.pow(1 - progress, 3);
            
            // Interpolate position
            var currentX = startPosition.x + (targetPosition.x - startPosition.x) * eased;
            var currentZ = startPosition.z + (targetPosition.z - startPosition.z) * eased;
            
            agent.group.position.x = currentX;
            agent.group.position.z = currentZ;
            
            // Cleanup when done
            if (progress >= 1) {
                clearInterval(movementTweens[agentId]);
                delete movementTweens[agentId];
                
                // Update agent zone
                agent.zone = zoneName;
                
                // Show toast notification
                var agentData = CITY_AGENTS[agentId];
                var actionState = agentStates[agentId];
                if (window.cityApp) {
                    window.cityApp.showToast(
                        agentData.name + ': ' + actionState.label, 
                        'info'
                    );
                }
            }
        }, 16); // ~60fps
    }
    
    /**
     * Update floating emoji above agent
     */
    function updateAgentEmoji(agentId, emoji) {
        var agent = window.cityApp.agents.get(agentId);
        if (!agent || !agent.group) {
            return;
        }
        
        // Remove existing emoji sprite
        var existingEmoji = agent.group.getObjectByName('emoji-sprite');
        if (existingEmoji) {
            agent.group.remove(existingEmoji);
        }
        
        // Create new emoji sprite
        var canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        var ctx = canvas.getContext('2d');
        
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, 32, 32);
        
        var texture = new THREE.CanvasTexture(canvas);
        var spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        var sprite = new THREE.Sprite(spriteMaterial);
        
        sprite.position.set(0, 3, 0); // Float above agent
        sprite.scale.set(0.8, 0.8, 0.8);
        sprite.name = 'emoji-sprite';
        
        agent.group.add(sprite);
        agent.emoji = emoji;
    }
    
    /**
     * Update aura/glow effect around agent
     */
    function updateAgentAura(agentId, color) {
        var agent = window.cityApp.agents.get(agentId);
        if (!agent || !agent.group) {
            return;
        }
        
        // Remove existing aura
        var existingAura = agent.group.getObjectByName('aura-light');
        if (existingAura) {
            agent.group.remove(existingAura);
        }
        
        // Add new aura if color specified
        if (color !== null && color !== undefined) {
            var auraLight = new THREE.PointLight(color, 0.8, 8);
            auraLight.position.set(0, 2, 0);
            auraLight.name = 'aura-light';
            agent.group.add(auraLight);
            
            agent.aura = color;
        } else {
            agent.aura = null;
        }
    }
    
    /**
     * Trigger particle effect for agent
     */
    function triggerParticleEffect(agentId, particleType) {
        // Placeholder for particle effects
        console.log('Particle effect for', agentId, ':', particleType);
        
        // Could implement various particle systems here:
        // - sparks: coding/debugging effects
        // - scan: security scanning effects  
        // - data: data visualization particles
        // - glow: planning/strategy glow
        // - confetti: deployment celebration
        // - alert: error/incident alerts
    }
    
    /**
     * Start polling sessions
     */
    function startPolling() {
        if (isPolling) {
            console.warn('Already polling sessions');
            return;
        }
        
        isPolling = true;
        
        // Initial poll
        pollSessions();
        
        // Start interval
        pollingInterval = setInterval(pollSessions, pollingFrequency);
        
        console.log('🎮 City Game Engine started polling');
        
        if (window.cityApp) {
            window.cityApp.showToast('Game engine active', 'success');
        }
    }
    
    /**
     * Stop polling sessions
     */
    function stopPolling() {
        if (pollingInterval) {
            clearInterval(pollingInterval);
            pollingInterval = null;
        }
        
        // Clear any active movement tweens
        Object.keys(movementTweens).forEach(function(agentId) {
            clearInterval(movementTweens[agentId]);
            delete movementTweens[agentId];
        });
        
        isPolling = false;
        
        console.log('🎮 City Game Engine stopped');
        
        if (window.cityApp) {
            window.cityApp.showToast('Game engine stopped', 'warning');
        }
    }
    
    /**
     * Get current agent states for debugging
     */
    function getAgentStates() {
        return {
            states: agentStates,
            isPolling: isPolling,
            lastUpdate: lastSessionData.timestamp || null
        };
    }
    
    /**
     * Set polling frequency
     */
    function setPollingFrequency(frequency) {
        pollingFrequency = Math.max(1000, frequency); // Min 1 second
        
        if (isPolling) {
            stopPolling();
            startPolling();
        }
        
        console.log('Polling frequency set to', pollingFrequency, 'ms');
    }
    
    // Expose global API
    window.CityGameEngine = {
        start: startPolling,
        stop: stopPolling,
        ACTION_CONFIG: ACTION_CONFIG,
        ZONE_POSITIONS: ZONE_POSITIONS,
        CITY_AGENTS: CITY_AGENTS,
        getStates: getAgentStates,
        setFrequency: setPollingFrequency,
        updateAgent: updateAgentAction,
        moveAgent: moveAgentToZone
    };
    
    // Auto-start when city app is ready
    var checkCityApp = setInterval(function() {
        if (window.cityApp) {
            clearInterval(checkCityApp);
            
            // Wait a bit more for full initialization
            setTimeout(function() {
                console.log('🎮 Auto-starting City Game Engine');
                startPolling();
            }, 1000);
        }
    }, 100);
    
    console.log('🎮 City Game Engine loaded');
    
})();