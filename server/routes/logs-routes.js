/**
 * F002 Log Routes - SpawnKit
 * REST API endpoints for agent logs
 */
'use strict';

const fs = require('fs');
const path = require('path');

module.exports = async function logsRoutes(req, res, ctx) {
  const { readBody, OC_GATEWAY, OC_TOKEN } = ctx;

  // CORS helper function
  function cors(req, res) {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return true;
    }
    return false;
  }

  function requireAuth(req) {
    const authHeader = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    return authHeader === 'sk-oc-proxy-spawnkit-2026' || authHeader === OC_TOKEN;
  }

  // GET /api/logs/agents - List agents with available logs
  if (req.url === '/api/logs/agents' && req.method === 'GET') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    try {
      const logManager = global.logStreamManager;
      if (!logManager) {
        res.writeHead(500);
        res.end(JSON.stringify({error: 'Log streaming not available'}));
        return true;
      }

      // For now, return mock agents - in production this would query OpenClaw
      const agents = [
        {
          id: 'chief-of-staff',
          name: 'Chief of Staff',
          status: 'online',
          lastLog: new Date().toISOString(),
          logCount: 15
        },
        {
          id: 'qa-agent',
          name: 'QA Agent', 
          status: 'offline',
          lastLog: new Date(Date.now() - 3600000).toISOString(),
          logCount: 8
        },
        {
          id: 'cfo-agent',
          name: 'CFO Agent',
          status: 'online', 
          lastLog: new Date(Date.now() - 1800000).toISOString(),
          logCount: 23
        }
      ];

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        ok: true,
        agents: agents,
        count: agents.length
      }));

    } catch (error) {
      console.error('[LogRoutes] Error listing agents:', error);
      res.writeHead(500);
      res.end(JSON.stringify({error: error.message}));
    }
    
    return true;
  }

  // GET /api/logs/agent/:id/history - Get historical logs for agent
  if (req.url.match(/^\/api\/logs\/agent\/([^\/]+)\/history$/) && req.method === 'GET') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    const match = req.url.match(/^\/api\/logs\/agent\/([^\/]+)\/history$/);
    const agentId = match[1];

    try {
      // Parse query parameters
      const url = new URL(req.url, `http://localhost`);
      const limit = parseInt(url.searchParams.get('limit') || '50');
      const since = url.searchParams.get('since');
      const level = url.searchParams.get('level');

      // Mock historical logs - in production this would query database
      const mockLogs = [];
      for (let i = 0; i < Math.min(limit, 20); i++) {
        mockLogs.push({
          id: `log-${Date.now()}-${i}`,
          timestamp: new Date(Date.now() - i * 60000).toISOString(),
          level: ['info', 'debug', 'warn', 'error'][Math.floor(Math.random() * 4)],
          message: `Sample log message ${i + 1} from ${agentId}`,
          agentId: agentId,
          source: 'spawnkit-mock',
          metadata: {
            sessionId: `session-${agentId}`,
            requestId: `req-${Date.now()}-${i}`
          }
        });
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        ok: true,
        agentId: agentId,
        logs: mockLogs,
        count: mockLogs.length,
        hasMore: mockLogs.length === limit
      }));

    } catch (error) {
      console.error('[LogRoutes] Error getting agent history:', error);
      res.writeHead(500);
      res.end(JSON.stringify({error: error.message}));
    }
    
    return true;
  }

  // POST /api/logs/agent/:id/simulate - Simulate new log entry (for testing)
  if (req.url.match(/^\/api\/logs\/agent\/([^\/]+)\/simulate$/) && req.method === 'POST') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    const match = req.url.match(/^\/api\/logs\/agent\/([^\/]+)\/simulate$/);
    const agentId = match[1];

    try {
      const body = await readBody(req);
      const data = typeof body === 'string' ? JSON.parse(body) : body;
      const { message, level = 'info' } = data;

      if (!message) {
        res.writeHead(400);
        res.end(JSON.stringify({error: 'message required'}));
        return true;
      }

      const logManager = global.logStreamManager;
      if (logManager) {
        logManager.simulateLog(agentId, message, level);
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        ok: true,
        agentId: agentId,
        simulated: true,
        message: message,
        level: level,
        timestamp: new Date().toISOString()
      }));

    } catch (error) {
      console.error('[LogRoutes] Error simulating log:', error);
      res.writeHead(500);
      res.end(JSON.stringify({error: error.message}));
    }
    
    return true;
  }

  // GET /api/logs/stats - Get log streaming statistics
  if (req.url === '/api/logs/stats' && req.method === 'GET') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    try {
      const logManager = global.logStreamManager;
      const stats = logManager ? logManager.getStats() : {
        connectedClients: 0,
        totalSubscriptions: 0,
        bufferedAgents: 0
      };

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        ok: true,
        stats: stats,
        timestamp: new Date().toISOString()
      }));

    } catch (error) {
      console.error('[LogRoutes] Error getting stats:', error);
      res.writeHead(500);
      res.end(JSON.stringify({error: error.message}));
    }
    
    return true;
  }

  return false; // Not handled
};