/**
 * Agent Lifecycle Management - SpawnKit F010
 * Manages persistent OpenClaw sessions for specialized agents
 */
'use strict';

const MemoryManager = require('./memory-manager');

class AgentLifecycleManager {
  constructor(ocGateway, ocToken) {
    this.memory = new MemoryManager();
    this.ocGateway = ocGateway;
    this.ocToken = ocToken;
    this.healthCheckInterval = null;
  }

  // ── Agent Session Management ─────────────────────────────────────────

  async spawnAgent(agentId) {
    const roster = await this.memory.readPool('roster');
    const agent = roster.agents[agentId];
    
    if (!agent) {
      throw new Error(`Agent ${agentId} not found in roster`);
    }

    try {
      console.log(`[Lifecycle] Spawning persistent agent: ${agentId}`);
      
      // Spawn persistent session via OpenClaw
      const response = await fetch(`${this.ocGateway}/api/sessions/spawn`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.ocToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          runtime: 'subagent',
          mode: 'session',
          thread: true,
          label: agent.sessionKey,
          agentId: 'main',
          task: agent.systemPrompt,
          cleanup: 'keep',
          model: agent.model || 'claude-sonnet-4'
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to spawn agent: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      
      // Update agent status in roster
      await this.updateAgentStatus(agentId, {
        status: 'online',
        lastSeen: new Date().toISOString(),
        sessionKey: result.sessionKey || agent.sessionKey,
        pid: result.pid
      });

      console.log(`[Lifecycle] Agent ${agentId} spawned successfully`);
      return result;

    } catch (error) {
      console.error(`[Lifecycle] Failed to spawn agent ${agentId}:`, error);
      
      await this.updateAgentStatus(agentId, {
        status: 'error',
        lastError: error.message
      });
      
      throw error;
    }
  }

  async updateAgentStatus(agentId, updates) {
    const updateData = {};
    updateData[`agents.${agentId}`] = {
      ...updates,
      lastUpdate: new Date().toISOString()
    };

    if (updates.status === 'online') {
      updateData[`agents.${agentId}.health.uptime`] = Date.now();
    }

    return await this.memory.mergePool('roster', updateData);
  }

  async sendToAgent(agentId, message) {
    const roster = await this.memory.readPool('roster');
    const agent = roster.agents[agentId];
    
    if (!agent || agent.status !== 'online') {
      throw new Error(`Agent ${agentId} not available`);
    }

    try {
      const response = await fetch(`${this.ocGateway}/api/sessions/send`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.ocToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionKey: agent.sessionKey,
          message: message
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`[Lifecycle] Failed to send message to agent ${agentId}:`, error);
      throw error;
    }
  }

  async bootstrap() {
    console.log('[Lifecycle] Bootstrapping agent lifecycle manager...');
    
    try {
      // Start always-on agents
      const roster = await this.memory.readPool('roster');
      const alwaysOnAgents = Object.entries(roster.agents)
        .filter(([_, agent]) => agent.schedule === 'always-on')
        .map(([agentId]) => agentId);

      for (const agentId of alwaysOnAgents) {
        try {
          await this.spawnAgent(agentId);
        } catch (error) {
          console.error(`[Lifecycle] Failed to bootstrap agent ${agentId}:`, error);
        }
      }

      console.log(`[Lifecycle] Bootstrap complete. Active agents: ${alwaysOnAgents.length}`);
    } catch (error) {
      console.error('[Lifecycle] Bootstrap failed:', error);
      throw error;
    }
  }
}

module.exports = AgentLifecycleManager;
