'use strict';
/**
 * AutoEvolve REST API — Manage evolution targets, trigger runs, view history.
 *
 * Routes:
 *   GET    /api/autoevolve/targets         — list registered targets with stats
 *   POST   /api/autoevolve/register        — register a new target
 *   DELETE /api/autoevolve/:targetId       — unregister a target
 *   POST   /api/autoevolve/run             — manual trigger (all or specific)
 *   POST   /api/autoevolve/run/:targetId   — run single target now
 *   GET    /api/autoevolve/history/:targetId — evolution history (results.tsv)
 *   GET    /api/autoevolve/report          — latest nightly report
 *
 * @module routes/autoevolve
 * @version 1.0.0
 */
const fs = require('fs');
const path = require('path');
const { AutoEvolveEngine } = require('../lib/autoevolve-engine');
const { AutoEvolveScheduler } = require('../lib/autoevolve-scheduler');

/** @type {AutoEvolveScheduler|null} Lazy-initialized scheduler singleton */
let scheduler = null;

/**
 * Get or create the scheduler singleton.
 * @param {Object} ctx - Server context
 * @returns {AutoEvolveScheduler}
 */
function getScheduler(ctx) {
  if (!scheduler) {
    const engine = new AutoEvolveEngine({
      workspace: ctx.WORKSPACE,
      gatewayUrl: ctx.OC_GATEWAY,
      gatewayToken: ctx.OC_TOKEN,
    });
    scheduler = new AutoEvolveScheduler({
      workspace: ctx.WORKSPACE,
      engine,
    });
    console.log('[AutoEvolveAPI] Scheduler initialized');
  }
  return scheduler;
}

/**
 * Parse URL to extract path segments after /api/autoevolve/
 * @param {string} url - Request URL
 * @returns {{ segments: string[], query: URLSearchParams }}
 */
function parseUrl(url) {
  const [pathname, qs] = url.split('?');
  const prefix = '/api/autoevolve';
  const rest = pathname.startsWith(prefix) ? pathname.substring(prefix.length) : '';
  const segments = rest.split('/').filter(Boolean);
  return { segments, query: new URLSearchParams(qs || '') };
}

/**
 * AutoEvolve route handler.
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 * @param {Object} ctx - Server context
 * @returns {Promise<boolean|false>} true if handled, false if not matched
 */
module.exports = async function autoevolveRoutes(req, res, ctx) {
  if (!req.url.startsWith('/api/autoevolve')) return false;

  const { segments, query } = parseUrl(req.url);
  const { readBody, OC_TOKEN } = ctx;
  res.setHeader('Content-Type', 'application/json');

  /** @private Auth guard for mutating endpoints */
  function requireAuth(req) {
    const authHeader = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    return authHeader === (process.env.SPAWNKIT_API_TOKEN || '') || authHeader === OC_TOKEN;
  }

  try {
    // GET /api/autoevolve/targets — list all targets
    if (req.method === 'GET' && segments[0] === 'targets' && segments.length === 1) {
      const sched = getScheduler(ctx);
      const targets = await sched.listTargets();
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, targets }));
      return true;
    }

    // POST /api/autoevolve/register — register a new target (auth required)
    if (req.method === 'POST' && segments[0] === 'register' && segments.length === 1) {
      if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
      const body = await readBody(req);
      if (!body?.targetPath) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'Missing targetPath' }));
        return true;
      }
      const sched = getScheduler(ctx);
      const record = await sched.register({
        targetPath: body.targetPath,
        type: body.type || 'custom',
        evalScript: body.evalScript || null,
        programMd: body.programMd || null,
        maxIterations: body.maxIterations || 20,
        schedule: body.schedule || null,
      });
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, target: record }));
      return true;
    }

    // DELETE /api/autoevolve/:targetId — unregister (auth required)
    if (req.method === 'DELETE' && segments.length === 1 && segments[0] !== 'targets') {
      if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
      const targetId = segments[0];
      const sched = getScheduler(ctx);
      const removed = await sched.unregister(targetId);
      res.writeHead(removed ? 200 : 404);
      res.end(JSON.stringify({ ok: removed, id: targetId }));
      return true;
    }

    // POST /api/autoevolve/run — trigger all targets (auth required)
    if (req.method === 'POST' && segments[0] === 'run' && segments.length === 1) {
      if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
      const sched = getScheduler(ctx);
      // Run async, return immediately
      res.writeHead(202);
      res.end(JSON.stringify({ ok: true, status: 'started', message: 'Nightly run triggered for all targets' }));
      // Fire and forget
      sched.runNightly().catch(e => console.error('[AutoEvolveAPI] Nightly run error:', e.message));
      return true;
    }

    // POST /api/autoevolve/run/:targetId — run single target (auth required)
    if (req.method === 'POST' && segments[0] === 'run' && segments.length === 2) {
      if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
      const targetId = segments[1];
      const sched = getScheduler(ctx);
      const targets = await sched.listTargets();
      const target = targets.find(t => t.id === targetId);
      if (!target) {
        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Target not found: ' + targetId }));
        return true;
      }
      res.writeHead(202);
      res.end(JSON.stringify({ ok: true, status: 'started', target: target.targetPath }));
      // Run in background
      const engine = new AutoEvolveEngine({
        workspace: ctx.WORKSPACE,
        gatewayUrl: ctx.OC_GATEWAY,
        gatewayToken: ctx.OC_TOKEN,
      });
      engine.evolve({
        targetPath: target.targetPath,
        evalScript: target.evalScript,
        programMd: target.programMd,
        maxIterations: target.maxIterations,
        tag: `manual-${Date.now()}`,
      }).catch(e => console.error('[AutoEvolveAPI] Single run error:', e.message));
      return true;
    }

    // GET /api/autoevolve/history/:targetId — results.tsv parsed
    if (req.method === 'GET' && segments[0] === 'history' && segments.length === 2) {
      const targetId = segments[1];
      const sched = getScheduler(ctx);
      const targets = await sched.listTargets();
      const target = targets.find(t => t.id === targetId);
      if (!target) {
        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Target not found: ' + targetId }));
        return true;
      }
      const resultsPath = path.join(path.dirname(target.targetPath), 'results.tsv');
      if (!fs.existsSync(resultsPath)) {
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, history: [], message: 'No results yet' }));
        return true;
      }
      try {
        const content = fs.readFileSync(resultsPath, 'utf8');
        const lines = content.trim().split('\n');
        const headers = lines[0].split('\t');
        const rows = lines.slice(1).map(line => {
          const cols = line.split('\t');
          const row = {};
          headers.forEach((h, i) => { row[h] = cols[i] || ''; });
          return row;
        });
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, history: rows }));
      } catch (e) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: 'Failed to read results: ' + e.message }));
      }
      return true;
    }

    // GET /api/autoevolve/report — latest nightly report
    if (req.method === 'GET' && segments[0] === 'report' && segments.length === 1) {
      const reportPath = path.join(ctx.WORKSPACE, '.autoevolve-report.json');
      if (!fs.existsSync(reportPath)) {
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, report: null, message: 'No nightly report yet' }));
        return true;
      }
      try {
        const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, report }));
      } catch (e) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: 'Failed to read report: ' + e.message }));
      }
      return true;
    }

  } catch (e) {
    console.error('[AutoEvolveAPI] Error:', e.message);
    if (!res.headersSent) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: 'Internal error: ' + e.message }));
    }
    return true;
  }

  return false;
};
