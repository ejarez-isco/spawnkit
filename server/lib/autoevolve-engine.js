'use strict';
/**
 * AutoEvolve Engine — The core ratchet loop for iterative file improvement.
 *
 * Port of the autoevolve skill to a backend module. Each iteration:
 * 1. Read target file + program.md + results history
 * 2. Call LLM to generate ONE improvement
 * 3. Run eval script, capture score
 * 4. Keep (git commit) or discard (git checkout) based on score comparison
 *
 * @module autoevolve-engine
 * @version 1.0.0
 */
const fs = require('fs');
const path = require('path');
const { execSync, execFileSync } = require('child_process');

// LLM call helper — uses CLIProxyAPI
const LLM_URL = process.env.LLM_PROXY_URL || 'http://127.0.0.1:8317';
const DEFAULT_MODEL = process.env.LLM_EVOLVE_MODEL || 'claude-sonnet-4-6';

/**
 * Call the LLM via CLIProxyAPI.
 * @param {string} model - Model ID
 * @param {string} systemPrompt - System prompt
 * @param {string} userPrompt - User prompt
 * @param {number} maxTokens - Max response tokens
 * @param {number} timeoutMs - Abort timeout
 * @returns {Promise<string>} LLM response text
 */
async function llmChat(model, systemPrompt, userPrompt, maxTokens = 4096, timeoutMs = 120000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(LLM_URL + '/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        stream: false,
        max_tokens: maxTokens,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`LLM ${resp.status}: ${errText.substring(0, 300)}`);
    }
    const data = await resp.json();
    return data?.choices?.[0]?.message?.content || '';
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
}

/**
 * Parse a score from the last line of stdout.
 * @param {string} stdout - Full stdout from eval script
 * @returns {number|null} Parsed score or null if invalid
 */
function parseScore(stdout) {
  if (!stdout || typeof stdout !== 'string') return null;
  const lines = stdout.trim().split('\n');
  const lastLine = lines[lines.length - 1].trim();
  const score = parseFloat(lastLine);
  if (isNaN(score) || !isFinite(score)) return null;
  return score;
}

/**
 * Run a shell command in a directory, return stdout.
 * @param {string} cmd - Shell command
 * @param {string} cwd - Working directory
 * @param {number} timeoutMs - Timeout in milliseconds
 * @returns {{ stdout: string, exitCode: number }}
 */
function runCommand(cmd, cwd, timeoutMs = 300000) {
  // Security: use execFileSync to avoid shell injection.
  // cmd must be a path to an executable script.
  const resolved = path.resolve(cwd, cmd);
  if (!fs.existsSync(resolved)) {
    console.error('[AutoEvolve] Eval script not found:', resolved);
    return { stdout: 'ERROR: eval script not found: ' + resolved, exitCode: 127 };
  }
  try {
    const stdout = execFileSync(resolved, [], {
      cwd,
      encoding: 'utf8',
      timeout: timeoutMs,
      stdio: ['pipe', 'pipe', 'pipe'],
      maxBuffer: 10 * 1024 * 1024,
    });
    return { stdout, exitCode: 0 };
  } catch (e) {
    return {
      stdout: (e.stdout || '') + '\n' + (e.stderr || ''),
      exitCode: e.status || 1,
    };
  }
}

/**
 * Git helper — run git command in a directory.
 * @param {string} args - Git arguments
 * @param {string} cwd - Working directory
 * @returns {string} stdout
 */
function git(args, cwd) {
  // Use execFileSync to avoid shell injection in git args
  const gitArgs = args.split(/\s+/).filter(Boolean);
  return execFileSync('git', gitArgs, { cwd, encoding: 'utf8', timeout: 15000 }).trim();
}

class AutoEvolveEngine {
  /**
   * @param {Object} opts
   * @param {string} opts.workspace - Root workspace path
   * @param {string} [opts.gatewayUrl] - OpenClaw gateway URL (unused for now, LLM via proxy)
   * @param {string} [opts.gatewayToken] - OpenClaw gateway token
   */
  constructor({ workspace, gatewayUrl, gatewayToken }) {
    this.workspace = workspace;
    this.gatewayUrl = gatewayUrl || '';
    this.gatewayToken = gatewayToken || '';
    console.log('[AutoEvolveEngine] Initialized for workspace:', workspace);
  }

