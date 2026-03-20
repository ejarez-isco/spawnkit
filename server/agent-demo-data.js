/**
 * F013: Demo Agent Data for Testing
 * Register some sample agents for testing the communication system
 */

const { registerAgent, sendAgentMessage, broadcastMessage } = require('./routes/agent-communication.js');

// Sample agents for testing
const DEMO_AGENTS = [
    {
        agentId: 'chief-of-staff',
        name: 'Chief of Staff',
        status: 'online',
        capabilities: ['coordination', 'task-assignment', 'priority-management']
    },
    {
        agentId: 'qa-agent', 
        name: 'QA Agent',
        status: 'online',
        capabilities: ['code-review', 'testing', 'quality-gates']
    },
    {
        agentId: 'cfo-agent',
        name: 'CFO Agent', 
        status: 'online',
        capabilities: ['financial-tracking', 'budget-analysis', 'cost-optimization']
    },
    {
        agentId: 'briefing-agent',
        name: 'Briefing Agent',
        status: 'online', 
        capabilities: ['status-compilation', 'daily-reports', 'progress-tracking']
    }
];

// Demo messages for testing
async function setupDemoData() {
    console.log('[AgentDemo] Setting up demo agent data...');
    
    // Register demo agents
    for (const agent of DEMO_AGENTS) {
        registerAgent(agent);
    }
    
    // Send some demo messages
    setTimeout(async () => {
        await sendAgentMessage({
            from: 'chief-of-staff',
            to: 'qa-agent',
            type: 'task-assignment',
            payload: {
                taskId: 'demo-task-1',
                priority: 'high',
                details: 'Please review the new F013 agent communication feature for quality'
            }
        });
        
        await sendAgentMessage({
            from: 'qa-agent',
            to: 'chief-of-staff', 
            type: 'status-update',
            payload: {
                taskId: 'demo-task-1',
                status: 'in-progress',
                details: 'Started reviewing the communication system. Initial tests look good.'
            }
        });
        
        await broadcastMessage({
            from: 'briefing-agent',
            channel: 'all-agents',
            type: 'status-update',
            payload: {
                message: 'Daily briefing: All systems operational. F013 communication feature deployed.'
            }
        });
        
        console.log('[AgentDemo] Demo messages sent');
    }, 1000);
}

module.exports = { setupDemoData, DEMO_AGENTS };