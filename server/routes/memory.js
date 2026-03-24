console.log("[DEBUG] Memory routes module loaded");
/**
 * Shared Memory API Routes - SpawnKit F009
 * Cross-agent memory pool operations
 */
'use strict';

const MemoryManager = require('../lib/memory-manager');
const SharedContextManager = require('../lib/shared-context-manager');

module.exports = async function memoryRoutes(req, res, ctx) {
  const { readBody, OC_GATEWAY, OC_TOKEN } = ctx;
  const memory = new MemoryManager();

  // Simple CORS + auth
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
    return authHeader === (process.env.SPAWNKIT_API_TOKEN || '') || authHeader === OC_TOKEN;
  }

  // GET /api/memory — List all memory pools
  if (req.url === '/api/memory' && req.method === 'GET') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    try {
      const pools = await memory.listPools();
      const stats = {};
      
      for (const pool of pools) {
        stats[pool] = await memory.getPoolStats(pool);
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        ok: true, 
        pools,
        stats,
        count: pools.length
      }));
    } catch (error) {
      res.writeHead(500);
      res.end(JSON.stringify({error: error.message}));
    }
    return true;
  }

  // GET /api/memory/:pool — Read memory pool
  const getMatch = req.url.match(/^\/api\/memory\/([a-zA-Z0-9-_]+)$/);
  if (getMatch && req.method === 'GET') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    const pool = getMatch[1];
    
    try {
      const data = await memory.readPool(pool);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, pool, data }));
    } catch (error) {
      res.writeHead(404);
      res.end(JSON.stringify({error: error.message}));
    }
    return true;
  }

  // POST /api/memory/:pool — Write/create memory pool
  const postMatch = req.url.match(/^\/api\/memory\/([a-zA-Z0-9-_]+)$/);
  if (postMatch && req.method === 'POST') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    const pool = postMatch[1];
    
    try {
      const body = await readBody(req);
      const data = typeof body === 'string' ? JSON.parse(body) : body;
      
      const result = await memory.writePool(pool, data);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, pool, data: result }));
    } catch (error) {
      res.writeHead(400);
      res.end(JSON.stringify({error: error.message}));
    }
    return true;
  }

  // PUT /api/memory/:pool/merge — Merge updates into pool
  const mergeMatch = req.url.match(/^\/api\/memory\/([a-zA-Z0-9-_]+)\/merge$/);
  if (mergeMatch && req.method === 'PUT') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    const pool = mergeMatch[1];
    
    try {
      const body = await readBody(req);
      const updates = typeof body === 'string' ? JSON.parse(body) : body;
      
      const result = await memory.mergePool(pool, updates);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, pool, merged: true, data: result }));
    } catch (error) {
      res.writeHead(400);
      res.end(JSON.stringify({error: error.message}));
    }
    return true;
  }

  // GET /api/memory/topology — Memory topology visualization map (V2 Phase 1)
  if (req.url === '/api/memory/topology' && req.method === 'GET') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    try {
      const { WORKSPACE } = ctx;
      const scm = new SharedContextManager(WORKSPACE);
      const topology = scm.getTopology();

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        ok: true,
        topology: topology
      }));
    } catch (error) {
      console.error('[memory] Topology error:', error.message);
      res.writeHead(500);
      res.end(JSON.stringify({error: error.message}));
    }
    return true;
  }

  return false; // Not handled
};
