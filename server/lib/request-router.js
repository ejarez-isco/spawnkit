/**
 * Request Router Middleware - SpawnKit F011
 * Routes incoming requests to appropriate persistent agents
 */
'use strict';

const IntentClassifier = require('./intent-classifier');

class RequestRouter {
  constructor(options = {}) {
    this.classifier = new IntentClassifier();
    this.ocGateway = options.ocGateway;
    this.ocToken = options.ocToken;
    
    // Routing analytics
    this.routingStats = {
      totalRequests: 0,
      agentCounts: {},
      avgResponseTime: 0,
      lastReset: new Date().toISOString()
    };
  }

  /**
   * Main routing function - intercepts chat requests and routes to agents
   */
  async routeRequest(message, context = {}) {
    const startTime = Date.now();
    this.routingStats.totalRequests++;

    try {
      // 1. Classify intent
      const classification = this.classifier.classifyIntent(message);
      console.log(`[Router] Intent: ${classification.recommendedAgent} (${Math.round(classification.confidence * 100)}%)`);
      
      // 2. Mock routing for now
      const response = `Mock response from ${classification.recommendedAgent}: I received "${message}"`;

      // 3. Update analytics
      this.updateRoutingStats(classification.recommendedAgent, Date.now() - startTime);

      return {
        success: true,
        agent: classification.recommendedAgent,
        response: response,
        routing: classification,
        responseTime: Date.now() - startTime
      };

    } catch (error) {
      console.error('[Router] Error:', error);
      
      return {
        success: false,
        agent: 'none',
        response: 'Routing system temporarily unavailable. Please try again.',
        error: error?.message || 'Unknown routing error'
      };
    }
  }

  /**
   * Update routing analytics
   */
  updateRoutingStats(agentId, responseTime) {
    this.routingStats.agentCounts[agentId] = (this.routingStats.agentCounts[agentId] || 0) + 1;
    
    // Update running average response time
    const currentAvg = this.routingStats.avgResponseTime;
    const totalCount = this.routingStats.totalRequests;
    this.routingStats.avgResponseTime = ((currentAvg * (totalCount - 1)) + responseTime) / totalCount;
  }

  /**
   * Get routing analytics
   */
  getRoutingStats() {
    return {
      ...this.routingStats,
      uptime: Date.now() - new Date(this.routingStats.lastReset).getTime()
    };
  }
}

module.exports = RequestRouter;
