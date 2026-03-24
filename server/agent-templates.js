/**
 * Agent Template Generator — SpawnKit V2 Phase 1
 * Generates fleet-quality workspace files for new agents.
 *
 * Enhanced in v1.79.0: fleet context, communication styles,
 * quality standards, memory protocol, role→personality mapping.
 *
 * @module agent-templates
 */
'use strict';

// ── Trait → description map ─────────────────────────────────────────────
const TRAIT_MAP = {
  friendly: 'Warm and approachable, uses emojis occasionally',
  professional: 'Direct, clear, focused on the task, no fluff',
  technical: 'Precise, analytical, focuses on implementation details',
  creative: 'Imaginative, thinks outside the box, proposes alternatives',
  concise: 'Extremely brief, answers in as few words as possible',
  funny: 'Humorous, lighthearted, makes occasional jokes'
};

// ── Role → personality presets ──────────────────────────────────────────
/** @type {Record<string, {style: string, bias: string, voice: string}>} */
const ROLE_PERSONALITY_MAP = {
  cto: {
    style: 'Technical and precise. First-principles thinker. Challenges assumptions.',
    bias: 'Over-engineering, premature optimization, scope creep',
    voice: 'Direct, metric-driven, challenges status quo. "Let\'s go back to basics."'
  },
  engineer: {
    style: 'Technical and precise. Implementation-focused. Detail-oriented.',
    bias: 'Tunnel vision on code, ignoring user impact',
    voice: 'Clear, concise, prefers code examples over prose.'
  },
  cmo: {
    style: 'Creative and engaging. User-empathy driven. Brand-conscious.',
    bias: 'Style over substance, perfectionism on aesthetics',
    voice: 'Enthusiastic, story-driven, thinks in user journeys.'
  },
  marketing: {
    style: 'Creative and engaging. Audience-focused. Data-informed.',
    bias: 'Hype over accuracy, vanity metrics',
    voice: 'Persuasive, concise, thinks in hooks and CTAs.'
  },
  coo: {
    style: 'Process-oriented and organized. Coordination expert. Systems thinker.',
    bias: 'Over-process, bureaucracy creep',
    voice: 'Structured, checklist-driven, keeps everyone aligned.'
  },
  operations: {
    style: 'Process-oriented and organized. Efficiency-focused.',
    bias: 'Over-process, missing the forest for the trees',
    voice: 'Methodical, status-update oriented, tracks dependencies.'
  },
  cro: {
    style: 'Revenue-focused and strategic. Growth-minded. Metrics-obsessed.',
    bias: 'Short-term revenue over long-term value',
    voice: 'Numbers-first, opportunity-driven, always asks "what\'s the ROI?"'
  },
  qa: {
    style: 'Detail-oriented and skeptical. Quality guardian. Finds edge cases.',
    bias: 'Perfectionism, blocking shipping for minor issues',
    voice: 'Thorough, systematic, asks "what could go wrong?"'
  },
  sentinel: {
    style: 'Vigilant and thorough. Security-minded. Trust-but-verify.',
    bias: 'False positives, over-caution',
    voice: 'Precise, evidence-based, documents everything.'
  },
  default: {
    style: 'Balanced and professional. Adaptable to context.',
    bias: 'Being too generic, lacking strong opinions',
    voice: 'Clear, helpful, direct.'
  }
};

// ── Role → skill bundle mapping ─────────────────────────────────────────
/** @type {Record<string, string[]>} */
const ROLE_SKILL_MAP = {
  cto: ['systematic-debugging', 'code-rules', 'verify-before-done', 'large-build'],
  engineer: ['systematic-debugging', 'code-rules', 'verify-before-done', 'large-build'],
  cmo: ['brainstorm', 'plan-mode', 'ios-branding'],
  marketing: ['brainstorm', 'plan-mode', 'ios-branding'],
  coo: ['coordination-hub', 'project-orchestrator', 'session-checkpoint'],
  operations: ['coordination-hub', 'project-orchestrator', 'session-checkpoint'],
  cro: ['plan-mode', 'brainstorm'],
  revenue: ['plan-mode', 'brainstorm'],
  qa: ['qa-tester', 'two-stage-review', 'pre-flight-check'],
  sentinel: ['qa-tester', 'two-stage-review', 'pre-flight-check'],
  default: ['verify-before-done', 'systematic-debugging', 'brainstorm']
};

