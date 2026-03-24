'use strict';
/**
 * AutoEvolve Scheduler — Manages nightly evolution targets and cron.
 *
 * Registers targets for periodic evolution, runs nightly loops,
 * and integrates with the AutoEvolve Engine for execution.
 *
 * @module autoevolve-scheduler
 * @version 1.0.0
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TARGETS_FILENAME = '.autoevolve-targets.json';

class AutoEvolveScheduler {
  /**
   * @param {Object} opts
   * @param {string} opts.workspace - Root workspace path
   * @param {import('./autoevolve-engine').AutoEvolveEngine} opts.engine - AutoEvolve engine instance
   */
  constructor({ workspace, engine }) {
    this.workspace = workspace;
    this.engine = engine;
    this.targetsPath = path.join(workspace, TARGETS_FILENAME);
    /** @private Per-target lock map to prevent concurrent runs */
    this._runningTargets = new Map();
    console.log('[AutoEvolveScheduler] Initialized, targets at:', this.targetsPath);
  }

  /**
   * Check if a target is currently running. Returns true if locked.
   * @param {string} targetPath
   * @returns {boolean}
   */
  isRunning(targetPath) { return this._runningTargets.has(targetPath); }

  /**
   * Acquire lock for a target. Returns false if already running.
   * @param {string} targetPath
   * @returns {boolean}
   */
  _acquireLock(targetPath) {
    if (this._runningTargets.has(targetPath)) return false;
    this._runningTargets.set(targetPath, Date.now());
    return true;
  }

  /** Release lock for a target */
  _releaseLock(targetPath) { this._runningTargets.delete(targetPath); }

  /**
   * Register a target for nightly evolution.
   * @param {Object} config
   * @param {string} config.targetPath - Absolute path to the target file
   * @param {string} config.type - Type: 'skill' | 'soul' | 'custom'
   * @param {string} [config.evalScript] - Path to eval script (auto-generated if missing)
   * @param {string} [config.programMd] - Path to program.md (auto-generated if missing)
   * @param {number} [config.maxIterations=20] - Iterations per nightly run
   * @param {string} [config.schedule] - Cron expression override (not used by engine, for display)
   * @returns {Promise<Object>} Registered target record
   */
  async register(config) {
    const { targetPath, type = 'custom', evalScript, programMd, maxIterations = 20, schedule } = config;

    // Security: validate targetPath is within workspace
    const resolved = path.resolve(targetPath);
    if (!resolved.startsWith(path.resolve(this.workspace))) {
      throw new Error('targetPath must be within workspace');
    }

    if (!fs.existsSync(targetPath)) {
      throw new Error('Target file not found: ' + targetPath);
    }

    const targets = this._loadTargets();
    const id = crypto.createHash('md5').update(targetPath).digest('hex').substring(0, 12);

    const record = {
      id,
      targetPath,
      type,
      evalScript: evalScript || null,
      programMd: programMd || null,
      maxIterations,
      schedule: schedule || '0 2 * * *',
      registeredAt: new Date().toISOString(),
      lastRun: null,
      lastScore: null,
      totalRuns: 0,
    };

    // Replace existing or add new
    const existingIdx = targets.findIndex(t => t.targetPath === targetPath);
    if (existingIdx >= 0) {
      // Preserve stats from existing record
      record.lastRun = targets[existingIdx].lastRun;
      record.lastScore = targets[existingIdx].lastScore;
      record.totalRuns = targets[existingIdx].totalRuns;
      targets[existingIdx] = record;
      console.log('[AutoEvolveScheduler] Updated target:', targetPath);
    } else {
      targets.push(record);
      console.log('[AutoEvolveScheduler] Registered new target:', targetPath);
    }

    this._saveTargets(targets);
    return record;
  }

  /**
   * Unregister a target.
   * @param {string} targetPathOrId - Target path or ID
   * @returns {boolean} Whether a target was removed
   */
  async unregister(targetPathOrId) {
    const targets = this._loadTargets();
    const before = targets.length;
    const filtered = targets.filter(t => t.targetPath !== targetPathOrId && t.id !== targetPathOrId);
    this._saveTargets(filtered);
    const removed = before - filtered.length;
    console.log(`[AutoEvolveScheduler] Unregistered ${removed} target(s) matching: ${targetPathOrId}`);
    return removed > 0;
  }

  /**
   * List all registered targets with stats.
   * @returns {Array<Object>} Array of target records
   */
  async listTargets() {
    return this._loadTargets();
  }

  /**
   * Run all registered targets (nightly cron entry point).
   * @returns {Promise<Object>} Summary of all evolution runs
   */
  async runNightly() {
    const targets = this._loadTargets();
    console.log(`[AutoEvolveScheduler] Starting nightly run — ${targets.length} target(s)`);

    if (targets.length === 0) {
      console.log('[AutoEvolveScheduler] No targets registered, skipping');
      return { targets: 0, results: [] };
    }

    const results = [];

    for (const target of targets) {
      // Acquire per-target lock to prevent concurrent runs
      if (!this._acquireLock(target.targetPath)) {
        console.warn(`[AutoEvolveScheduler] Skipping ${target.targetPath} — already running`);
        results.push({ id: target.id, targetPath: target.targetPath, skipped: true, reason: 'already running' });
        continue;
      }
      console.log(`[AutoEvolveScheduler] Running: ${target.targetPath} (type: ${target.type})`);

      try {
        // Auto-generate eval script if not provided
        let evalScript = target.evalScript;
        if (!evalScript || !fs.existsSync(evalScript)) {
          console.log('[AutoEvolveScheduler] Auto-generating eval script for:', target.targetPath);
          const evalContent = await this.engine.generateEval(target.targetPath);
          evalScript = path.join(path.dirname(target.targetPath), 'eval-autoevolve.sh');
          fs.writeFileSync(evalScript, evalContent);
          fs.chmodSync(evalScript, '755');
          target.evalScript = evalScript;
        }

        // Auto-generate program.md if not provided
        let programMd = target.programMd;
        if (!programMd || !fs.existsSync(programMd)) {
          console.log('[AutoEvolveScheduler] Auto-generating program.md for:', target.targetPath);
          const programContent = await this.engine.generateProgram(target.targetPath);
          programMd = path.join(path.dirname(target.targetPath), 'program.md');
          fs.writeFileSync(programMd, programContent);
          target.programMd = programMd;
        }

        // Run evolution
        const report = await this.engine.evolve({
          targetPath: target.targetPath,
          evalScript,
          programMd,
          maxIterations: target.maxIterations,
          tag: `nightly-${new Date().toISOString().split('T')[0]}`,
        });

        // Update target stats
        target.lastRun = new Date().toISOString();
        target.lastScore = report.final;
        target.totalRuns++;

        results.push({
          id: target.id,
          targetPath: target.targetPath,
          type: target.type,
          ...report,
        });

        console.log(`[AutoEvolveScheduler] Completed: ${target.targetPath} — baseline=${report.baseline} final=${report.final}`);
      } catch (e) {
        console.error(`[AutoEvolveScheduler] Failed for ${target.targetPath}:`, e.message);
        results.push({
          id: target.id,
          targetPath: target.targetPath,
          type: target.type,
          error: e.message,
        });
      } finally {
        this._releaseLock(target.targetPath);
      }
    }

    // Save updated stats
    this._saveTargets(targets);

    // Save nightly report
    const reportPath = path.join(this.workspace, '.autoevolve-report.json');
    const report = {
      timestamp: new Date().toISOString(),
      targets: targets.length,
      results,
    };
    try {
      fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
      console.log('[AutoEvolveScheduler] Nightly report saved to:', reportPath);
    } catch (e) {
      console.error('[AutoEvolveScheduler] Failed to save report:', e.message);
    }

    return report;
  }

  /**
   * Set up an OpenClaw cron job for nightly evolution.
   * Note: This generates the cron command but actual scheduling depends
   * on the OpenClaw gateway cron infrastructure.
   * @param {string} [schedule='0 2 * * *'] - Cron expression
   * @param {string} [tz='UTC'] - Timezone
   * @returns {Object} Cron job configuration
   */
  async setupCron(schedule = '0 2 * * *', tz = 'UTC') {
    const cronConfig = {
      schedule,
      timezone: tz,
      command: 'autoevolve-nightly',
      description: 'AutoEvolve nightly evolution loop for registered targets',
      createdAt: new Date().toISOString(),
    };

    // Save cron config
    const cronPath = path.join(this.workspace, '.autoevolve-cron.json');
    try {
      fs.writeFileSync(cronPath, JSON.stringify(cronConfig, null, 2));
      console.log(`[AutoEvolveScheduler] Cron configured: ${schedule} (${tz})`);
    } catch (e) {
      console.error('[AutoEvolveScheduler] Failed to save cron config:', e.message);
    }

    return cronConfig;
  }

  /**
   * Load targets from disk.
   * @returns {Array<Object>}
   * @private
   */
  _loadTargets() {
    try {
      if (fs.existsSync(this.targetsPath)) {
        return JSON.parse(fs.readFileSync(this.targetsPath, 'utf8'));
      }
    } catch (e) {
      console.error('[AutoEvolveScheduler] Failed to load targets:', e.message);
    }
    return [];
  }

  /**
   * Save targets to disk.
   * @param {Array<Object>} targets
   * @private
   */
  _saveTargets(targets) {
    try {
      fs.writeFileSync(this.targetsPath, JSON.stringify(targets, null, 2));
    } catch (e) {
      console.error('[AutoEvolveScheduler] Failed to save targets:', e.message);
    }
  }
}

module.exports = { AutoEvolveScheduler };
