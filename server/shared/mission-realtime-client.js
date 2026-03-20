/**
 * F012: Mission Real-Time Client
 * WebSocket client for real-time mission dashboard updates
 */
(function() {
    'use strict';

    class MissionRealtimeClient {
        constructor() {
            this.ws = null;
            this.connectionId = null;
            this.isConnected = false;
            this.reconnectInterval = null;
            this.subscriptions = new Set();
            this.listeners = new Map();
            this.reconnectAttempts = 0;
            this.maxReconnectAttempts = 10;
            this.reconnectDelay = 1000;
            
            this.init();
        }

        init() {
            this.connect();
            console.log('[MissionRT] Real-time mission client initialized');
        }

        connect() {
            if (this.ws && (this.ws.readyState === WebSocket.CONNECTING || this.ws.readyState === WebSocket.OPEN)) {
                console.log('[MissionRT] Already connected or connecting');
                return;
            }

            const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
            const wsUrl = `${protocol}//${location.host}/api/missions/stream`;
            
            console.log(`[MissionRT] Connecting to ${wsUrl}...`);
            
            try {
                this.ws = new WebSocket(wsUrl);
                
                this.ws.onopen = (event) => {
                    console.log('[MissionRT] WebSocket connected');
                    this.isConnected = true;
                    this.reconnectAttempts = 0;
                    this.clearReconnectTimer();
                    this.emit('connected', { connectionId: this.connectionId });
                    
                    // Re-subscribe to previously subscribed missions
                    this.subscriptions.forEach(missionId => {
                        this.sendMessage({ type: 'subscribe', missionId: missionId });
                    });
                };

                this.ws.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        this.handleMessage(data);
                    } catch (error) {
                        console.error('[MissionRT] Failed to parse message:', error);
                    }
                };

                this.ws.onclose = (event) => {
                    console.log(`[MissionRT] WebSocket closed: ${event.code} ${event.reason}`);
                    this.isConnected = false;
                    this.emit('disconnected', { code: event.code, reason: event.reason });
                    this.scheduleReconnect();
                };

                this.ws.onerror = (error) => {
                    console.error('[MissionRT] WebSocket error:', error);
                    this.emit('error', { error: error });
                };

            } catch (error) {
                console.error('[MissionRT] Failed to create WebSocket:', error);
                this.scheduleReconnect();
            }
        }

        handleMessage(data) {
            console.log('[MissionRT] Received:', data.type, data.missionId || '');

            switch (data.type) {
                case 'welcome':
                    this.connectionId = data.connectionId;
                    console.log(`[MissionRT] Welcome received, connection ID: ${this.connectionId}`);
                    this.emit('welcome', data);
                    break;

                case 'missionUpdate':
                    console.log(`[MissionRT] Mission update: ${data.updateType} for ${data.missionId}`);
                    this.emit('missionUpdate', data);
                    this.emit(`mission_${data.updateType}`, data);
                    break;

                case 'missionState':
                    console.log(`[MissionRT] Mission state for ${data.missionId}`);
                    this.emit('missionState', data);
                    break;

                case 'pong':
                    this.emit('pong', data);
                    break;

                case 'error':
                    console.error('[MissionRT] Server error:', data.message);
                    this.emit('serverError', data);
                    break;

                default:
                    console.warn('[MissionRT] Unknown message type:', data.type);
            }
        }

        scheduleReconnect() {
            if (this.reconnectInterval) return;
            if (this.reconnectAttempts >= this.maxReconnectAttempts) {
                console.error('[MissionRT] Max reconnection attempts reached');
                this.emit('maxReconnectAttemptsReached');
                return;
            }

            const delay = Math.min(this.reconnectDelay * Math.pow(2, this.reconnectAttempts), 30000);
            console.log(`[MissionRT] Scheduling reconnect in ${delay}ms (attempt ${this.reconnectAttempts + 1})`);
            
            this.reconnectInterval = setTimeout(() => {
                this.reconnectAttempts++;
                this.reconnectInterval = null;
                this.connect();
            }, delay);
        }

        clearReconnectTimer() {
            if (this.reconnectInterval) {
                clearTimeout(this.reconnectInterval);
                this.reconnectInterval = null;
            }
        }

        // ─── Public API ──────────────────────────────────────────────────

        subscribeTo(missionId) {
            this.subscriptions.add(missionId);
            if (this.isConnected) {
                this.sendMessage({ type: 'subscribe', missionId: missionId });
                console.log(`[MissionRT] Subscribed to mission: ${missionId}`);
            }
        }

        subscribeToAll() {
            this.subscriptions.add('*');
            if (this.isConnected) {
                this.sendMessage({ type: 'subscribe_all' });
                console.log('[MissionRT] Subscribed to all missions');
            }
        }

        unsubscribeFrom(missionId) {
            this.subscriptions.delete(missionId);
            if (this.isConnected) {
                this.sendMessage({ type: 'unsubscribe', missionId: missionId });
                console.log(`[MissionRT] Unsubscribed from mission: ${missionId}`);
            }
        }

        ping() {
            if (this.isConnected) {
                this.sendMessage({ type: 'ping' });
            }
        }

        sendMessage(message) {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify(message));
            } else {
                console.warn('[MissionRT] Cannot send message, WebSocket not ready');
            }
        }

        // ─── Event System ────────────────────────────────────────────────

        on(eventName, callback) {
            if (!this.listeners.has(eventName)) {
                this.listeners.set(eventName, new Set());
            }
            this.listeners.get(eventName).add(callback);
        }

        off(eventName, callback) {
            if (this.listeners.has(eventName)) {
                this.listeners.get(eventName).delete(callback);
            }
        }

        emit(eventName, data = {}) {
            if (this.listeners.has(eventName)) {
                this.listeners.get(eventName).forEach(callback => {
                    try {
                        callback(data);
                    } catch (error) {
                        console.error(`[MissionRT] Error in event handler for ${eventName}:`, error);
                    }
                });
            }
        }

        // ─── Lifecycle ────────────────────────────────────────────────────

        disconnect() {
            this.clearReconnectTimer();
            if (this.ws) {
                this.ws.close(1000, 'Client disconnect');
                this.ws = null;
            }
            this.isConnected = false;
            this.connectionId = null;
            this.subscriptions.clear();
        }

        getStatus() {
            return {
                isConnected: this.isConnected,
                connectionId: this.connectionId,
                subscriptions: Array.from(this.subscriptions),
                reconnectAttempts: this.reconnectAttempts,
                readyState: this.ws ? this.ws.readyState : WebSocket.CLOSED
            };
        }
    }

    // ─── Integration with Mission Houses ──────────────────────────────────

    function integrateWithMissionHouses() {
        if (!window.MissionHouses) {
            console.log('[MissionRT] MissionHouses not found, will retry in 2s');
            setTimeout(integrateWithMissionHouses, 2000);
            return;
        }

        console.log('[MissionRT] Integrating with MissionHouses...');
        
        window.missionRT.on('missionUpdate', (data) => {
            console.log('[MissionRT] Updating mission houses with real-time data:', data.missionId);
            
            // Tell MissionHouses to refresh the specific mission
            if (window.MissionHouses.updateMission) {
                window.MissionHouses.updateMission(data.missionId, data.state);
            } else if (window.MissionHouses.refreshMissions) {
                window.MissionHouses.refreshMissions();
            }
        });
        
        // Subscribe to all missions for the dashboard
        window.missionRT.subscribeToAll();
    }

    // ─── Global Initialization ─────────────────────────────────────────────

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.missionRT = new MissionRealtimeClient();
            setTimeout(integrateWithMissionHouses, 1000);
        });
    } else {
        window.missionRT = new MissionRealtimeClient();
        setTimeout(integrateWithMissionHouses, 1000);
    }

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        if (window.missionRT) {
            window.missionRT.disconnect();
        }
    });

    // Global convenience functions
    window.subscribeMission = (missionId) => {
        if (window.missionRT) window.missionRT.subscribeTo(missionId);
    };

    window.unsubscribeMission = (missionId) => {
        if (window.missionRT) window.missionRT.unsubscribeFrom(missionId);
    };

    console.log('[MissionRT] Mission real-time client module loaded');

})();