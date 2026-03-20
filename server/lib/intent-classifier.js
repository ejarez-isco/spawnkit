/**
 * Intent Classification Engine - SpawnKit F011
 * Simple keyword-based routing to specialized agents
 */
'use strict';

class IntentClassifier {
  constructor() {
    // Agent routing rules
    this.routingRules = {
      'cfo-agent': {
        keywords: ['budget', 'money', 'revenue', 'cost', 'profit', 'financial', 'pricing', 'invoice', 'payment', 'expense', 'income', '€', '$', 'euro', 'dollar'],
        patterns: [
          /\b(how much|cost|price|budget|revenue|profit|financial)\b/i,
          /\b(money|cash|payment|invoice|billing)\b/i,
          /[\€\$]\d+/
        ],
        confidence: 0.8
      },
      'qa-agent': {
        keywords: ['test', 'testing', 'QA', 'bug', 'code', 'review', 'quality', 'deploy', 'production', 'staging', 'CI', 'CD', 'error', 'fix', 'debug'],
        patterns: [
          /\b(test|testing|QA|quality assurance)\b/i,
          /\b(bug|error|fix|debug|broken)\b/i,
          /\b(code|review|deploy|staging|production)\b/i,
          /\b(CI\/CD|continuous integration)\b/i
        ],
        confidence: 0.8
      },
      'chief-of-staff': {
        keywords: ['coordinate', 'manage', 'project', 'plan', 'organize', 'delegate', 'overview', 'status', 'progress'],
        patterns: [
          /\b(coordinate|manage|organize|delegate)\b/i,
          /\b(project|plan|overview|status|progress)\b/i,
          /\bwhat.*doing|how.*going\b/i
        ],
        confidence: 0.6,
        fallback: true // Default when no other agent matches strongly
      }
    };
  }

  /**
   * Classify user intent and return recommended agent
   * @param {string} message - User message to classify
   * @returns {Object} Classification result
   */
  classifyIntent(message) {
    if (!message || typeof message !== 'string') {
      return this.getDefaultRouting();
    }

    const lowerMessage = message.toLowerCase();
    const results = [];

    // Score each agent
    for (const [agentId, rules] of Object.entries(this.routingRules)) {
      let score = 0;
      let matches = [];

      // Keyword matching
      for (const keyword of rules.keywords) {
        if (lowerMessage.includes(keyword.toLowerCase())) {
          score += 0.1;
          matches.push(`keyword:${keyword}`);
        }
      }

      // Pattern matching
      for (const pattern of rules.patterns) {
        if (pattern.test(message)) {
          score += 0.3;
          matches.push(`pattern:${pattern.source}`);
        }
      }

      // Apply confidence multiplier
      score *= rules.confidence;

      if (score > 0 || rules.fallback) {
        results.push({
          agentId,
          score: rules.fallback && score === 0 ? 0.1 : score, // Minimal score for fallback
          matches,
          confidence: rules.confidence
        });
      }
    }

    // Sort by score (highest first)
    results.sort((a, b) => b.score - a.score);

    const topResult = results[0] || this.getDefaultRouting();
    
    return {
      recommendedAgent: topResult.agentId,
      confidence: topResult.score,
      matches: topResult.matches || [],
      alternatives: results.slice(1, 3), // Top 2 alternatives
      reasoning: this.explainRouting(topResult, message)
    };
  }

  /**
   * Get default routing when no clear intent
   */
  getDefaultRouting() {
    return {
      agentId: 'chief-of-staff',
      score: 0.1,
      matches: ['fallback'],
      confidence: 0.6
    };
  }

  /**
   * Explain why this routing was chosen
   */
  explainRouting(result, message) {
    if (result.matches.includes('fallback')) {
      return "No specific intent detected → routing to Chief of Staff for coordination";
    }

    const matchTypes = result.matches.map(m => m.split(':')[0]).join(', ');
    return `Detected ${result.agentId} intent via ${matchTypes} (confidence: ${Math.round(result.score * 100)}%)`;
  }

  /**
   * Add or update routing rule for an agent
   */
  updateRoutingRule(agentId, rule) {
    this.routingRules[agentId] = { ...this.routingRules[agentId], ...rule };
  }

  /**
   * Get all available agents for routing
   */
  getAvailableAgents() {
    return Object.keys(this.routingRules);
  }
}

module.exports = IntentClassifier;