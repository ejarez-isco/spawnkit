/**
 * Agent Bootstrapper — SpawnKit V2 Phase 1
 * Post-creation automation for new agents.
 *
 * Called after `openclaw agents add` to set up:
 * - Directory structure (inbox, outbox, memory, skills)
 * - Shared context links (fleet-wide memory)
 * - Skill distribution (role-based)
 * - Initial memory files
 *
 * Idempotent: safe to run multiple times on the same agent.
 *
 * @module agent-bootstrapper
 * @version 1.79.3
 */
'use strict';

const fs = require('fs');
const path = require('path');
const SharedContextManager = require('./shared-context-manager');
const SkillDistributor = require('./skill-distributor');
const { generateMEMORY } = require('../agent-templates');

/**
 * Standard directories every agent should have.
 * @type {string[]}
 */
const AGENT_DIRS = ['inbox', 'outbox', 'memory', 'skills'];

class AgentBootstrapper {
  /**
   * @param {string} [userWorkspace] - Root workspace directory
   */
  constructor(userWorkspace) {
    this.workspace = userWorkspace || path.join(process.env.HOME || '', '.openclaw', 'workspace');
    this.sharedContext = new SharedContextManager(this.workspace);
    this.skillDistributor = new SkillDistributor(this.workspace);
    console.log('[AgentBootstrapper] Initialized for workspace:', this.workspace);
  }

  /**
   * Bootstrap a newly created agent.
   * Sets up directory structure, shared context, skills, and initial files.
   *
   * @param {string} agentDir - Absolute path to agent workspace
   * @param {object} config - Agent configuration
   * @param {string} config.name - Agent slug/id
   * @param {string} config.displayName - Agent display name
   * @param {string} config.role - Agent role (e.g., 'CTO', 'CMO')
   * @param {string[]} [config.traits] - Personality traits
   * @param {string[]} [config.skills] - Requested skills
   * @returns {{ ok: boolean, dirs: string[], sharedContext: object, skills: object, error?: string }}
   */
  bootstrap(agentDir, config) {
    var result = {
      ok: true,
      dirs: [],
      sharedContext: {},
      skills: {}
    };

    try {
      // Step 1: Create directory structure
      for (var i = 0; i < AGENT_DIRS.length; i++) {
        var dirPath = path.join(agentDir, AGENT_DIRS[i]);
        if (!fs.existsSync(dirPath)) {
          fs.mkdirSync(dirPath, { recursive: true });
          result.dirs.push(AGENT_DIRS[i]);
          console.log('[AgentBootstrapper] Created dir:', AGENT_DIRS[i]);
        }
      }

      // Step 2: Setup shared context links
      try {
        // Ensure shared directory is initialized first
        this.sharedContext.initialize();
        result.sharedContext = this.sharedContext.linkAgent(agentDir);
      } catch (e) {
        console.error('[AgentBootstrapper] Shared context setup failed:', e.message);
        result.sharedContext = { linked: [], skipped: [], copied: [], errors: [e.message] };
      }

      // Step 3: Distribute role-based skills
      try {
        result.skills = this.skillDistributor.distributeSkills(agentDir, config.role || 'default');
      } catch (e) {
        console.error('[AgentBootstrapper] Skill distribution failed:', e.message);
        result.skills = { linked: [], notFound: [], skipped: [], errors: [e.message] };
      }

      // Step 4: Write initial memory files if needed
      var memoryPath = path.join(agentDir, 'memory', 'README.md');
      if (!fs.existsSync(memoryPath)) {
        fs.writeFileSync(memoryPath,
          '# Memory — ' + (config.displayName || config.name) + '\n\n' +
          'Session logs go here as `YYYY-MM-DD.md` files.\n' +
          'Shared lessons/patterns are symlinked from fleet/shared/.\n',
          'utf8'
        );
      }

      // Write MEMORY.md if not already present (don't overwrite existing)
      var agentMemoryPath = path.join(agentDir, 'MEMORY.md');
      if (!fs.existsSync(agentMemoryPath)) {
        fs.writeFileSync(agentMemoryPath, generateMEMORY(config), 'utf8');
        console.log('[AgentBootstrapper] Created MEMORY.md');
      }

      var skillCount = (result.skills.linked || []).length + (result.skills.skipped || []).length;
      var sharedLinked = (result.sharedContext.linked || []).length + (result.sharedContext.skipped || []).length;
      console.log('[AgentBootstrapper] Agent ' + (config.displayName || config.name) +
        ' bootstrapped: ' + skillCount + ' skills, ' +
        (sharedLinked > 0 ? 'shared memory linked' : 'shared memory pending'));

    } catch (e) {
      console.error('[AgentBootstrapper] Bootstrap failed for', config.name || 'unknown', ':', e.message);
      result.ok = false;
      result.error = e.message;
    }

    return result;
  }
}

module.exports = AgentBootstrapper;