  /**
   * Run one evolution iteration on a target file.
   * @param {Object} config
   * @param {string} config.targetPath - Absolute path to target file
   * @param {string} config.evalScript - Absolute path to eval script
   * @param {string} config.programMd - Contents of program.md
   * @param {number} config.iteration - Current iteration number (1-based)
   * @param {number} config.bestScore - Current best score
   * @param {string} config.resultsPath - Path to results.tsv
   * @param {string} [config.model] - LLM model override
   * @param {string} [config.workdir] - Working directory for eval
   * @param {number} [config.timeout] - Eval timeout in seconds
   * @param {number} [config.maxIterations] - Total iterations (for context)
   * @param {boolean} [config.minimize] - Lower score = better
   * @returns {Promise<Object>} Iteration result
   */
  async runIteration(config) {
    const {
      targetPath, evalScript, programMd, iteration, bestScore,
      resultsPath, model, workdir, timeout = 300,
      maxIterations = 50, minimize = false,
    } = config;
    const modelId = model || DEFAULT_MODEL;
    const evalCwd = workdir || path.dirname(targetPath);
    const targetFilename = path.basename(targetPath);

    console.log(`[AutoEvolveEngine] Iteration ${iteration}/${maxIterations} — best=${bestScore}`);

    // 1. Read current target file
    let targetContent;
    try {
      targetContent = fs.readFileSync(targetPath, 'utf8');
    } catch (e) {
      console.error('[AutoEvolveEngine] Cannot read target:', e.message);
      return { iteration, score: null, bestScore, status: 'eval-error', description: 'Cannot read target file: ' + e.message };
    }

    // 2. Read results history (last 10 lines)
    let recentHistory = 'iteration\tscore\tprev_score\tdelta\tstatus\tcommit\tdescription\n(no history yet)';
    try {
      if (fs.existsSync(resultsPath)) {
        const lines = fs.readFileSync(resultsPath, 'utf8').trim().split('\n');
        const header = lines[0];
        const tail = lines.slice(Math.max(1, lines.length - 10));
        recentHistory = [header, ...tail].join('\n');
      }
    } catch (e) {
      console.warn('[AutoEvolveEngine] Could not read results history:', e.message);
    }

    // 3. Compose LLM prompt
    const direction = minimize ? 'lower' : 'higher';
    const systemPrompt = `You are an autonomous evolution agent. You have ONE job: improve the target file to get a ${direction} score from the evaluation script.

## Rules
1. You may ONLY modify the content of \`${targetFilename}\` — output the COMPLETE new file content
2. Make exactly ONE focused change per iteration
3. If nothing promising comes to mind, respond with exactly: SKIP: <reason>
4. After the file content, on a NEW line, write: COMMIT: <short description of what you changed>

## Output Format
If making changes, output:
\`\`\`
<FULL FILE CONTENT>
\`\`\`
COMMIT: <description>

If skipping:
SKIP: <reason>`;

    const userPrompt = `## Target file: \`${targetFilename}\`
\`\`\`
${targetContent}
\`\`\`

## Program instructions
${programMd}

## Recent history (last 10 iterations)
\`\`\`
${recentHistory}
\`\`\`

## Current best score: ${bestScore}
## Current iteration: ${iteration}/${maxIterations}

Think carefully about what has been tried before (see history). Don't repeat failed approaches. Focus on high-confidence changes.`;

    // 4. Call LLM
    let llmResponse;
    try {
      llmResponse = await llmChat(modelId, systemPrompt, userPrompt, 8192, 120000);
    } catch (e) {
      console.error('[AutoEvolveEngine] LLM call failed:', e.message);
      return { iteration, score: null, bestScore, status: 'eval-error', description: 'LLM call failed: ' + e.message };
    }

    // 5. Parse LLM response
    if (!llmResponse || llmResponse.trim().startsWith('SKIP:')) {
      const reason = llmResponse ? llmResponse.trim().replace(/^SKIP:\s*/, '') : 'empty LLM response';
      console.log(`[AutoEvolveEngine] Iteration ${iteration}: SKIP — ${reason}`);
      this._appendResults(resultsPath, { iteration, score: bestScore, prevScore: bestScore, delta: '+0.0000', status: 'skip', commit: '-', description: reason });
      return { iteration, score: bestScore, bestScore, status: 'skip', description: reason };
    }

    // Extract file content from code block
    const codeBlockMatch = llmResponse.match(/```[\s\S]*?\n([\s\S]*?)```/);
    const commitMatch = llmResponse.match(/COMMIT:\s*(.+)/);
    const description = commitMatch ? commitMatch[1].trim() : 'LLM modification';

    if (!codeBlockMatch) {
      if (llmResponse.includes('SKIP:')) {
        const reason = llmResponse.match(/SKIP:\s*(.*)/)?.[1] || 'no changes';
        this._appendResults(resultsPath, { iteration, score: bestScore, prevScore: bestScore, delta: '+0.0000', status: 'skip', commit: '-', description: reason });
        return { iteration, score: bestScore, bestScore, status: 'skip', description: reason };
      }
      console.warn('[AutoEvolveEngine] No code block found in LLM response, using raw content');
    }

    const newContent = codeBlockMatch ? codeBlockMatch[1] : llmResponse.split('\nCOMMIT:')[0].trim();

    // 6. Write modified target
    try {
      fs.writeFileSync(targetPath, newContent);
    } catch (e) {
      console.error('[AutoEvolveEngine] Failed to write target:', e.message);
      return { iteration, score: null, bestScore, status: 'eval-error', description: 'Write failed: ' + e.message };
    }

    // 7. Run eval script
    let score = null;
    try {
      const evalResult = runCommand(evalScript, evalCwd, timeout * 1000);
      if (evalResult.exitCode !== 0) {
        console.error(`[AutoEvolveEngine] Eval exited ${evalResult.exitCode}`);
        try { git(`checkout -- "${targetPath}"`, evalCwd); } catch (e) { /* best effort */ }
        this._appendResults(resultsPath, { iteration, score: null, prevScore: bestScore, delta: '-', status: 'eval-error', commit: '-', description: `eval exit ${evalResult.exitCode}: ${description}` });
        return { iteration, score: null, bestScore, status: 'eval-error', description: `eval failed (exit ${evalResult.exitCode})` };
      }
      score = parseScore(evalResult.stdout);
      if (score === null) {
        console.error('[AutoEvolveEngine] Non-numeric eval output');
        try { git(`checkout -- "${targetPath}"`, evalCwd); } catch (e) { /* best effort */ }
        this._appendResults(resultsPath, { iteration, score: null, prevScore: bestScore, delta: '-', status: 'eval-error', commit: '-', description: `non-numeric output: ${description}` });
        return { iteration, score: null, bestScore, status: 'eval-error', description: 'eval output not numeric' };
      }
    } catch (e) {
      console.error('[AutoEvolveEngine] Eval execution error:', e.message);
      try { git(`checkout -- "${targetPath}"`, evalCwd); } catch (err) { /* best effort */ }
      this._appendResults(resultsPath, { iteration, score: null, prevScore: bestScore, delta: '-', status: 'eval-error', commit: '-', description: `eval error: ${e.message}` });
      return { iteration, score: null, bestScore, status: 'eval-error', description: 'eval error: ' + e.message };
    }

    // 8. Decision: keep or discard
    const isBetter = minimize ? (score < bestScore) : (score > bestScore);
    const isSidegrade = score === bestScore;
    const delta = score - bestScore;
    const deltaStr = (delta >= 0 ? '+' : '') + delta.toFixed(4);

    let status, commitHash = '-', newBestScore = bestScore;

    if (isBetter || isSidegrade) {
      status = 'keep';
      try {
        git(`add "${targetPath}"`, evalCwd);
        git(`commit -m "autoevolve: ${description.replace(/"/g, '\\"')}"`, evalCwd);
        commitHash = git('rev-parse --short HEAD', evalCwd);
        if (isBetter) newBestScore = score;
      } catch (e) {
        console.warn('[AutoEvolveEngine] Git commit failed, treating as discard:', e.message);
        try { git(`checkout -- "${targetPath}"`, evalCwd); } catch (err) { /* best effort */ }
        status = 'discard';
      }
    } else {
      status = 'discard';
      try { git(`checkout -- "${targetPath}"`, evalCwd); } catch (e) {
        console.error('[AutoEvolveEngine] Git checkout failed:', e.message);
      }
    }

    console.log(`[AutoEvolveEngine] Iteration ${iteration}: ${status} — score=${score} best=${newBestScore} delta=${deltaStr}`);

    // 9. Append to results
    this._appendResults(resultsPath, {
      iteration, score, prevScore: bestScore, delta: deltaStr,
      status, commit: commitHash, description,
    });

    return { iteration, score, bestScore: newBestScore, status, description, commit: commitHash };
  }

