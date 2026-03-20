/**
 * F012: Mission Real-Time Updates via WebSocket
 * Extends existing WebSocket system for real-time mission tracking
 */
'use strict';

const WebSocket = require('ws');

class MissionWebSocketManager {
  constructor(httpServer) {
    // Create WebSocket server for mission updates
    this.wss = new WebSocket.Server({ 
      server: httpServer,
      path: '/api/missions/stream'
    });
    
    this.clients = new Map(); // connectionId -> { ws, subscriptions }
    this.missionStates = new Map(); // missionId -> mission state
    this.connectionCounter = 0;
    
    this.setupWebSocketHandlers();
    console.log('[MissionWS] Mission WebSocket server initialized at /api/missions/stream');
  }

  setupWebSocketHandlers() {
    this.wss.on('connection', (ws, request) => {
      const connectionId = `conn_${++this.connectionCounter}`;
      const clientInfo = {
        ws: ws,
        subscriptions: new Set(), // missionIds this client subscribes to
        connectedAt: new Date(),
        userAgent: request.headers['user-agent'] || 'Unknown'
      };
      
      this.clients.set(connectionId, clientInfo);
      console.log(`[MissionWS] Client connected: ${connectionId} (${this.clients.size} total)`);
      
      // Send welcome message with current mission states
      this.sendToClient(connectionId, {
        type: 'welcome',
        connectionId: connectionId,
        timestamp: new Date().toISOString(),
        activeMissions: Array.from(this.missionStates.keys())
      });
      
      // Handle incoming messages
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleClientMessage(connectionId, message);
        } catch (error) {
          console.error(`[MissionWS] Invalid JSON from ${connectionId}:`, error);
          this.sendToClient(connectionId, {
            type: 'error',
            message: 'Invalid JSON format'
          });
        }
      });
      
      // Handle client disconnect
      ws.on('close', (code, reason) => {
        this.clients.delete(connectionId);
        console.log(`[MissionWS] Client disconnected: ${connectionId} (${this.clients.size} remaining)`);
      });
      
      // Handle errors
      ws.on('error', (error) => {
        console.error(`[MissionWS] WebSocket error for ${connectionId}:`, error);
        this.clients.delete(connectionId);
      });
    });
  }

  handleClientMessage(connectionId, message) {
    const client = this.clients.get(connectionId);
    if (!client) return;

    switch (message.type) {
      case 'subscribe':
        // Subscribe to specific mission updates
        if (message.missionId) {
          client.subscriptions.add(message.missionId);
          console.log(`[MissionWS] ${connectionId} subscribed to mission: ${message.missionId}`);
          
          // Send current state if available
          const currentState = this.missionStates.get(message.missionId);
          if (currentState) {
            this.sendToClient(connectionId, {
              type: 'missionState',
              missionId: message.missionId,
              state: currentState
            });
          }
        }
        break;
        
      case 'subscribe_all':
        // Subscribe to all mission updates
        client.subscriptions.add('*');
        console.log(`[MissionWS] ${connectionId} subscribed to all missions`);
        break;
        
      case 'unsubscribe':
        if (message.missionId) {
          client.subscriptions.delete(message.missionId);
          console.log(`[MissionWS] ${connectionId} unsubscribed from mission: ${message.missionId}`);
        }
        break;
        
      case 'ping':
        this.sendToClient(connectionId, { type: 'pong' });
        break;
        
      default:
        console.warn(`[MissionWS] Unknown message type from ${connectionId}:`, message.type);
    }
  }

  sendToClient(connectionId, data) {
    const client = this.clients.get(connectionId);
    if (!client || client.ws.readyState !== WebSocket.OPEN) return;
    
    try {
      client.ws.send(JSON.stringify({
        ...data,
        timestamp: new Date().toISOString()
      }));
    } catch (error) {
      console.error(`[MissionWS] Failed to send to ${connectionId}:`, error);
      this.clients.delete(connectionId);
    }
  }

  broadcastMissionUpdate(missionId, updateType, missionData) {
    // Store latest state
    this.missionStates.set(missionId, missionData);
    
    const update = {
      type: 'missionUpdate',
      updateType: updateType, // created, updated, progress, status, completed, deleted
      missionId: missionId,
      state: missionData
    };
    
    console.log(`[MissionWS] Broadcasting ${updateType} for mission ${missionId} to ${this.clients.size} clients`);
    
    let sentCount = 0;
    this.clients.forEach((client, connectionId) => {
      // Send to clients subscribed to this specific mission or all missions
      if (client.subscriptions.has(missionId) || client.subscriptions.has('*')) {
        this.sendToClient(connectionId, update);
        sentCount++;
      }
    });
    
    console.log(`[MissionWS] Update sent to ${sentCount} subscribed clients`);
  }

  // ─── Public API for Mission System Integration ─────────────────────

  onMissionCreated(missionId, missionData) {
    this.broadcastMissionUpdate(missionId, 'created', missionData);
  }

  onMissionUpdated(missionId, missionData) {
    this.broadcastMissionUpdate(missionId, 'updated', missionData);
  }

  onMissionProgress(missionId, missionData, progressDelta = null) {
    this.broadcastMissionUpdate(missionId, 'progress', {
      ...missionData,
      progressDelta: progressDelta
    });
  }

  onMissionStatusChanged(missionId, missionData, oldStatus, newStatus) {
    this.broadcastMissionUpdate(missionId, 'status', {
      ...missionData,
      statusChange: { from: oldStatus, to: newStatus }
    });
  }

  onMissionCompleted(missionId, missionData) {
    this.broadcastMissionUpdate(missionId, 'completed', missionData);
  }

  onMissionDeleted(missionId) {
    this.broadcastMissionUpdate(missionId, 'deleted', { id: missionId });
    this.missionStates.delete(missionId);
  }

  // ─── Management Methods ──────────────────────────────────────────────

  getConnectedClients() {
    return {
      total: this.clients.size,
      clients: Array.from(this.clients.entries()).map(([id, client]) => ({
        id: id,
        connectedAt: client.connectedAt,
        subscriptions: Array.from(client.subscriptions),
        userAgent: client.userAgent
      }))
    };
  }

  getMissionStates() {
    return Object.fromEntries(this.missionStates);
  }

  // ─── Cleanup ──────────────────────────────────────────────────────

  shutdown() {
    console.log('[MissionWS] Shutting down WebSocket server...');
    this.clients.forEach((client, connectionId) => {
      client.ws.close(1001, 'Server shutdown');
    });
    this.wss.close();
    this.clients.clear();
    this.missionStates.clear();
  }
}

module.exports = MissionWebSocketManager;