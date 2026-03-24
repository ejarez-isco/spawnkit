/**
 * Skill Distributor — SpawnKit V2 Phase 1
 * Manages skill assignment to agents via symlinks.
 *
 * Skills are symlinked from a global skills pool into each agent's
 * skills/ directory based on their role + base skills.
 *
 * @module skill-distributor
 * @version 1.79.2
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { ROLE_SKILL_MAP, BASE_SKILLS, resolveRoleKey } = require('../agent-templates');

class SkillDistributor {
  /**
   * @param {string} [userWorkspace] - Root workspace directory
   */
  constructor(userWorkspace) {
    this.workspace = userWorkspace || path.join(process.env.HOME || '', '.openclaw', 'workspace');
    // Global skills pool: look in the fleet agent skills first, then openclaw installation
    this.globalSkillsDirs = [
      path.join(this.workspace, 'fleet', 'shared', 'skills'),
      path.join(this.workspace, 'fleet', 'agents', 'cto-forge', 'skills'),  // Reference agent skills
    ];
    // Also check openclaw's installed skills
    try {
      var ocDir = require('child_process').execSync('npm root -g 2>/dev/null', { encoding: 'utf8' }).trim();
      if (ocDir) {
        this.globalSkillsDirs.push(path.join(ocDir, 'openclaw', 'skills'));
      }
    } catch (e) { /* not available */ }

    console.log('[SkillDistributor] Initialized. Skills search paths:', this.globalSkillsDirs.length);
  }

  /**
   * Find a skill directory in the global skills pool.
   * @param {string} skillName
   * @returns {string|null} Absolute path to skill dir, or null
   */
  findSkill(skillName) {
    for (const dir of this.globalSkillsDirs) {
      const skillPath = path.join(dir, skillName);
      if (fs.existsSync(skillPath) && fs.existsSync(path.join(skillPath, 'SKILL.md'))) {
        return skillPath;
      }
      // Also check if just the directory exists (some skills may not have SKILL.md yet)
      if (fs.existsSync(skillPath) && fs.statSync(skillPath).isDirectory()) {
        return skillPath;
      }
    }
    return null;
  }

  /**
   * Get the list of skills for a role (base + role-specific, deduplicated).
   * @param {string} role
   * @returns {string[]}
   */
  getSkillsForRole(role) {
    const roleKey = resolveRoleKey(role);
    const roleSkills = ROLE_SKILL_MAP[roleKey] || ROLE_SKILL_MAP.default;
    const seen = {};
    const result = [];
    BASE_SKILLS.concat(roleSkills).forEach(function(s) {
      if (!seen[s]) { seen[s] = true; result.push(s); }
    });
    return result;
  }

  /**
   * Distribute skills to an agent based on their role.
   * Creates symlinks from the global pool to the agent's skills/ dir.
   *
   * @param {string} agentDir - Absolute path to agent workspace
   * @param {string} role - Agent role string
   * @returns {{ linked: string[], notFound: string[], skipped: string[], errors: string[] }}
   */
  distributeSkills(agentDir, role) {
    const skills = this.getSkillsForRole(role);
    const skillsDir = path.join(agentDir, 'skills');
    const linked = [];
    const notFound = [];
    const skipped = [];
    const errors = [];

    // Ensure skills directory exists
    if (!fs.existsSync(skillsDir)) {
      fs.mkdirSync(skillsDir, { recursive: true });
    }

    for (const skillName of skills) {
      const targetPath = path.join(skillsDir, skillName);
      const sourcePath = this.findSkill(skillName);

      if (!sourcePath) {
        notFound.push(skillName);
        console.log('[SkillDistributor] Skill not found in pool:', skillName);
        continue;
      }

      // Check if already linked correctly
      try {
        if (fs.existsSync(targetPath) || fs.lstatSync(targetPath).isSymbolicLink()) {
          var stats = fs.lstatSync(targetPath);
          if (stats.isSymbolicLink()) {
            var currentTarget = fs.readlinkSync(targetPath);
            if (currentTarget === sourcePath) {
              skipped.push(skillName);
              continue;
            }
            // Wrong target — relink
            fs.unlinkSync(targetPath);
          } else {
            // Regular dir exists — skip (don't overwrite user customizations)
            skipped.push(skillName);
            continue;
          }
        }
      } catch (e) {
        if (e.code !== 'ENOENT') {
          errors.push(skillName + ': ' + e.message);
          continue;
        }
      }

      // Create symlink
      try {
        fs.symlinkSync(sourcePath, targetPath);
        linked.push(skillName);
        console.log('[SkillDistributor] Linked skill:', skillName, '->', sourcePath);
      } catch (e) {
        console.error('[SkillDistributor] Failed to link skill', skillName, ':', e.message);
        errors.push(skillName + ': ' + e.message);
      }
    }

    console.log('[SkillDistributor] Distributed to', path.basename(agentDir),
      '- linked:', linked.length, 'skipped:', skipped.length,
      'notFound:', notFound.length, 'errors:', errors.length);
    return { linked, notFound, skipped, errors };
  }

  /**
   * Resync all agents' skill symlinks.
   * Reads each agent's config.json to determine their role.
   *
   * @param {string} [workspace] - Override workspace
   * @returns {Object<string, { linked: string[], notFound: string[], skipped: string[], errors: string[] }>}
   */
  syncAllAgents(workspace) {
    var ws = workspace || this.workspace;
    var agentsDir = path.join(ws, 'fleet', 'agents');
    var results = {};

    if (!fs.existsSync(agentsDir)) {
      console.log('[SkillDistributor] Agents directory not found:', agentsDir);
      return results;
    }

    var agents = fs.readdirSync(agentsDir).filter(function(d) {
      try { return fs.statSync(path.join(agentsDir, d)).isDirectory(); } catch (e) { return false; }
    });

    for (var i = 0; i < agents.length; i++) {
      var agentId = agents[i];
      var agentDir = path.join(agentsDir, agentId);
      var role = 'default';

      // Try to read role from config.json
      try {
        var configPath = path.join(agentDir, 'config.json');
        if (fs.existsSync(configPath)) {
          var config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
          role = config.role || 'default';
        }
      } catch (e) {
        console.warn('[SkillDistributor] Could not read config for', agentId, ':', e.message);
      }

      // Try SOUL.md as fallback for role detection
      if (role === 'default') {
        try {
          var soulPath = path.join(agentDir, 'SOUL.md');
          if (fs.existsSync(soulPath)) {
            var soul = fs.readFileSync(soulPath, 'utf8');
            var titleMatch = soul.match(/^#\s+.+?\s*—\s*(.+)/m);
            if (titleMatch) role = titleMatch[1].trim();
          }
        } catch (e) { /* ignore */ }
      }

      results[agentId] = this.distributeSkills(agentDir, role);
    }

    console.log('[SkillDistributor] Synced', Object.keys(results).length, 'agents');
    return results;
  }

  /**
   * List skills currently assigned to an agent.
   *
   * @param {string} agentDir - Absolute path to agent workspace
   * @returns {string[]}
   */
  getAgentSkills(agentDir) {
    var skillsDir = path.join(agentDir, 'skills');
    if (!fs.existsSync(skillsDir)) return [];

    try {
      return fs.readdirSync(skillsDir).filter(function(entry) {
        var fullPath = path.join(skillsDir, entry);
        try {
          return fs.statSync(fullPath).isDirectory();
        } catch (e) { return false; }
      });
    } catch (e) {
      console.error('[SkillDistributor] Error reading skills for', path.basename(agentDir), ':', e.message);
      return [];
    }
  }

  /**
   * Add a specific skill to an agent.
   *
   * @param {string} agentDir - Absolute path to agent workspace
   * @param {string} skillName - Skill to add
   * @returns {{ ok: boolean, error?: string }}
   */
  addSkillToAgent(agentDir, skillName) {
    var sourcePath = this.findSkill(skillName);
    if (!sourcePath) {
      console.log('[SkillDistributor] Skill not found:', skillName);
      return { ok: false, error: 'Skill not found in pool: ' + skillName };
    }

    var skillsDir = path.join(agentDir, 'skills');
    if (!fs.existsSync(skillsDir)) fs.mkdirSync(skillsDir, { recursive: true });

    var targetPath = path.join(skillsDir, skillName);
    if (fs.existsSync(targetPath)) {
      return { ok: true, error: 'Skill already assigned' };
    }

    try {
      fs.symlinkSync(sourcePath, targetPath);
      console.log('[SkillDistributor] Added skill', skillName, 'to', path.basename(agentDir));
      return { ok: true };
    } catch (e) {
      console.error('[SkillDistributor] Failed to add skill:', e.message);
      return { ok: false, error: e.message };
    }
  }

  /**
   * Remove a specific skill from an agent.
   *
   * @param {string} agentDir - Absolute path to agent workspace
   * @param {string} skillName - Skill to remove
   * @returns {{ ok: boolean, error?: string }}
   */
  removeSkillFromAgent(agentDir, skillName) {
    var targetPath = path.join(agentDir, 'skills', skillName);

    try {
      var stats = fs.lstatSync(targetPath);
      if (stats.isSymbolicLink()) {
        fs.unlinkSync(targetPath);
        console.log('[SkillDistributor] Removed skill', skillName, 'from', path.basename(agentDir));
        return { ok: true };
      } else {
        return { ok: false, error: 'Skill directory is not a symlink — refusing to delete user content' };
      }
    } catch (e) {
      if (e.code === 'ENOENT') return { ok: false, error: 'Skill not assigned: ' + skillName };
      return { ok: false, error: e.message };
    }
  }
}

module.exports = SkillDistributor;
