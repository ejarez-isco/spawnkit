'use strict';
/**
 * Skill Proposer — LLM-powered skill proposal generation from detected patterns.
 *
 * When the Task Pattern Tracker detects repetitive tasks, the Skill Proposer
 * generates a full SKILL.md proposal that can be accepted (created) or dismissed.
 *
 * @module skill-proposer
 * @version 1.0.0
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PROPOSALS_DIR = '.skill-proposals';
const LLM_URL = process.env.LLM_PROXY_URL || 'http://127.0.0.1:8317';
const LLM_MODEL = process.env.LLM_PROPOSE_MODEL || 'claude-sonnet-4-6';

/**
 * Call LLM for skill proposal generation.
 * @param {string} systemPrompt
 * @param {string} userPrompt
 * @returns {Promise<string>}
 */
async function llmCall(systemPrompt, userPrompt) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const resp = await fetch(LLM_URL + '/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: LLM_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        stream: false,
        max_tokens: 4096,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`LLM ${resp.status}: ${errText.substring(0, 200)}`);
    }
    const data = await resp.json();
    return data?.choices?.[0]?.message?.content || '';
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
}

class SkillProposer {
  /**
   * @param {Object} opts
   * @param {string} opts.workspace - Root workspace path
   * @param {string} [opts.gatewayUrl] - Gateway URL (for future use)
   * @param {string} [opts.gatewayToken] - Gateway token (for future use)
   */
  constructor({ workspace, gatewayUrl, gatewayToken }) {
    this.workspace = workspace;
    this.proposalsDir = path.join(workspace, PROPOSALS_DIR);
    this.gatewayUrl = gatewayUrl || '';
    this.gatewayToken = gatewayToken || '';
    // Ensure proposals directory exists
    if (!fs.existsSync(this.proposalsDir)) {
      fs.mkdirSync(this.proposalsDir, { recursive: true });
    }
    console.log('[SkillProposer] Initialized, proposals at:', this.proposalsDir);
  }