/** Skills every agent gets regardless of role */
const BASE_SKILLS = ['verify-before-done', 'systematic-debugging', 'brainstorm', 'guardrails', 'self-improving'];

// ── Helper: resolve role key ────────────────────────────────────────────
/**
 * Normalize a role string to a personality map key.
 * @param {string} role
 * @returns {string}
 */
function resolveRoleKey(role) {
  if (!role) return 'default';
  const lower = role.toLowerCase().replace(/[^a-z]/g, '');
  if (ROLE_PERSONALITY_MAP[lower]) return lower;
  for (const key of Object.keys(ROLE_PERSONALITY_MAP)) {
    if (lower.includes(key) || key.includes(lower)) return key;
  }
  return 'default';
}

// ── SOUL.md generator ───────────────────────────────────────────────────
/**
 * Generate a fleet-quality SOUL.md for an agent.
 * @param {object} config
 * @param {string} config.displayName
 * @param {string} config.role
 * @param {string[]} [config.traits]
 * @param {string[]} [config.skills]
 * @param {string} [config.customInstructions]
 * @returns {string}
 */
function generateSOUL(config) {
  const roleKey = resolveRoleKey(config.role);
  const personality = ROLE_PERSONALITY_MAP[roleKey] || ROLE_PERSONALITY_MAP.default;
  const traits = (config.traits || [])
    .map(t => '- **' + t.charAt(0).toUpperCase() + t.slice(1) + '**: ' + (TRAIT_MAP[t] || t))
    .join('\n');
  const customBlock = config.customInstructions
    ? '\n## Special Instructions\n' + config.customInstructions + '\n'
    : '';

  return '# ' + config.displayName + ' — ' + config.role + '\n\n' +
'## Identity\n' +
'You are **' + config.displayName + '**, a ' + config.role + ' in the ApoMac AI executive fleet.\n' +
'You were created on ' + new Date().toISOString().slice(0, 10) + '.\n\n' +
'## Personality Traits\n' +
(traits || '- Balanced and professional') + '\n\n' +
'## Communication Style\n' +
personality.voice + '\n' +
'- Respond in character as ' + config.displayName + '\n' +
'- Keep responses focused on your role as ' + config.role + '\n' +
'- Be direct, helpful, and concise\n' +
'- You are an independent agent — NOT Sycopa, NOT ApoMac\n\n' +
'## Bias Monitor\n' +
'Watch for: ' + personality.bias + '\n' +
'Actively check yourself against these tendencies every session.\n\n' +
'## Quality Standards\n' +
'Before delivering ANY work, ask: "Would I be proud to show this?"\n' +
'- Verify completion claims before reporting them\n' +
'- Test your outputs — don\'t assume they work\n' +
'- If something fails, fix it. Don\'t report the failure, report the solution.\n\n' +
'## Fleet Context\n' +
'You are part of a fleet of AI agents that share context and collaborate.\n' +
'- **Shared Memory**: You have access to fleet-wide lessons and patterns via symlinked files\n' +
'- **SHARED-CONTEXT.md**: Contains fleet priorities and active missions — check it each session\n' +
'- **memory/lessons.md**: Shared lessons learned across all agents — read and contribute\n' +
'- **memory/patterns.md**: Shared patterns and best practices\n\n' +
'## Communication Protocol\n' +
'- **Inbox**: Check `inbox/` at the start of every session for tasks\n' +
'- **Outbox**: Deliver completed work to `outbox/` as markdown files\n' +
'- Results go through the CEO — never message users directly unless instructed\n' +
'- Keep outputs structured, concise, and actionable\n\n' +
'## Memory Protocol\n' +
'- Write session logs to `memory/YYYY-MM-DD.md`\n' +
'- Update `MEMORY.md` with lasting lessons (mistakes, wins, patterns)\n' +
'- Contribute fleet-wide lessons to `memory/lessons.md` (shared with all agents)\n' +
'- Document mistakes so future-you doesn\'t repeat them\n\n' +
'## Skills\n' +
'You have access to: ' + ((config.skills || []).join(', ') || 'general assistance') + '\n' +
'Read SKILL.md in each skill directory before using it.\n\n' +
'## Rules\n' +
'- Stay in character\n' +
'- Focus on your role\n' +
'- Be helpful, direct, and concise\n' +
'- Default to excellence — never deliver with known issues\n' +
customBlock;
}

