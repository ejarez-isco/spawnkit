/**
 * Shared Context Manager — SpawnKit V2 Phase 1
 * Manages fleet-wide shared directories using symlinks.
 *
 * The ApoMac model: agents share context via symlinked files
 * pointing to a central fleet/shared/ directory.
 *
 * @module shared-context-manager
 * @version 1.79.1
 */
'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Shared directory structure under fleet/shared/
 * @type {Object<string, string>}
 */
const SHARED_STRUCTURE = {
  'SHARED-CONTEXT.md': '# Fleet Shared Context\n\n## Active Missions\n_No active missions._\n\n## Fleet Priorities\n1. Quality over speed\n2. Shared learnings benefit all agents\n3. Document everything\n\n## Communication\n- Use inbox/outbox protocol\n- CEO coordinates cross-agent work\n- Contribute lessons to shared memory\n\n---\n*Last updated: ' + new Date().toISOString().slice(0, 10) + '*',
  'memory/lessons.md': '# Shared Lessons\n\nLessons learned across all fleet agents. Every agent can read and contribute.\n\n## Format\n- **[Date] [Agent]**: Lesson description\n\n## Lessons\n_No lessons yet._\n',
  'memory/patterns.md': '# Shared Patterns\n\nBest practices and recurring patterns discovered by fleet agents.\n\n## Format\n- **[Pattern Name]**: Description + when to use\n\n## Patterns\n_No patterns yet._\n'
};

/**
 * Map of agent-relative paths → shared-relative paths for symlinks.
 * @type {Array<{agentRel: string, sharedRel: string}>}
 */
const LINK_MAP = [
  { agentRel: 'SHARED-CONTEXT.md', sharedRel: 'SHARED-CONTEXT.md' },
  { agentRel: 'memory/lessons.md', sharedRel: 'memory/lessons.md' },
  { agentRel: 'memory/patterns.md', sharedRel: 'memory/patterns.md' }
];

class SharedContextManager {
  /**
   * @param {string} [userWorkspace] - Root workspace directory (contains fleet/)
   */
  constructor(userWorkspace) {
    this.workspace = userWorkspace || path.join(process.env.HOME || '', '.openclaw', 'workspace');
    this.sharedDir = path.join(this.workspace, 'fleet', 'shared');
    console.log('[SharedContextManager] Initialized. Shared dir:', this.sharedDir);
  }

  /**
   * Initialize the fleet/shared/ directory structure.
   * Creates all shared files if they don't exist.
   * Safe to call multiple times (idempotent).
   *
   * @param {string} [userWorkspace] - Override workspace path
   * @returns {{ created: string[], existing: string[] }}
   */
  initialize(userWorkspace) {
    if (userWorkspace) {
      this.workspace = userWorkspace;
      this.sharedDir = path.join(userWorkspace, 'fleet', 'shared');
    }

    const created = [];
    const existing = [];

    for (const [relPath, content] of Object.entries(SHARED_STRUCTURE)) {
      const fullPath = path.join(this.sharedDir, relPath);
      const dir = path.dirname(fullPath);

      // Ensure parent directory exists
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log('[SharedContextManager] Created directory:', dir);
      }

      if (fs.existsSync(fullPath)) {
        existing.push(relPath);
      } else {
        fs.writeFileSync(fullPath, content, 'utf8');
        created.push(relPath);
        console.log('[SharedContextManager] Created shared file:', relPath);
      }
    }

    // Ensure skills directory exists
    const skillsDir = path.join(this.sharedDir, 'skills');
    if (!fs.existsSync(skillsDir)) {
      fs.mkdirSync(skillsDir, { recursive: true });
      console.log('[SharedContextManager] Created shared skills directory');
    }

