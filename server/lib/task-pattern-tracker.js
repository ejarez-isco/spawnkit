'use strict';
/**
 * Task Pattern Tracker — Tracks user interaction patterns for auto-skill detection.
 *
 * Logs interactions to a rolling JSONL file, then analyzes patterns to detect
 * repetitive tasks that could become skills. All tracking is lightweight
 * (no LLM calls) — LLM is only used during analysis.
 *
 * @module task-pattern-tracker
 * @version 1.0.0
 */
const fs = require('fs');
const path = require('path');

const PATTERNS_FILENAME = '.task-patterns.jsonl';
const ROLLING_DAYS = 30;

/**
 * Keyword sets for each category — used for lightweight classification.
 * Inspired by intent-classifier.js but broader in scope.
 */
const CATEGORY_KEYWORDS = {
  code: {
    keywords: ['code', 'function', 'class', 'bug', 'fix', 'refactor', 'test', 'deploy', 'build',
      'api', 'endpoint', 'database', 'git', 'commit', 'branch', 'merge', 'pr', 'review',
      'debug', 'error', 'stack', 'npm', 'node', 'javascript', 'python', 'typescript',
      'component', 'module', 'import', 'export', 'async', 'promise'],
    weight: 1.0,
  },
  research: {
    keywords: ['research', 'find', 'search', 'look up', 'investigate', 'compare', 'analyze',
      'what is', 'how does', 'explain', 'summarize', 'article', 'paper', 'study',
      'benchmark', 'evaluate', 'review', 'survey', 'explore'],
    weight: 0.8,
  },
  writing: {
    keywords: ['write', 'draft', 'blog', 'post', 'article', 'email', 'message', 'document',
      'readme', 'changelog', 'description', 'copy', 'content', 'text', 'edit',
      'proofread', 'revise', 'outline', 'template'],
    weight: 0.9,
  },
  data: {
    keywords: ['data', 'csv', 'json', 'parse', 'transform', 'aggregate', 'filter', 'sort',
      'chart', 'graph', 'visualization', 'report', 'analytics', 'metric', 'dashboard',
      'spreadsheet', 'table', 'query', 'sql', 'database'],
    weight: 0.9,
  },
  scheduling: {
    keywords: ['schedule', 'calendar', 'meeting', 'reminder', 'cron', 'timer', 'deadline',
      'appointment', 'event', 'alarm', 'when', 'tomorrow', 'next week', 'daily',
      'weekly', 'monthly', 'recurring'],
    weight: 0.8,
  },
  communication: {
    keywords: ['send', 'email', 'message', 'notify', 'alert', 'slack', 'discord', 'telegram',
      'whatsapp', 'sms', 'call', 'contact', 'reply', 'respond', 'forward',
      'broadcast', 'announce'],
    weight: 0.8,
  },
  admin: {
    keywords: ['setup', 'config', 'install', 'update', 'upgrade', 'migrate', 'backup',
      'restore', 'permission', 'user', 'role', 'security', 'credential', 'key',
      'environment', 'server', 'infrastructure'],
    weight: 0.7,
  },
  creative: {
    keywords: ['design', 'image', 'logo', 'color', 'font', 'layout', 'ui', 'ux', 'animation',
      'video', 'audio', 'music', 'generate', 'create', 'brainstorm', 'idea',
      'concept', 'mockup', 'wireframe', 'prototype'],
    weight: 0.8,
  },
};

class TaskPatternTracker {
  /**
   * @param {Object} opts
   * @param {string} opts.workspace - Root workspace path
   */
  constructor({ workspace }) {
    this.workspace = workspace;
    this.patternsPath = path.join(workspace, PATTERNS_FILENAME);
    console.log('[TaskPatternTracker] Initialized, patterns at:', this.patternsPath);
  }

  /**
   * Log an interaction (fire-and-forget, non-blocking).
   * @param {Object} interaction
   * @param {string} interaction.type - 'chat' | 'mission' | 'brainstorm'
   * @param {string} [interaction.message] - Raw message text for auto-categorization
   * @param {string} [interaction.category] - Pre-categorized (overrides auto)
   * @param {string[]} [interaction.keywords] - Pre-extracted keywords
   * @param {string} [interaction.agentId] - Agent that handled it
   * @param {string} [interaction.timestamp] - ISO timestamp (defaults to now)
   */
  async track(interaction) {
    try {
      const { type = 'chat', message, agentId, timestamp } = interaction;

      // Auto-categorize if not provided
      let category = interaction.category;
      let keywords = interaction.keywords || [];
      if (!category && message) {
        const classified = this.categorize(message);
        category = classified.category;
        keywords = classified.keywords;
      }

      const entry = {
        type,
        category: category || 'general',
        keywords,
        agentId: agentId || null,
        timestamp: timestamp || new Date().toISOString(),
      };

      // Append to JSONL (non-blocking)
      fs.appendFileSync(this.patternsPath, JSON.stringify(entry) + '\n');
    } catch (e) {
      // Fire-and-forget — log error but don't crash
      console.error('[TaskPatternTracker] Track error:', e.message);
    }
  }

