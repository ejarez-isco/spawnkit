/**
 * F002 WebSocket Log Streaming - SpawnKit
 * Real-time agent log streaming via WebSocket
 */
'use strict';

const WebSocket = require('ws');
const fs = require('fs');

class LogStreamManager {
  constructor(httpServer) {
    // Create WebSocket server attached to HTTP server
    this.wss = new WebSocket.Server({ 
      server: httpServer,
      path: '/api/logs/stream'
    });
    
    this.clients = new Map();
    this.logBuffers = new Map(); // Store recent logs per agent
    
    this.wss.on('connection', (ws, req) => {
      console.log('[LogStream] New WebSocket connection');
      
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleMessage(ws, data);
        } catch (error) {
          console.error('[LogStream] Invalid message:', error);
          ws.send(JSON.stringify({error: 'Invalid JSON'}));
        }
      });
      
      ws.on('close', () => {
        console.log('[LogStream] WebSocket disconnected');
        this.clients.delete(ws);
      });
      
      ws.on('error', (error) => {
        console.error('[LogStream] WebSocket error:', error);
        this.clients.delete(ws);
      });
    });
    
    console.log('[LogStream] WebSocket server initialized on /api/logs/stream');
  }
  
  /**
   * Handle incoming WebSocket messages
   */
  handleMessage(ws, data) {
    const { action, agentId, sessionKey, filters } = data;
    
    switch (action) {
      case 'subscribe':
        this.subscribeToAgent(ws, agentId || sessionKey, filters);
        break;
        
      case 'unsubscribe':
        this.unsubscribeFromAgent(ws, agentId || sessionKey);
        break;
        
      case 'get_recent':
        this.sendRecentLogs(ws, agentId || sessionKey, filters);
        break;
        
      default:
        ws.send(JSON.stringify({error: `Unknown action: ${action}`}));
    }
  }
  
  /**
   * Subscribe WebSocket client to agent logs
   */
  subscribeToAgent(ws, agentId, filters = {}) {
    if (!agentId) {
      ws.send(JSON.stringify({error: 'agentId required'}));
      return;
    }
    
    // Store client subscription
    if (!this.clients.has(ws)) {
      this.clients.set(ws, {
        subscriptions: new Set(),
        filters: {}
      });
    }
    
    const client = this.clients.get(ws);
    client.subscriptions.add(agentId);
    client.filters[agentId] = filters;
    
    ws.send(JSON.stringify({
      action: 'subscribed',
      agentId: agentId,
      timestamp: new Date().toISOString()
    }));
    
    console.log(`[LogStream] Client subscribed to ${agentId}`);
    
    // Send recent logs immediately
    this.sendRecentLogs(ws, agentId, filters);
  }
  
  /**
   * Unsubscribe WebSocket client from agent logs
   */
  unsubscribeFromAgent(ws, agentId) {
    const client = this.clients.get(ws);
    if (client) {
      client.subscriptions.delete(agentId);
      delete client.filters[agentId];
      
      ws.send(JSON.stringify({
        action: 'unsubscribed',
        agentId: agentId,
        timestamp: new Date().toISOString()
      }));
    }
  }
  
  /**
   * Send recent logs to a specific client
   */
  sendRecentLogs(ws, agentId, filters = {}) {
    const recentLogs = this.logBuffers.get(agentId) || [];
    const filteredLogs = this.filterLogs(recentLogs, filters);
    
    ws.send(JSON.stringify({
      action: 'recent_logs',
      agentId: agentId,
      logs: filteredLogs,
      count: filteredLogs.length,
      timestamp: new Date().toISOString()
    }));
  }
  
  /**
   * Broadcast new log entry to subscribed clients
   */
  broadcastLog(agentId, logEntry) {
    // Add to buffer
    if (!this.logBuffers.has(agentId)) {
      this.logBuffers.set(agentId, []);
    }
    
    const buffer = this.logBuffers.get(agentId);
    buffer.push(logEntry);
    
    // Keep only last 100 logs in memory
    if (buffer.length > 100) {
      buffer.shift();
    }
    
    // Broadcast to subscribed clients
    this.clients.forEach((client, ws) => {
      if (client.subscriptions.has(agentId)) {
        const filters = client.filters[agentId] || {};
        
        if (this.matchesFilter(logEntry, filters)) {
          try {
            ws.send(JSON.stringify({
              action: 'new_log',
              agentId: agentId,
              log: logEntry,
              timestamp: new Date().toISOString()
            }));
          } catch (error) {
            console.error('[LogStream] Error sending to client:', error);
            this.clients.delete(ws);
          }
        }
      }
    });
  }
  
  /**
   * Filter logs based on criteria
   */
  filterLogs(logs, filters) {
    if (!filters || Object.keys(filters).length === 0) {
      return logs;
    }
    
    return logs.filter(log => this.matchesFilter(log, filters));
  }
  
  /**
   * Check if log entry matches filter criteria
   */
  matchesFilter(logEntry, filters) {
    if (filters.level && logEntry.level !== filters.level) {
      return false;
    }
    
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      const message = (logEntry.message || '').toLowerCase();
      if (!message.includes(searchTerm)) {
        return false;
      }
    }
    
    if (filters.since) {
      const logTime = new Date(logEntry.timestamp).getTime();
      const sinceTime = new Date(filters.since).getTime();
      if (logTime < sinceTime) {
        return false;
      }
    }
    
    return true;
  }
  
  /**
   * Simulate log entries for testing (will be replaced with OpenClaw integration)
   */
  simulateLog(agentId, message, level = 'info') {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: level,
      message: message,
      agentId: agentId,
      source: 'spawnkit-simulation'
    };
    
    this.broadcastLog(agentId, logEntry);
  }
  
  /**
   * Get connected client count
   */
  getStats() {
    const totalSubscriptions = Array.from(this.clients.values())
      .reduce((sum, client) => sum + client.subscriptions.size, 0);
      
    return {
      connectedClients: this.clients.size,
      totalSubscriptions: totalSubscriptions,
      bufferedAgents: this.logBuffers.size
    };
  }
}

module.exports = LogStreamManager;