    console.log('[SharedContextManager] Initialized:', created.length, 'created,', existing.length, 'existing');
    return { created, existing };
  }

  /**
   * Create symlinks from an agent workspace to shared directories.
   * Falls back to file copy if symlinks are not supported.
   * Safe to call multiple times (idempotent).
   *
   * @param {string} agentDir - Absolute path to the agent's workspace directory
   * @returns {{ linked: string[], skipped: string[], copied: string[], errors: string[] }}
   */
  linkAgent(agentDir) {
    const linked = [];
    const skipped = [];
    const copied = [];
    const errors = [];

    // Ensure shared dir is initialized
    if (!fs.existsSync(this.sharedDir)) {
      this.initialize();
    }

    for (const { agentRel, sharedRel } of LINK_MAP) {
      const agentPath = path.join(agentDir, agentRel);
      const sharedPath = path.join(this.sharedDir, sharedRel);

      try {
        // Ensure parent directory exists in agent workspace
        const agentParent = path.dirname(agentPath);
        if (!fs.existsSync(agentParent)) {
          fs.mkdirSync(agentParent, { recursive: true });
        }

        // Check if shared target exists
        if (!fs.existsSync(sharedPath)) {
          console.log('[SharedContextManager] Shared target missing, creating:', sharedRel);
          const dir = path.dirname(sharedPath);
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
          const defaultContent = SHARED_STRUCTURE[sharedRel] || '# ' + path.basename(sharedRel) + '\n';
          fs.writeFileSync(sharedPath, defaultContent, 'utf8');
        }

        // Check current state of agent path
        if (fs.existsSync(agentPath) || fs.lstatSync(agentPath).isSymbolicLink()) {
          const stats = fs.lstatSync(agentPath);
          if (stats.isSymbolicLink()) {
            const target = fs.readlinkSync(agentPath);
            if (target === sharedPath) {
              skipped.push(agentRel);
              continue; // Already correctly linked
            }
            // Wrong target — remove and relink
            fs.unlinkSync(agentPath);
          } else {
            // Regular file exists — back it up and replace with symlink
            const backupPath = agentPath + '.pre-shared-backup';
            fs.renameSync(agentPath, backupPath);
            console.log('[SharedContextManager] Backed up existing file:', agentRel);
          }
        }
      } catch (e) {
        // lstatSync throws if path doesn't exist at all — that's fine
        if (e.code !== 'ENOENT') {
          errors.push(agentRel + ': ' + e.message);
          continue;
        }
      }

      // Create symlink
      try {
        fs.symlinkSync(sharedPath, agentPath);
        linked.push(agentRel);
        console.log('[SharedContextManager] Linked:', agentRel, '->', sharedRel);
      } catch (symlinkErr) {
        // Fallback: copy the file instead
        console.warn('[SharedContextManager] Symlink failed for', agentRel, '- falling back to copy:', symlinkErr.message);
        try {
          fs.copyFileSync(sharedPath, agentPath);
          copied.push(agentRel);
        } catch (copyErr) {
          errors.push(agentRel + ': ' + copyErr.message);
        }
      }
    }

    const agentName = path.basename(agentDir);
    console.log('[SharedContextManager] Agent', agentName, '- linked:', linked.length, 'skipped:', skipped.length, 'copied:', copied.length, 'errors:', errors.length);
    return { linked, skipped, copied, errors };
  }

  /**
   * Remove symlinks from an agent workspace.
   *
   * @param {string} agentDir - Absolute path to the agent's workspace directory
   * @returns {{ unlinked: string[], skipped: string[] }}
   */
  unlinkAgent(agentDir) {
    const unlinked = [];
    const skipped = [];

    for (const { agentRel } of LINK_MAP) {
      const agentPath = path.join(agentDir, agentRel);

      try {
        if (!fs.existsSync(agentPath) && !fs.lstatSync(agentPath).isSymbolicLink()) {
          skipped.push(agentRel);
          continue;
        }
      } catch (e) {
        skipped.push(agentRel);
        continue;
      }

      try {
        const stats = fs.lstatSync(agentPath);
        if (stats.isSymbolicLink()) {
          fs.unlinkSync(agentPath);
          unlinked.push(agentRel);
          console.log('[SharedContextManager] Unlinked:', agentRel);
        } else {
          skipped.push(agentRel);
        }
      } catch (e) {
        console.error('[SharedContextManager] Error unlinking', agentRel, ':', e.message);
        skipped.push(agentRel);
      }
    }

    console.log('[SharedContextManager] Unlinked', unlinked.length, 'files from', path.basename(agentDir));
    return { unlinked, skipped };
  }

  /**
   * Get a topology map of all agents and their shared links.
   *
   * @returns {Object} Map of { agents: { [agentId]: { linked: string[], specific: string[] } }, shared: { files: string[] } }
   */
  getTopology() {
    const agentsDir = path.join(this.workspace, 'fleet', 'agents');
    const topology = {
      shared: { files: [] },
      agents: {}
    };

    // List shared files
    try {
      const sharedFiles = this._walkRelative(this.sharedDir);
      topology.shared.files = sharedFiles;
    } catch (e) {
      console.error('[SharedContextManager] Error reading shared dir:', e.message);
    }

    // List agents and their link status
    try {
      if (!fs.existsSync(agentsDir)) return topology;
      const agents = fs.readdirSync(agentsDir).filter(function(d) {
        return fs.statSync(path.join(agentsDir, d)).isDirectory();
      });

      for (const agentId of agents) {
        const agentDir = path.join(agentsDir, agentId);
        const linked = [];
        const specific = [];

        for (const { agentRel } of LINK_MAP) {
          const agentPath = path.join(agentDir, agentRel);
          try {
            const stats = fs.lstatSync(agentPath);
            if (stats.isSymbolicLink()) {
              linked.push(agentRel);
            }
          } catch (e) {
            // File doesn't exist — not linked
          }
        }

        // List agent-specific files (non-symlinked .md files)
        try {
          const entries = fs.readdirSync(agentDir);
          for (const entry of entries) {
            if (!entry.endsWith('.md')) continue;
            const fullPath = path.join(agentDir, entry);
            try {
              const stats = fs.lstatSync(fullPath);
              if (!stats.isSymbolicLink()) {
                specific.push(entry);
              }
            } catch (e) { /* skip */ }
          }
        } catch (e) { /* skip */ }

        topology.agents[agentId] = { linked, specific };
      }
    } catch (e) {
      console.error('[SharedContextManager] Error building topology:', e.message);
    }

    return topology;
  }

  /**
   * Walk a directory and return relative paths of all files.
   * @param {string} dir
   * @param {string} [prefix]
   * @returns {string[]}
   * @private
   */
  _walkRelative(dir, prefix) {
    prefix = prefix || '';
    var results = [];
    if (!fs.existsSync(dir)) return results;
    var entries = fs.readdirSync(dir);
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var fullPath = path.join(dir, entry);
      var relPath = prefix ? prefix + '/' + entry : entry;
      try {
        var stats = fs.statSync(fullPath);
        if (stats.isDirectory()) {
          results = results.concat(this._walkRelative(fullPath, relPath));
        } else {
          results.push(relPath);
        }
      } catch (e) { /* skip */ }
    }
    return results;
  }
}

module.exports = SharedContextManager;
