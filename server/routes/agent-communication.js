/**
 * F013: Agent Communication UI Wrapper  
 * UI visualization layer for OpenClaw native sessions_send communication
 * 
 * IMPORTANT: This wraps OpenClaw's built-in inter-agent communication.
 * Use sessions_send() for actual agent messaging in production.
 * This module provides UI/dashboard visualization only.
 */

// In-memory message store (in production, use Redis/DB)
const agentMessages = new Map(); // agentId -> messages[]
const messageChannels = new Map(); // channelId -> Set<agentId>
const activeAgents = new Map(); // agentId -> { name, status, lastSeen }

// Initialize default channels
messageChannels.set('all-agents', new Set());
messageChannels.set('department-heads', new Set(['chief-of-staff', 'qa-agent', 'cfo-agent', 'briefing-agent']));
messageChannels.set('user-notifications', new Set());

// Message types and validation
const MESSAGE_TYPES = [
    'task-assignment',
    'status-update', 
    'question',
    'response',
    'coordination',
    'alert'
];

/**
 * Agent Communication Routes
 */
async function handleAgentCommunication(req, res, ctx) {
    const { readBody } = ctx;
    const url = new URL(req.url, `http://${req.headers.host}`);
    
    // CORS handling
    if (req.method === 'OPTIONS') {
        res.writeHead(200, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        });
        res.end();
        return true;
    }

    // Authentication check
    const authHeader = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    if (!authHeader || !['sk-oc-proxy-spawnkit-2026', 'demo'].includes(authHeader)) {
        res.writeHead(401, { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        });
        res.end(JSON.stringify({ error: 'Unauthorized' }));
        return true;
    }

    const corsHeaders = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
    };

    try {
        // POST /api/oc/agents/message - Send message between agents
        if (req.method === 'POST' && url.pathname === '/api/oc/agents/message') {
            const body = await readBody(req);
            const messageData = typeof body === 'string' ? JSON.parse(body) : body;
            
            const result = await sendAgentMessage(messageData);
            
            res.writeHead(result.success ? 200 : 400, corsHeaders);
            res.end(JSON.stringify(result));
            return true;
        }

        // GET /api/oc/agents/{agentId}/messages - Get messages for specific agent
        if (req.method === 'GET' && url.pathname.match(/^\/api\/oc\/agents\/([^\/]+)\/messages$/)) {
            const agentId = url.pathname.split('/')[4];
            const limit = parseInt(url.searchParams.get('limit')) || 50;
            
            const result = getAgentMessages(agentId, limit);
            
            res.writeHead(200, corsHeaders);
            res.end(JSON.stringify(result));
            return true;
        }

        // POST /api/oc/agents/register - Register agent as active
        if (req.method === 'POST' && url.pathname === '/api/oc/agents/register') {
            const body = await readBody(req);
            const agentData = typeof body === 'string' ? JSON.parse(body) : body;
            
            const result = registerAgent(agentData);
            
            res.writeHead(200, corsHeaders);
            res.end(JSON.stringify(result));
            return true;
        }

        // GET /api/oc/agents/active - Get list of active agents
        if (req.method === 'GET' && url.pathname === '/api/oc/agents/active') {
            const result = getActiveAgents();
            
            res.writeHead(200, corsHeaders);
            res.end(JSON.stringify(result));
            return true;
        }

        // POST /api/oc/agents/broadcast - Broadcast message to channel
        if (req.method === 'POST' && url.pathname === '/api/oc/agents/broadcast') {
            const body = await readBody(req);
            const broadcastData = typeof body === 'string' ? JSON.parse(body) : body;
            
            const result = await broadcastMessage(broadcastData);
            
            res.writeHead(result.success ? 200 : 400, corsHeaders);
            res.end(JSON.stringify(result));
            return true;
        }


        // POST /api/oc/agents/dialogue - Start spontaneous agent-to-agent conversation
        if (req.method === 'POST' && url.pathname === '/api/oc/agents/dialogue') {
            const body = await readBody(req);
            const { agentA, agentB, topic, context } = typeof body === 'string' ? JSON.parse(body) : body;
            
            if (!agentA || !agentB || !topic) {
                res.writeHead(400, corsHeaders);
                res.end(JSON.stringify({ error: 'Missing required fields: agentA, agentB, topic' }));
                return true;
            }
            
            const result = await initiateSpontaneousDialogue(agentA, agentB, topic, context);
            
            res.writeHead(200, corsHeaders);
            res.end(JSON.stringify(result));
            return true;
        }

        return false; // No route matched

    } catch (error) {
        console.error('[AgentComm] Error:', error);
        res.writeHead(500, corsHeaders);
        res.end(JSON.stringify({ 
            success: false, 
            error: 'Internal server error: ' + error.message 
        }));
        return true;
    }
}

