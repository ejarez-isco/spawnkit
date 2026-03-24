/**
 * Skill Assignment API — SpawnKit V2 Phase 1
 * REST endpoints for managing skill assignments to agents.
 *
 * Routes:
 * - GET  /api/skills         — list all available skills + per-agent assignment
 * - POST /api/skills/assign  — assign skill to agent
 * - DELETE /api/skills/assign — remove skill from agent
 * - POST /api/skills/sync    — resync all agents' skill symlinks
 *
 * @module routes/skills
 * @version 1.79.6
 */
'use strict';

const fs = require('fs');
const path = require('path');
const SkillDistributor = require('../lib/skill-distributor');
const { ROLE_SKILL_MAP, BASE_SKILLS } = require('../agent-templates');

module.exports = async function skillsRoutes(req, res, ctx) {
  const { readBody, WORKSPACE, OC_TOKEN } = ctx;
  const distributor = new SkillDistributor(WORKSPACE);
  const AGENTS_DIR = path.join(WORKSPACE, 'fleet', 'agents');

  /** @private Auth guard for mutating endpoints */
  function requireAuth(req) {
    const authHeader = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    return authHeader === (process.env.SPAWNKIT_API_TOKEN || '') || authHeader === OC_TOKEN;
  }

  // GET /api/skills — List all available skills with per-agent assignment info (read-only, no auth)
  if (req.url === '/api/skills' && req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json');
    try {
      // Gather all available skills from global pool
      const allSkills = {};
      for (const dir of distributor.globalSkillsDirs) {
        if (!fs.existsSync(dir)) continue;
        var entries = fs.readdirSync(dir);
        for (var i = 0; i < entries.length; i++) {
          var entry = entries[i];
          var skillDir = path.join(dir, entry);
          try {
            if (!fs.statSync(skillDir).isDirectory()) continue;
          } catch (e) { continue; }
          if (!allSkills[entry]) {
            var hasSkillMd = fs.existsSync(path.join(skillDir, 'SKILL.md'));
            allSkills[entry] = { name: entry, source: dir, hasSkillMd: hasSkillMd, agents: [] };
          }
        }
      }

      // Check each agent's assignments
      if (fs.existsSync(AGENTS_DIR)) {
        var agents = fs.readdirSync(AGENTS_DIR);
        for (var a = 0; a < agents.length; a++) {
          var agentId = agents[a];
          var agentDir = path.join(AGENTS_DIR, agentId);
          try { if (!fs.statSync(agentDir).isDirectory()) continue; } catch (e) { continue; }
          var agentSkills = distributor.getAgentSkills(agentDir);
          for (var s = 0; s < agentSkills.length; s++) {
            var sk = agentSkills[s];
            if (allSkills[sk]) {
              allSkills[sk].agents.push(agentId);
            } else {
              allSkills[sk] = { name: sk, source: 'agent-specific', hasSkillMd: false, agents: [agentId] };
            }
          }
        }
      }

      res.writeHead(200);
      res.end(JSON.stringify({
        ok: true,
        skills: Object.values(allSkills),
        roleMap: ROLE_SKILL_MAP,
        baseSkills: BASE_SKILLS,
        count: Object.keys(allSkills).length
      }));
    } catch (e) {
      console.error('[skills] List error:', e.message);
      res.writeHead(500);
      res.end(JSON.stringify({ error: e.message }));
    }
    return true;
  }

  // POST /api/skills/assign — Assign skill to agent
  if (req.url === '/api/skills/assign' && req.method === 'POST') {
    res.setHeader('Content-Type', 'application/json');
    if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
    try {
      var body = await readBody(req);
      var agentId = body?.agentId;
      var skillName = body?.skillName;

      if (!agentId || !skillName) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'agentId and skillName required' }));
        return true;
      }

      var agentDir = path.join(AGENTS_DIR, agentId);
      if (!fs.existsSync(agentDir)) {
        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Agent not found: ' + agentId }));
        return true;
      }

      var result = distributor.addSkillToAgent(agentDir, skillName);
      res.writeHead(result.ok ? 200 : 400);
      res.end(JSON.stringify(result));
    } catch (e) {
      console.error('[skills] Assign error:', e.message);
      res.writeHead(500);
      res.end(JSON.stringify({ error: e.message }));
    }
    return true;
  }

  // DELETE /api/skills/assign — Remove skill from agent
  if (req.url === '/api/skills/assign' && req.method === 'DELETE') {
    res.setHeader('Content-Type', 'application/json');
    if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
    try {
      var body = await readBody(req);
      var agentId = body?.agentId;
      var skillName = body?.skillName;

      if (!agentId || !skillName) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'agentId and skillName required' }));
        return true;
      }

      var agentDir = path.join(AGENTS_DIR, agentId);
      if (!fs.existsSync(agentDir)) {
        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Agent not found: ' + agentId }));
        return true;
      }

      var result = distributor.removeSkillFromAgent(agentDir, skillName);
      res.writeHead(result.ok ? 200 : 400);
      res.end(JSON.stringify(result));
    } catch (e) {
      console.error('[skills] Remove error:', e.message);
      res.writeHead(500);
      res.end(JSON.stringify({ error: e.message }));
    }
    return true;
  }

  // POST /api/skills/sync — Resync all agents' skill symlinks
  if (req.url === '/api/skills/sync' && req.method === 'POST') {
    res.setHeader('Content-Type', 'application/json');
    if (!requireAuth(req)) { res.writeHead(401); res.end(JSON.stringify({ error: 'unauthorized' })); return true; }
    try {
      var results = distributor.syncAllAgents(WORKSPACE);
      res.writeHead(200);
      res.end(JSON.stringify({
        ok: true,
        agents: results,
        count: Object.keys(results).length
      }));
    } catch (e) {
      console.error('[skills] Sync error:', e.message);
      res.writeHead(500);
      res.end(JSON.stringify({ error: e.message }));
    }
    return true;
  }

  return false; // Not handled
};