  /**
   * Run a full evolution loop on a target file.
   * @param {Object} config - Evolution configuration
   * @returns {Promise<Object>} Evolution report
   */
  async evolve(config) {
    const {
      targetPath, evalScript, maxIterations = 50, timeout = 300,
      stopAfter = 5, plateau = 10, workdir, model, minimize = false,
      tag,
    } = config;

    const evalCwd = workdir || path.dirname(targetPath);
    const resultsPath = path.join(path.dirname(targetPath), 'results.tsv');
    const branchTag = tag || new Date().toISOString().split('T')[0];
    const branchName = `autoevolve/${branchTag}`;

    console.log(`[AutoEvolveEngine] Starting evolution loop for: ${targetPath}`);
    console.log(`[AutoEvolveEngine] Max iterations: ${maxIterations}, stopAfter: ${stopAfter}, plateau: ${plateau}`);

    // Load program.md
    let programMd = '';
    if (config.programMd) {
      if (config.programMd.length < 500 && fs.existsSync(config.programMd)) {
        programMd = fs.readFileSync(config.programMd, 'utf8');
      } else {
        programMd = config.programMd;
      }
    } else {
      const autoProgram = path.join(path.dirname(targetPath), 'program.md');
      if (fs.existsSync(autoProgram)) {
        programMd = fs.readFileSync(autoProgram, 'utf8');
      } else {
        programMd = 'Improve this file. Make it better structured, clearer, and more complete.';
      }
    }

    // 1. Setup: create git branch
    try {
      git(`checkout -b "${branchName}"`, evalCwd);
      console.log(`[AutoEvolveEngine] Created branch: ${branchName}`);
    } catch (e) {
      try {
        git(`checkout "${branchName}"`, evalCwd);
        console.log(`[AutoEvolveEngine] Switched to existing branch: ${branchName}`);
      } catch (e2) {
        console.error('[AutoEvolveEngine] Cannot create/switch to branch:', e2.message);
        return { baseline: 0, final: 0, delta: 0, iterations: 0, kept: 0, discarded: 0, skipped: 0, errors: 0, stopReason: 'git branch error: ' + e2.message };
      }
    }

    // 2. Run baseline eval
    const baselineResult = runCommand(evalScript, evalCwd, timeout * 1000);
    const baseline = parseScore(baselineResult.stdout);
    if (baseline === null) {
      console.error('[AutoEvolveEngine] Baseline eval failed — cannot start');
      return { baseline: 0, final: 0, delta: 0, iterations: 0, kept: 0, discarded: 0, skipped: 0, errors: 0, stopReason: 'baseline eval failed' };
    }

    console.log(`[AutoEvolveEngine] Baseline score: ${baseline}`);

    // Initialize results.tsv
    const baselineCommit = git('rev-parse --short HEAD', evalCwd);
    const header = 'iteration\tscore\tprev_score\tdelta\tstatus\tcommit\tdescription';
    const baselineLine = `0\t${baseline}\t-\t-\tbaseline\t${baselineCommit}\tbaseline evaluation`;
    fs.writeFileSync(resultsPath, header + '\n' + baselineLine + '\n');

    // 3. Loop
    let bestScore = baseline;
    let consecutiveDiscards = 0;
    let lastImprovementIter = 0;
    let evalCrashCount = 0;
    let kept = 0, discarded = 0, skipped = 0, errors = 0;
    let completed = 0;
    let stopReason = 'max iterations reached';

    for (let i = 1; i <= maxIterations; i++) {
      const result = await this.runIteration({
        targetPath, evalScript, programMd, iteration: i,
        bestScore, resultsPath, model, workdir, timeout,
        maxIterations, minimize,
      });

      completed = i;

      switch (result.status) {
        case 'keep':
          kept++;
          if (result.bestScore !== bestScore) {
            consecutiveDiscards = 0;
            lastImprovementIter = i;
            evalCrashCount = 0;
          } else {
            consecutiveDiscards = 0;
          }
          bestScore = result.bestScore;
          break;
        case 'discard':
          discarded++;
          consecutiveDiscards++;
          break;
        case 'skip':
          skipped++;
          break;
        case 'eval-error':
          errors++;
          consecutiveDiscards++;
          evalCrashCount++;
          break;
      }

      // Check stop conditions
      if (consecutiveDiscards >= stopAfter) {
        stopReason = `agent stuck after ${consecutiveDiscards} consecutive discards`;
        break;
      }
      if ((i - lastImprovementIter) >= plateau) {
        stopReason = `plateau — no improvement in ${plateau} iterations`;
        break;
      }
      if (evalCrashCount >= 3) {
        stopReason = `eval infrastructure broken — ${evalCrashCount} consecutive crashes`;
        break;
      }
    }

    const delta = bestScore - baseline;
    console.log(`[AutoEvolveEngine] Evolution complete: baseline=${baseline} final=${bestScore} delta=${delta.toFixed(4)} reason="${stopReason}"`);

    return {
      baseline, final: bestScore, delta, iterations: completed,
      kept, discarded, skipped, errors, stopReason,
      branch: branchName,
    };
  }

