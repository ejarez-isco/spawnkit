'use strict';
/**
 * AutoEvolve Scorers — Built-in scoring functions for common target types.
 *
 * Provides JS-native eval functions that can be used instead of shell scripts.
 * Each scorer returns a float 0.0 - 1.0.
 *
 * @module autoevolve-scorers
 * @version 1.0.0
 */
const fs = require('fs');

/**
 * Skill completeness scorer — checks structure, examples, quality criteria.
 * 30 binary criteria across 6 categories (5 each), returning 0.0 - 1.0.
 *
 * @param {string} skillPath - Path to the SKILL.md file
 * @returns {number} Score from 0.0 to 1.0
 */
function skillCompletenessScorer(skillPath) {
  let content;
  try {
    content = fs.readFileSync(skillPath, 'utf8');
  } catch (e) {
    console.error('[AutoEvolveScorers] Cannot read skill file:', e.message);
    return 0;
  }

  const lower = content.toLowerCase();
  let passed = 0;
  const total = 30;

  // ── Structure (5) ──────────────────────────────────────────────────
  // 1. Frontmatter (YAML ---...---)
  if (/^---\n[\s\S]*?\n---/m.test(content)) passed++;
  // 2. "When to use" section
  if (/when\s+to\s+use|use\s+when|triggers?\s+on/i.test(content)) passed++;
  // 3. "When NOT to use" section
  if (/when\s+not\s+to|not\s+for|don't\s+use/i.test(content)) passed++;
  // 4. Overview / introduction section
  if (/^#+\s*(overview|introduction|about|what)/mi.test(content) || content.length > 200) passed++;
  // 5. Description in frontmatter or first paragraph
  if (/description[:\"]/i.test(content) || content.split('\n').slice(0, 10).some(l => l.length > 50)) passed++;

  // ── Clarity (5) ────────────────────────────────────────────────────
  // 6. Code blocks present
  if (/```/.test(content)) passed++;
  // 7. Headers (at least 3)
  if ((content.match(/^#+\s/gm) || []).length >= 3) passed++;
  // 8. Examples section or examples inline
  if (/example|sample|demo/i.test(content)) passed++;
  // 9. Numbered steps (1. 2. 3.)
  if (/^\d+\.\s/m.test(content)) passed++;
  // 10. Conciseness (not overly verbose — under 5000 words is good)
  if (content.split(/\s+/).length < 5000) passed++;

  // ── Actionability (5) ──────────────────────────────────────────────
  // 11. Deliverables or output described
  if (/deliverable|output|produce|generate|return/i.test(content)) passed++;
  // 12. Quality criteria
  if (/quality|criteria|standard|requirement|must\s/i.test(content)) passed++;
  // 13. Constraints specified
  if (/constraint|limit|restriction|boundary|do\s+not|don't|never/i.test(content)) passed++;
  // 14. Error handling guidance
  if (/error|fail|fallback|exception|edge\s+case/i.test(content)) passed++;
  // 15. Time estimates or effort indicators
  if (/time|minute|hour|iteration|step|phase|quick/i.test(content)) passed++;

  // ── Completeness (5) ───────────────────────────────────────────────
  // 16. Tool references
  if (/tool|command|cli|api|function|method/i.test(content)) passed++;
  // 17. Domain depth (>500 chars of actual content)
  if (content.replace(/[#\-=*`\s]/g, '').length > 500) passed++;
  // 18. Edge cases mentioned
  if (/edge\s+case|corner\s+case|special\s+case|exception|unusual/i.test(content)) passed++;
  // 19. Multiple scenarios
  if (/scenario|use\s+case|situation|context/i.test(content)) passed++;
  // 20. Tables present
  if (/\|.*\|.*\|/.test(content)) passed++;

  // ── Best Practices (5) ─────────────────────────────────────────────
  // 21. Templates provided
  if (/template|boilerplate|scaffold|skeleton/i.test(content)) passed++;
  // 22. Verification steps
  if (/verify|check|confirm|validate|test/i.test(content)) passed++;
  // 23. Anti-patterns documented
  if (/anti-?pattern|avoid|don't|never|bad\s+practice/i.test(content)) passed++;
  // 24. Integration notes
  if (/integrat|combin|alongside|together\s+with|works\s+with/i.test(content)) passed++;
  // 25. Iteration / improvement loop
  if (/iterat|improv|refin|evolv|loop|cycle/i.test(content)) passed++;

  // ── Agent-Native (5) ───────────────────────────────────────────────
  // 26. Addresses an agent directly (you, agent, assistant)
  if (/\byou\b|\bagent\b|\bassistant\b|\borchestrat/i.test(content)) passed++;
  // 27. Decision framework (if/then, when to choose)
  if (/decision|choose|if\s.*then|when\s.*use|framework/i.test(content)) passed++;
  // 28. Scope definition
  if (/scope|boundar|limit|focus|responsible/i.test(content)) passed++;
  // 29. Memory / state management
  if (/memory|state|persist|track|history|log/i.test(content)) passed++;
  // 30. Composability (works with other skills)
  if (/compos|modular|plug|chain|pipeline|skill/i.test(content)) passed++;

  const score = passed / total;
  console.log(`[AutoEvolveScorers] skillCompleteness: ${passed}/${total} = ${score.toFixed(4)}`);
  return score;
}

/**
 * SOUL clarity scorer — checks persona consistency, structure, completeness.
 * 20 binary criteria, returning 0.0 - 1.0.
 *
 * @param {string} soulPath - Path to the SOUL.md file
 * @returns {number} Score from 0.0 to 1.0
 */
function soulClarityScorer(soulPath) {
  let content;
  try {
    content = fs.readFileSync(soulPath, 'utf8');
  } catch (e) {
    console.error('[AutoEvolveScorers] Cannot read soul file:', e.message);
    return 0;
  }

  let passed = 0;
  const total = 20;

  // Identity
  if (/name|identity|who\s+(you|i)\s+a(m|re)/i.test(content)) passed++;
  if (/role|position|title|responsib/i.test(content)) passed++;
  if (/persona|character|personality|voice/i.test(content)) passed++;
  if (/tone|style|manner|approach/i.test(content)) passed++;

  // Communication
  if (/communicat|speak|talk|respond|reply/i.test(content)) passed++;
  if (/example|like\s+this|sample.*response/i.test(content)) passed++;
  if (/avoid|don't|never.*say/i.test(content)) passed++;

  // Structure
  if ((content.match(/^#+\s/gm) || []).length >= 3) passed++;
  if (content.length > 300) passed++;
  if (content.length < 10000) passed++; // Not too long

  // Values & Decision-making
  if (/value|principle|belief|care about/i.test(content)) passed++;
  if (/decision|framework|priorit|trade-?off/i.test(content)) passed++;
  if (/bias|failure\s+mode|watch\s+out|monitor/i.test(content)) passed++;

  // Context
  if (/team|fleet|colleague|other\s+agent/i.test(content)) passed++;
  if (/tool|capability|access|permission/i.test(content)) passed++;
  if (/workspace|environment|system/i.test(content)) passed++;

  // Actionability
  if (/rule|hard\s+rule|non-negotiable|always|never/i.test(content)) passed++;
  if (/process|workflow|pipeline|methodology/i.test(content)) passed++;
  if (/goal|objective|mission|purpose/i.test(content)) passed++;
  if (/memory|learn|adapt|improve/i.test(content)) passed++;

  const score = passed / total;
  console.log(`[AutoEvolveScorers] soulClarity: ${passed}/${total} = ${score.toFixed(4)}`);
  return score;
}

/**
 * Generic file quality scorer — basic structure and quality checks.
 * 10 binary criteria, returning 0.0 - 1.0.
 *
 * @param {string} filePath - Path to the file
 * @returns {number} Score from 0.0 to 1.0
 */
function genericFileScorer(filePath) {
  let content;
  try {
    content = fs.readFileSync(filePath, 'utf8');
  } catch (e) {
    console.error('[AutoEvolveScorers] Cannot read file:', e.message);
    return 0;
  }

  let passed = 0;
  const total = 10;

  // 1. File is non-empty
  if (content.trim().length > 0) passed++;
  // 2. Has some structure (headers or sections)
  if (/^#+\s|^={3,}|^-{3,}/m.test(content)) passed++;
  // 3. Reasonable length (50-10000 chars)
  if (content.length >= 50 && content.length <= 10000) passed++;
  // 4. No obvious errors (broken markdown)
  if (!/```[^`]*$/.test(content)) passed++; // No unclosed code blocks
  // 5. Has paragraphs (multiple lines of text)
  if (content.split('\n\n').length >= 2) passed++;
  // 6. Uses formatting (bold, italic, lists, or code)
  if (/\*\*|__|`|^\s*[-*]\s/m.test(content)) passed++;
  // 7. Has a title or header
  if (/^#\s.+/m.test(content)) passed++;
  // 8. No excessive whitespace
  if (!/\n{5,}/.test(content)) passed++;
  // 9. Consistent formatting (no mixed tabs/spaces in structure)
  if (!/\t/.test(content) || !/  /.test(content)) passed++;
  // 10. Ends cleanly (newline at end, no trailing whitespace blocks)
  if (content.trimEnd().length > 0) passed++;

  const score = passed / total;
  console.log(`[AutoEvolveScorers] genericFile: ${passed}/${total} = ${score.toFixed(4)}`);
  return score;
}

module.exports = { skillCompletenessScorer, soulClarityScorer, genericFileScorer };
