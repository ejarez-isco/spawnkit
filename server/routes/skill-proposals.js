'use strict';
/**
 * Skill Proposals REST API — List, accept, dismiss proposals & trigger analysis.
 *
 * Routes:
 *   GET  /api/skill-proposals             — list pending proposals
 *   POST /api/skill-proposals/:id/accept  — accept and create skill
 *   POST /api/skill-proposals/:id/dismiss — dismiss proposal
 *   POST /api/skill-proposals/analyze     — trigger pattern analysis now
 *
 * @module routes/skill-proposals
 * @version 1.0.0
 */
const { TaskPatternTracker } = require('../lib/task-pattern-tracker');
const { SkillProposer } = require('../lib/skill-proposer');

/** @type {TaskPatternTracker|null} Lazy singleton */
let tracker = null;
/** @type {SkillProposer|null} Lazy singleton */
let proposer = null;

/**
 * Get or create the tracker and proposer singletons.
 * @param {Object} ctx - Server context
 */
function getInstances(ctx) {
  if (!tracker) {
    tracker = new TaskPatternTracker({ workspace: ctx.WORKSPACE });
  }
  if (!proposer) {
    proposer = new SkillProposer({
      workspace: ctx.WORKSPACE,
      gatewayUrl: ctx.OC_GATEWAY,
      gatewayToken: ctx.OC_TOKEN,
    });
  }
  return { tracker, proposer };
}

/**
 * Parse URL segments after /api/skill-proposals/
 * @param {string} url
 * @returns {string[]}
 */
function parseSegments(url) {
  const pathname = url.split('?')[0];
  const prefix = '/api/skill-proposals';
  const rest = pathname.startsWith(prefix) ? pathname.substring(prefix.length) : '';
  return rest.split('/').filter(Boolean);
}

/**
 * Skill Proposals route handler.
 * Also exports getTracker() for integration into chat routes.
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 * @param {Object} ctx
 * @returns {Promise<boolean|false>}
 */
async function skillProposalRoutes(req, res, ctx) {
  if (!req.url.startsWith('/api/skill-proposals')) return false;

  const segments = parseSegments(req.url);
  const { OC_TOKEN } = ctx;
  res.setHeader('Content-Type', 'application/json');

  /** @private Auth guard */
  function requireAuth(req) {
    const authHeader = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    return authHeader === (process.env.SPAWNKIT_API_TOKEN || '') || authHeader === OC_TOKEN;
  }

  try {
    const { tracker: t, proposer: p } = getInstances(ctx);

    // GET /api/skill-proposals — list pending proposals (read-only, no auth)
    if (req.method === 'GET' && segments.length === 0) {
      const proposals = await p.listProposals();
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, proposals }));
      return true;
    }

    // POST /api/skill-proposals/analyze — trigger pattern analysis (auth required)
    if (req.method === 'POST' && segments[0] === 'analyze' && segments.length === 1) {
      if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
      console.log('[SkillProposalsAPI] Triggering pattern analysis');
      const patterns = await t.analyze();

      // Generate proposals for detected patterns
      const proposals = [];
      for (const pattern of patterns) {
        try {
          const proposal = await p.propose(pattern);
          proposals.push(proposal);
        } catch (e) {
          console.error('[SkillProposalsAPI] Proposal generation failed:', e.message);
        }
      }

      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, patternsFound: patterns.length, proposalsGenerated: proposals.length, proposals }));
      return true;
    }

    // POST /api/skill-proposals/:id/accept (auth required)
    if (req.method === 'POST' && segments.length === 2 && segments[1] === 'accept') {
      if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
      const proposalId = segments[0];
      const result = await p.accept(proposalId);
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, ...result }));
      return true;
    }

    // POST /api/skill-proposals/:id/dismiss (auth required)
    if (req.method === 'POST' && segments.length === 2 && segments[1] === 'dismiss') {
      if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
      const proposalId = segments[0];
      const dismissed = await p.dismiss(proposalId);
      res.writeHead(dismissed ? 200 : 404);
      res.end(JSON.stringify({ ok: dismissed, id: proposalId }));
      return true;
    }

  } catch (e) {
    console.error('[SkillProposalsAPI] Error:', e.message);
    if (!res.headersSent) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: 'Internal error: ' + e.message }));
    }
    return true;
  }

  return false;
}

/**
 * Get the tracker singleton for use in chat routes.
 * @param {Object} ctx - Server context
 * @returns {TaskPatternTracker}
 */
skillProposalRoutes.getTracker = function(ctx) {
  return getInstances(ctx).tracker;
};

module.exports = skillProposalRoutes;