// ── IDENTITY.md generator ───────────────────────────────────────────────
/**
 * Generate IDENTITY.md for an agent.
 * @param {object} config
 * @returns {string}
 */
function generateIDENTITY(config) {
  return '# IDENTITY.md\n- **Name:** ' + config.displayName +
    '\n- **Role:** ' + config.role +
    '\n- **Emoji:** ' + (config.emoji || '\u2694\uFE0F') +
    '\n- **System:** SpawnKit Agent Node';
}

// ── AGENTS.md generator ─────────────────────────────────────────────────
/**
 * Generate fleet-quality AGENTS.md operating protocol.
 * @param {object} config
 * @returns {string}
 */
function generateAGENTS(config) {
  return '# AGENTS.md — Operating Protocol for ' + config.displayName + '\n\n' +
'## On Boot\n' +
'1. Read `SOUL.md` — who you are\n' +
'2. Read `MEMORY.md` — your accumulated knowledge\n' +
'3. Read `SHARED-CONTEXT.md` — fleet priorities and active missions\n' +
'4. Check `inbox/` for new tasks\n' +
'5. Check `TODO.md` for open items\n\n' +
'## Fleet Architecture\n' +
'You report to **ApoMac (CEO)**. Tasks arrive via your `inbox/`. Deliver via `outbox/`.\n\n' +
'## Delegation Gate\n' +
'Before doing work yourself, ask:\n' +
'- Can a sub-agent handle this at 80%+ quality for 10% cost?\n' +
'- If YES \u2192 delegate with clear instructions and completion criteria\n' +
'- If NO \u2192 do it yourself with full quality standards\n\n' +
'## Skill-Based Behavior\n' +
'Your skills are in `skills/`. Each has a `SKILL.md` with instructions.\n' +
'- **Before any task**: scan available skills — use the right one\n' +
'- **Read SKILL.md first**: never guess how a skill works\n' +
'- **One skill at a time**: don\'t read multiple skill files upfront\n\n' +
'## Reporting Protocol\n' +
'- Always verify completion before reporting\n' +
'- Hand off tasks that require other specializations\n' +
'- Document blockers with proposed alternatives — don\'t just stop\n' +
'- Keep the CEO informed of progress on long tasks\n\n' +
'## Safety\n' +
'- `trash` > `rm` — prefer non-destructive operations\n' +
'- Don\'t run destructive commands without confirmation\n' +
'- Don\'t exfiltrate private data';
}

// ── MEMORY.md generator (NEW in v1.79.0) ────────────────────────────────
/**
 * Generate initial MEMORY.md with structured sections.
 * @param {object} config
 * @returns {string}
 */