  /**
   * Analyze patterns — detect repetitive tasks that could become skills.
   * Reads the JSONL file, groups by category + keywords, finds frequent patterns.
   * @returns {Promise<Array<{ pattern: string, category: string, keywords: string[], frequency: number, lastSeen: string, suggestedSkillName: string, confidence: number }>>}
   */
  async analyze() {
    console.log('[TaskPatternTracker] Analyzing patterns...');

    const entries = this._loadEntries();
    if (entries.length === 0) {
      console.log('[TaskPatternTracker] No entries to analyze');
      return [];
    }

    // Filter to last 7 days for frequency analysis
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const recentEntries = entries.filter(e => e.timestamp >= sevenDaysAgo);

    // Group by category + top keyword combos
    const patternMap = new Map();

    for (const entry of recentEntries) {
      // Create a pattern key from category + sorted top 3 keywords
      const topKeywords = (entry.keywords || []).slice(0, 3).sort();
      const patternKey = `${entry.category}:${topKeywords.join(',')}`;

      if (!patternMap.has(patternKey)) {
        patternMap.set(patternKey, {
          category: entry.category,
          keywords: topKeywords,
          frequency: 0,
          lastSeen: entry.timestamp,
          examples: [],
        });
      }

      const pattern = patternMap.get(patternKey);
      pattern.frequency++;
      if (entry.timestamp > pattern.lastSeen) pattern.lastSeen = entry.timestamp;
      if (pattern.examples.length < 5) pattern.examples.push(entry);
    }

    // Filter patterns with frequency > threshold (5 occurrences in 7 days)
    const threshold = 5;
    const suggestions = [];

    for (const [key, pattern] of patternMap) {
      if (pattern.frequency >= threshold) {
        const skillSlug = `auto-${pattern.category}-${pattern.keywords.join('-') || 'general'}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');
        suggestions.push({
          pattern: key,
          category: pattern.category,
          keywords: pattern.keywords,
          frequency: pattern.frequency,
          lastSeen: pattern.lastSeen,
          suggestedSkillName: skillSlug,
          confidence: Math.min(1.0, pattern.frequency / 20),
          examples: pattern.examples,
        });
      }
    }

    // Sort by frequency descending
    suggestions.sort((a, b) => b.frequency - a.frequency);

    console.log(`[TaskPatternTracker] Found ${suggestions.length} pattern(s) above threshold`);
    return suggestions;
  }

  /**
   * Extract category from a message (lightweight, no LLM).
   * @param {string} message - User message
   * @returns {{ category: string, keywords: string[], confidence: number }}
   */
  categorize(message) {
    if (!message || typeof message !== 'string') {
      return { category: 'general', keywords: [], confidence: 0 };
    }

    const lower = message.toLowerCase();
    const scores = {};
    const matchedKeywords = {};

    for (const [category, config] of Object.entries(CATEGORY_KEYWORDS)) {
      scores[category] = 0;
      matchedKeywords[category] = [];

      for (const kw of config.keywords) {
        if (lower.includes(kw)) {
          scores[category] += config.weight;
          matchedKeywords[category].push(kw);
        }
      }
    }

    // Find the best category
    let bestCategory = 'general';
    let bestScore = 0;

    for (const [category, score] of Object.entries(scores)) {
      if (score > bestScore) {
        bestScore = score;
        bestCategory = category;
      }
    }

    const confidence = Math.min(1.0, bestScore / 3.0);
    const keywords = matchedKeywords[bestCategory] || [];

    return { category: bestCategory, keywords, confidence };
  }

  /**
   * Load all entries from JSONL, with rolling window cleanup.
   * @returns {Array<Object>}
   * @private
   */
  _loadEntries() {
    try {
      if (!fs.existsSync(this.patternsPath)) return [];

      const content = fs.readFileSync(this.patternsPath, 'utf8');
      const lines = content.trim().split('\n').filter(Boolean);
      const entries = [];
      const cutoff = new Date(Date.now() - ROLLING_DAYS * 24 * 60 * 60 * 1000).toISOString();

      for (const line of lines) {
        try {
          const entry = JSON.parse(line);
          if (entry.timestamp >= cutoff) {
            entries.push(entry);
          }
        } catch (e) {
          // Skip malformed lines
        }
      }

      // If we filtered out old entries, rewrite the file
      if (entries.length < lines.length) {
        console.log(`[TaskPatternTracker] Cleaned ${lines.length - entries.length} old entries`);
        fs.writeFileSync(this.patternsPath, entries.map(e => JSON.stringify(e)).join('\n') + '\n');
      }

      return entries;
    } catch (e) {
      console.error('[TaskPatternTracker] Failed to load entries:', e.message);
      return [];
    }
  }
}

module.exports = { TaskPatternTracker };