/**
 * Send message between agents
 */
async function sendAgentMessage(messageData) {
    const { from, to, type, payload, priority = 'normal' } = messageData;
    
    // Validate required fields
    if (!from || !to || !type || !payload) {
        return { success: false, error: 'Missing required fields: from, to, type, payload' };
    }
    
    if (!MESSAGE_TYPES.includes(type)) {
        return { success: false, error: `Invalid message type. Must be one of: ${MESSAGE_TYPES.join(', ')}` };
    }
    
    // Create message
    const message = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 8)}`,
        from,
        to,
        type,
        payload,
        priority,
        timestamp: new Date().toISOString(),
        status: 'sent'
    };
    
    // Store message for recipient
    if (!agentMessages.has(to)) {
        agentMessages.set(to, []);
    }
    agentMessages.get(to).push(message);
    
    // Also store in sender's outbox
    const senderOutbox = `${from}-outbox`;
    if (!agentMessages.has(senderOutbox)) {
        agentMessages.set(senderOutbox, []);
    }
    agentMessages.get(senderOutbox).push({...message, status: 'sent'});
    
    // Keep only last 200 messages per agent
    [to, senderOutbox].forEach(key => {
        const messages = agentMessages.get(key);
        if (messages.length > 200) {
            agentMessages.set(key, messages.slice(-200));
        }
    });
    
    console.log(`[AgentComm] Message sent: ${from} → ${to} (${type})`);
    
    // TODO: WebSocket notification to recipient agent if connected
    notifyAgentOfNewMessage(to, message);
    
    return { 
        success: true, 
        messageId: message.id,
        timestamp: message.timestamp 
    };
}

/**
 * Get messages for specific agent
 */
function getAgentMessages(agentId, limit = 50) {
    const messages = agentMessages.get(agentId) || [];
    const recentMessages = messages.slice(-limit).reverse();
    
    return {
        success: true,
        agentId,
        messages: recentMessages,
        totalCount: messages.length
    };
}

/**
 * Register agent as active
 */
function registerAgent(agentData) {
    const { agentId, name, status = 'online', capabilities = [] } = agentData;
    
    if (!agentId || !name) {
        return { success: false, error: 'Missing required fields: agentId, name' };
    }
    
    activeAgents.set(agentId, {
        id: agentId,
        name,
        status,
        capabilities,
        lastSeen: new Date().toISOString(),
        registered: new Date().toISOString()
    });
    
    // Auto-subscribe to appropriate channels
    messageChannels.get('all-agents').add(agentId);
    
    if (['chief-of-staff', 'qa-agent', 'cfo-agent', 'briefing-agent'].includes(agentId)) {
        messageChannels.get('department-heads').add(agentId);
    }
    
    console.log(`[AgentComm] Agent registered: ${agentId} (${name})`);
    
    return { success: true, agentId, status: 'registered' };
}

/**
 * Get list of active agents
 */
function getActiveAgents() {
    const agents = Array.from(activeAgents.values()).map(agent => ({
        ...agent,
        isOnline: (Date.now() - new Date(agent.lastSeen).getTime()) < 300000 // 5 minutes
    }));
    
    return {
        success: true,
        agents,
        totalCount: agents.length,
        onlineCount: agents.filter(a => a.isOnline).length
    };
}

/**
 * Broadcast message to channel
 */
async function broadcastMessage(broadcastData) {
    const { from, channel, type, payload, excludeSender = true } = broadcastData;
    
    if (!from || !channel || !type || !payload) {
        return { success: false, error: 'Missing required fields: from, channel, type, payload' };
    }
    
    const channelMembers = messageChannels.get(channel);
    if (!channelMembers) {
        return { success: false, error: `Unknown channel: ${channel}` };
    }
    
    const recipients = Array.from(channelMembers).filter(agentId => 
        !excludeSender || agentId !== from
    );
    
    let sentCount = 0;
    const errors = [];
    
    // Send to each recipient
    for (const recipient of recipients) {
        try {
            const result = await sendAgentMessage({
                from,
                to: recipient,
                type,
                payload: {
                    ...payload,
                    broadcast: true,
                    channel
                }
            });
            
            if (result.success) {
                sentCount++;
            } else {
                errors.push({ recipient, error: result.error });
            }
        } catch (error) {
            errors.push({ recipient, error: error.message });
        }
    }
    
    console.log(`[AgentComm] Broadcast sent: ${from} → ${channel} (${sentCount}/${recipients.length} delivered)`);
    
    return {
        success: true,
        channel,
        totalRecipients: recipients.length,
        sentCount,
        errors: errors.length > 0 ? errors : undefined
    };
}

/**
 * Notify agent of new message (WebSocket integration)
 */
function notifyAgentOfNewMessage(agentId, message) {
    // TODO: Integrate with existing WebSocket system
    // This would send real-time notification to connected agent
    console.log(`[AgentComm] TODO: WebSocket notify ${agentId} of new message ${message.id}`);
}

/**
 * Cleanup old messages and inactive agents (called periodically)
 */
function cleanupMessages() {
    const now = Date.now();
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
    
    // Remove old messages
    for (const [agentId, messages] of agentMessages.entries()) {
        const recentMessages = messages.filter(msg => 
            now - new Date(msg.timestamp).getTime() < maxAge
        );
        agentMessages.set(agentId, recentMessages);
    }
    
    // Remove inactive agents (offline for > 1 hour)
    const inactiveThreshold = 60 * 60 * 1000; // 1 hour
    for (const [agentId, agent] of activeAgents.entries()) {
        if (now - new Date(agent.lastSeen).getTime() > inactiveThreshold) {
            activeAgents.delete(agentId);
            
            // Remove from channels
            for (const channel of messageChannels.values()) {
                channel.delete(agentId);
            }
        }
    }
    
    console.log(`[AgentComm] Cleanup completed: ${activeAgents.size} active agents`);
}

// Run cleanup every 30 minutes
setInterval(cleanupMessages, 30 * 60 * 1000);



/**
 * Initiate spontaneous dialogue between two agents
 */
async function initiateSpontaneousDialogue(agentA, agentB, topic, context = '') {
    const dialogueId = `dialogue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toISOString();
    
    // Create initial conversation prompt
    const initialMessage = {
        id: `msg_${Date.now()}_init`,
        dialogueId,
        type: 'dialogue-init',
        from: 'system',
        to: agentA,
        content: `You are engaging in a spontaneous conversation with ${agentB} about: ${topic}${context ? '. Context: ' + context : ''}. Start the conversation naturally.`,
        timestamp,
        metadata: {
            dialogueParticipants: [agentA, agentB],
            topic,
            context
        }
    };
    
    // Store initial message for both agents
    if (!agentMessages.has(agentA)) agentMessages.set(agentA, []);
    if (!agentMessages.has(agentB)) agentMessages.set(agentB, []);
    
    agentMessages.get(agentA).push(initialMessage);
    
    // Create response prompt for agent B
    const responsePrompt = {
        id: `msg_${Date.now()}_prompt`,
        dialogueId,
        type: 'dialogue-prompt',
        from: 'system', 
        to: agentB,
        content: `${agentA} wants to discuss: ${topic}${context ? '. Context: ' + context : ''}. Wait for their message and respond naturally.`,
        timestamp: new Date().toISOString(),
        metadata: {
            dialogueParticipants: [agentA, agentB],
            topic,
            context
        }
    };
    
    agentMessages.get(agentB).push(responsePrompt);
    
    return {
        success: true,
        dialogueId,
        participants: [agentA, agentB],
        topic,
        context,
        status: 'initiated',
        timestamp
    };
}

module.exports = { 
    handleAgentCommunication,
    sendAgentMessage,
    broadcastMessage,
    registerAgent,
    getActiveAgents,
    getAgentMessages,
    initiateSpontaneousDialogue
};