  /**
   * Generate an eval script for a skill file using LLM.
   * @param {string} skillPath - Path to the SKILL.md file
   * @returns {Promise<string>} Eval script content (bash)
   */
  async generateEval(skillPath) {
    console.log('[AutoEvolveEngine] Generating eval script for:', skillPath);
    let skillContent;
    try {
      skillContent = fs.readFileSync(skillPath, 'utf8');
    } catch (e) {
      throw new Error('Cannot read skill file: ' + e.message);
    }

    const systemPrompt = `You are an expert at creating evaluation scripts for AI agent skills.
Output ONLY a bash script (no explanation, no markdown fences). The script must:
1. Accept zero arguments
2. Read the skill file directly from a known path
3. Check 30 binary criteria across 6 categories (5 each):
   - Structure: frontmatter, when-to-use, when-not-to, overview, description
   - Clarity: code blocks, headers, examples, numbered steps, conciseness
   - Actionability: deliverables, quality criteria, constraints, error handling, time estimates
   - Completeness: tool refs, domain depth, edge cases, scenarios, tables
   - Best Practices: templates, verification, anti-patterns, integration, iteration
   - Agent-Native: addresses agent, decision framework, scope, memory, composability
4. Print the score (0.0 - 1.0) as the LAST line
5. Exit 0 on success`;

    const userPrompt = `Generate an eval script for this skill file at: ${skillPath}\n\nSkill content:\n${skillContent.substring(0, 3000)}`;

    const script = await llmChat(DEFAULT_MODEL, systemPrompt, userPrompt, 4096, 60000);
    return script.replace(/^```[a-z]*\n/gm, '').replace(/```$/gm, '').trim();
  }

