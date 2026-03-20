/**
 * Persistent Agent API Routes - SpawnKit F010
 */
'use strict';

const MemoryManager = require('../lib/memory-manager');

module.exports = async function agentRoutes(req, res, ctx) {
  const { readBody, OC_GATEWAY, OC_TOKEN } = ctx;
  const memory = new MemoryManager();

  // CORS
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

  // GET /api/agents — List all persistent agents
  if (req.url === '/api/agents' && req.method === 'GET') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    try {
      console.log('[AgentRoutes] GET /api/agents called');
      const roster = await memory.readPool('roster');
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        ok: true, 
        agents: roster.agents,
        roles: roster.roles,
        config: roster.config,
        count: Object.keys(roster.agents).length
      }));
    } catch (error) {
      console.error('[AgentRoutes] Error reading roster:', error);
      res.writeHead(500);
      res.end(JSON.stringify({error: error.message}));
    }
    return true;
  }

  return false; // Not handled
};