  /**
   * Generate a skill proposal from a detected pattern.
   * @param {Object} pattern
   * @param {string} pattern.category - Task category
   * @param {string[]} pattern.keywords - Matched keywords
   * @param {number} pattern.frequency - How often this pattern occurred
   * @param {Array} [pattern.examples] - Example interactions
   * @returns {Promise<Object>} Proposal object
   */
  async propose(pattern) {
    const { category, keywords, frequency, examples = [] } = pattern;
    console.log(`[SkillProposer] Generating proposal for: ${category} [${keywords.join(', ')}] (freq: ${frequency})`);

    const exampleTexts = examples.map((e, i) => `${i + 1}. [${e.type}] category=${e.category}, keywords=${(e.keywords || []).join(',')}`).join('\n');

    const systemPrompt = `You are an expert at designing OpenClaw agent skills.
Generate a complete skill proposal as valid JSON with these fields:
- name: slug (lowercase, hyphens, e.g. "auto-code-review")
- displayName: Human-readable name
- description: One-line description for the skill index
- triggerPhrases: Array of 5-10 phrases that should activate this skill
- skillMd: Complete SKILL.md content with proper YAML frontmatter, sections, and agent-native instructions

The SKILL.md MUST include:
1. YAML frontmatter (---name, description, metadata---)
2. Overview section
3. When to use / When NOT to use
4. Step-by-step instructions
5. Examples
6. Quality criteria
7. Error handling guidance

Output ONLY valid JSON, no markdown fences, no explanation.`;

    const userPrompt = `Create a skill proposal for this detected pattern:
- Category: ${category}
- Keywords: ${keywords.join(', ')}
- Frequency: ${frequency} times in the last 7 days
- Example interactions:
${exampleTexts || '(no examples available)'}

The skill should automate or streamline this repeated pattern.`;

    let proposal;
    try {
      const response = await llmCall(systemPrompt, userPrompt);
      // Try to parse as JSON — strip any markdown fences first
      const cleaned = response.replace(/^```[a-z]*\n/gm, '').replace(/```$/gm, '').trim();
      proposal = JSON.parse(cleaned);
    } catch (e) {
      console.error('[SkillProposer] LLM response parse error:', e.message);
      // Generate a minimal proposal as fallback
      const slug = `auto-${category}-${keywords[0] || 'task'}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');
      proposal = {
        name: slug,
        displayName: `Auto ${category} ${keywords[0] || 'Task'}`,
        description: `Automated skill for ${category} tasks involving ${keywords.join(', ')}`,
        triggerPhrases: keywords.map(k => `help me ${k}`),
        skillMd: this._generateFallbackSkillMd(slug, category, keywords),
      };
    }

    // Ensure required fields
    if (!proposal.name) proposal.name = `auto-${category}-${Date.now()}`;
    if (!proposal.displayName) proposal.displayName = proposal.name;
    if (!proposal.description) proposal.description = `Auto-generated skill for ${category}`;
    if (!proposal.skillMd) proposal.skillMd = this._generateFallbackSkillMd(proposal.name, category, keywords);

    // Create proposal record
    const id = crypto.createHash('md5').update(proposal.name + Date.now()).digest('hex').substring(0, 12);
    const record = {
      id,
      ...proposal,
      pattern: { category, keywords, frequency },
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    // Save to disk
    const proposalPath = path.join(this.proposalsDir, `${id}.json`);
    fs.writeFileSync(proposalPath, JSON.stringify(record, null, 2));
    console.log(`[SkillProposer] Proposal saved: ${id} (${proposal.name})`);

    return record;
  }

  /**
   * List all pending proposals.
   * @returns {Promise<Array<Object>>}
   */
  async listProposals() {
    try {
      if (!fs.existsSync(this.proposalsDir)) return [];
      const files = fs.readdirSync(this.proposalsDir).filter(f => f.endsWith('.json'));
      const proposals = [];
      for (const file of files) {
        try {
          const data = JSON.parse(fs.readFileSync(path.join(this.proposalsDir, file), 'utf8'));
          if (data.status === 'pending') {
            proposals.push(data);
          }
        } catch (e) {
          console.warn('[SkillProposer] Skipping malformed proposal:', file);
        }
      }
      return proposals.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (e) {
      console.error('[SkillProposer] Failed to list proposals:', e.message);
      return [];
    }
  }

  /**
   * Accept a proposal — create the skill directory and SKILL.md.
   * @param {string} proposalId - Proposal ID
   * @returns {Promise<{ skillPath: string, name: string }>}
   */
  async accept(proposalId) {
    const proposalPath = path.join(this.proposalsDir, `${proposalId}.json`);
    if (!fs.existsSync(proposalPath)) {
      throw new Error('Proposal not found: ' + proposalId);
    }

    const proposal = JSON.parse(fs.readFileSync(proposalPath, 'utf8'));
    console.log(`[SkillProposer] Accepting proposal: ${proposalId} (${proposal.name})`);

    // Create skill directory
    const skillDir = path.join(this.workspace, 'skills', proposal.name);
    if (!fs.existsSync(skillDir)) {
      fs.mkdirSync(skillDir, { recursive: true });
    }

    // Write SKILL.md
    const skillMdPath = path.join(skillDir, 'SKILL.md');
    fs.writeFileSync(skillMdPath, proposal.skillMd);
    console.log(`[SkillProposer] Created skill at: ${skillMdPath}`);

    // Mark proposal as accepted and remove
    proposal.status = 'accepted';
    proposal.acceptedAt = new Date().toISOString();
    fs.writeFileSync(proposalPath, JSON.stringify(proposal, null, 2));

    // Clean up: delete proposal file
    try { fs.unlinkSync(proposalPath); } catch (e) { /* best effort */ }

    return { skillPath: skillMdPath, name: proposal.name };
  }

  /**
   * Dismiss a proposal.
   * @param {string} proposalId - Proposal ID
   * @returns {Promise<boolean>}
   */
  async dismiss(proposalId) {
    const proposalPath = path.join(this.proposalsDir, `${proposalId}.json`);
    if (!fs.existsSync(proposalPath)) {
      return false;
    }

    console.log(`[SkillProposer] Dismissing proposal: ${proposalId}`);
    try { fs.unlinkSync(proposalPath); } catch (e) { /* best effort */ }
    return true;
  }

  /**
   * Generate a fallback SKILL.md when LLM output is unparseable.
   * @param {string} name - Skill slug
   * @param {string} category - Category
   * @param {string[]} keywords - Keywords
   * @returns {string}
   * @private
   */
  _generateFallbackSkillMd(name, category, keywords) {
    return `---
name: ${name}
description: "Auto-generated skill for ${category} tasks involving ${keywords.join(', ')}"
metadata:
  openclaw:
    emoji: "🤖"
    autoGenerated: true
---

# ${name}

Auto-generated skill for **${category}** tasks.

## Overview

This skill was proposed based on repeated patterns in your task history.
Keywords: ${keywords.join(', ')}

## When to Use

- When working on ${category} tasks involving ${keywords.join(' or ')}
- When this pattern appears frequently in your workflow

## When NOT to Use

- For one-off tasks that don't match the pattern
- When a more specific skill exists for the task

## Instructions

1. Analyze the ${category} task requirements
2. Apply best practices for ${keywords.join(', ')}
3. Deliver results following quality criteria

## Quality Criteria

- Task completed successfully
- Output matches expectations
- No regressions or side effects

## Error Handling

- If the task is unclear, ask for clarification
- If a step fails, document the failure and try alternatives
`;
  }
}

module.exports = { SkillProposer };
