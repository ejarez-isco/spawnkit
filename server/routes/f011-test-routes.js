console.log("[F011] Route module loading...");
/**
 * F011 Test Routes - Direct routing test endpoint
 */
'use strict';

const RequestRouter = require('../lib/request-router');

module.exports = async function f011Routes(req, res, ctx) {
  console.log("[F011] Function called with:", req.method, req.url);
  const { readBody, OC_GATEWAY, OC_TOKEN } = ctx;
  
  // Initialize router
  if (!global.spawnkitRouter) {
    global.spawnkitRouter = new RequestRouter({
      ocGateway: OC_GATEWAY,
      ocToken: OC_TOKEN
    });
  }
  const router = global.spawnkitRouter;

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

  // POST /api/f011/chat - Test intelligent routing
  if (req.url === '/api/f011/chat' && req.method === 'POST') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    try {
      const body = await readBody(req);
      console.log("[F011 Debug] Body type:", typeof body, "Body:", body);
      const data = typeof body === "string" ? JSON.parse(body) : body;
      const { message } = data;
      
      if (!message) {
        res.writeHead(400);
        res.end(JSON.stringify({error: 'message required'}));
        return true;
      }

      console.log(`[F011 Test] Routing: "${message}"`);
      
      const routingResult = await router.routeRequest(message, {
        test: true,
        timestamp: new Date().toISOString()
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: routingResult.success,
        agent: routingResult.agent,
        response: routingResult.response,
        routing: routingResult.routing,
        responseTime: routingResult.responseTime,
        test: true
      }));

    } catch (error) {
      console.error('[F011 Test] Error:', error);
      res.writeHead(500);
      res.end(JSON.stringify({error: error.message}));
    }
    
    return true;
  }

  // GET /api/f011/stats - Routing statistics
  if (req.url === '/api/f011/stats' && req.method === 'GET') {
    if (cors(req, res)) return true;
    if (!requireAuth(req)) {
      res.writeHead(401);
      res.end(JSON.stringify({error: 'unauthorized'}));
      return true;
    }

    try {
      const stats = router.getRoutingStats();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        ok: true,
        stats: stats
      }));
    } catch (error) {
      res.writeHead(500);
      res.end(JSON.stringify({error: error.message}));
    }
    
    return true;
  }

  return false; // Not handled
};