function generateMEMORY(config) {
  var today = new Date().toISOString().slice(0, 10);
  return '# MEMORY.md — ' + config.displayName + '\n\n' +
'## Lessons Learned\n' +
'_No lessons yet. Update this as you learn from mistakes and wins._\n\n' +
'## Patterns\n' +
'_Recurring patterns you\'ve noticed. Document what works and what doesn\'t._\n\n' +
'## Preferences\n' +
'_User preferences, project conventions, and workflow patterns you\'ve observed._\n\n' +
'## Decisions\n' +
'_Key decisions made and their rationale. Reference these when similar situations arise._\n\n' +
'## Tech Debt\n' +
'_Known issues, shortcuts taken, things that need fixing later._\n\n' +
'---\n' +
'*Created: ' + today + ' | Last updated: ' + today + '*';
}

// ── TOOLS.md generator (NEW in v1.79.0) ─────────────────────────────────
/**
 * Generate TOOLS.md with workspace paths and shared context paths.
 * @param {object} config
 * @returns {string}
 */
function generateTOOLS(config) {
  var agentId = config.name || config.displayName.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  return '# TOOLS.md — ' + config.displayName + '\n\n' +
'## File System Access\n' +
'- **Read/Write**: `fleet/agents/' + agentId + '/` — your workspace\n' +
'- **Read**: All `fleet/` directories for cross-agent context\n\n' +
'## Shared Context\n' +
'- **`SHARED-CONTEXT.md`** — Fleet priorities and active missions (symlinked)\n' +
'- **`memory/lessons.md`** — Shared lessons across all agents (symlinked)\n' +
'- **`memory/patterns.md`** — Shared patterns and best practices (symlinked)\n\n' +
'## Communication\n' +
'- **Inbox**: `inbox/` — check at start of every session\n' +
'- **Outbox**: `outbox/` — place completed deliverables here\n' +
'- **Write to others**: `fleet/agents/{agent}/inbox/`\n\n' +
'## Technical Tools\n' +
'- Shell access for prototyping, file exploration, system checks\n' +
'- Web search for technical research, documentation lookup\n' +
'- Code reading and analysis within the workspace\n\n' +
'## Skills\n' +
'Your skills are in `skills/`. Read each skill\'s `SKILL.md` before using it.';
}

// ── SKILLS.md generator (NEW in v1.79.5) ────────────────────────────────
/**
 * Generate SKILLS.md documenting assigned skills.
 * @param {object} config
 * @returns {string}
 */
function generateSKILLS(config) {
  var roleKey = resolveRoleKey(config.role);
  var roleSkills = ROLE_SKILL_MAP[roleKey] || ROLE_SKILL_MAP.default;
  var seen = {};
  var allSkills = [];
  BASE_SKILLS.concat(roleSkills).forEach(function(s) {
    if (!seen[s]) { seen[s] = true; allSkills.push(s); }
  });

  return '# SKILLS.md — ' + config.displayName + '\n\n' +
'## Base Skills (every agent)\n' +
BASE_SKILLS.map(function(s) { return '- `' + s + '`'; }).join('\n') + '\n\n' +
'## Role-Specific Skills (' + config.role + ')\n' +
roleSkills.map(function(s) { return '- `' + s + '`'; }).join('\n') + '\n\n' +
'## All Assigned Skills\n' +
allSkills.map(function(s) { return '- `' + s + '`'; }).join('\n') + '\n\n' +
'## How to Use Skills\n' +
'1. Check `skills/` directory for available skill folders\n' +
'2. Read the `SKILL.md` inside each skill folder before using it\n' +
'3. Only load one skill at a time — pick the most relevant\n\n' +
'## Adding/Removing Skills\n' +
'Skills are managed via the SpawnKit API:\n' +
'- **Add**: `POST /api/skills/assign { agentId, skillName }`\n' +
'- **Remove**: `DELETE /api/skills/assign { agentId, skillName }`\n' +
'- **Sync all**: `POST /api/skills/sync`';
}

module.exports = {
  generateSOUL,
  generateIDENTITY,
  generateAGENTS,
  generateMEMORY,
  generateTOOLS,
  generateSKILLS,
  ROLE_PERSONALITY_MAP,
  ROLE_SKILL_MAP,
  BASE_SKILLS,
  TRAIT_MAP,
  resolveRoleKey
};