  /**
   * Generate a program.md for a skill file using LLM.
   * @param {string} skillPath - Path to the SKILL.md file
   * @returns {Promise<string>} program.md content
   */
  async generateProgram(skillPath) {
    console.log('[AutoEvolveEngine] Generating program.md for:', skillPath);
    let skillContent;
    try {
      skillContent = fs.readFileSync(skillPath, 'utf8');
    } catch (e) {
      throw new Error('Cannot read skill file: ' + e.message);
    }

    const systemPrompt = `You are an expert at writing evolution programs for iterative file improvement.
Output ONLY the program.md content (no explanation). Include:
1. What this file does and what the eval metric measures
2. Strategies to try (ordered by likely impact)
3. Anti-patterns to avoid
4. Quality bar description`;

    const userPrompt = `Generate a program.md for evolving this skill:\n\n${skillContent.substring(0, 3000)}`;

    return await llmChat(DEFAULT_MODEL, systemPrompt, userPrompt, 2048, 60000);
  }

  /**
   * Append a row to results.tsv.
   * @param {string} resultsPath - Path to results.tsv
   * @param {Object} row - Row data
   * @private
   */
  _appendResults(resultsPath, { iteration, score, prevScore, delta, status, commit, description }) {
    const line = `${iteration}\t${score ?? '-'}\t${prevScore ?? '-'}\t${delta}\t${status}\t${commit}\t${description}`;
    try {
      fs.appendFileSync(resultsPath, line + '\n');
    } catch (e) {
      console.error('[AutoEvolveEngine] Failed to append results:', e.message);
    }
  }
}

module.exports = { AutoEvolveEngine, parseScore };
