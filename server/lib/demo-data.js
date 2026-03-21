(function() {
    'use strict';

    // Centralized demo data module for SpawnKit themes
    // Provides base demo data (from Executive theme) and medieval extensions

    function base() {
        const now = Date.now();
        
        return {
            agents: [
                { 
                    id: 'kira', 
                    name: 'ApoMac', 
                    role: 'CEO', 
                    status: 'active', 
                    currentTask: 'Strategic planning', 
                    emoji: '👑', 
                    lastSeen: new Date(now - 30000).toISOString(), 
                    lastSeenRelative: '30s ago', 
                    tokensUsed: 12500, 
                    apiCalls: 45, 
                    model: 'claude-opus-4-6',
                    lastSeenMs: now - 30000
                },
                { 
                    id: 'hunter', 
                    name: 'Hunter', 
                    role: 'CRO', 
                    status: 'working', 
                    currentTask: 'Revenue pipeline analysis', 
                    emoji: '💰', 
                    lastSeen: new Date(now - 300000).toISOString(), 
                    lastSeenRelative: '5m ago', 
                    tokensUsed: 8200, 
                    apiCalls: 23, 
                    model: 'claude-sonnet-4',
                    lastSeenMs: now - 300000
                },
                { 
                    id: 'forge', 
                    name: 'Forge', 
                    role: 'CTO', 
                    status: 'building', 
                    currentTask: 'Data bridge integration', 
                    emoji: '🔨', 
                    lastSeen: new Date(now - 60000).toISOString(), 
                    lastSeenRelative: '1m ago', 
                    tokensUsed: 15600, 
                    apiCalls: 67, 
                    model: 'claude-opus-4-6',
                    lastSeenMs: now - 60000
                },
                { 
                    id: 'echo', 
                    name: 'Echo', 
                    role: 'CMO', 
                    status: 'creating', 
                    currentTask: 'Launch content strategy', 
                    emoji: '📢', 
                    lastSeen: new Date(now - 900000).toISOString(), 
                    lastSeenRelative: '15m ago', 
                    tokensUsed: 6400, 
                    apiCalls: 18, 
                    model: 'claude-haiku-4-5',
                    lastSeenMs: now - 900000
                },
                { 
                    id: 'atlas', 
                    name: 'Atlas', 
                    role: 'COO', 
                    status: 'organizing', 
                    currentTask: 'Process optimization', 
                    emoji: '📊', 
                    lastSeen: new Date(now - 600000).toISOString(), 
                    lastSeenRelative: '10m ago', 
                    tokensUsed: 7200, 
                    apiCalls: 22, 
                    model: 'claude-sonnet-4',
                    lastSeenMs: now - 600000
                },
                { 
                    id: 'sentinel', 
                    name: 'Sentinel', 
                    role: 'Auditor', 
                    status: 'monitoring', 
                    currentTask: 'Quality review', 
                    emoji: '🛡️', 
                    lastSeen: new Date(now - 1800000).toISOString(), 
                    lastSeenRelative: '30m ago', 
                    tokensUsed: 4900, 
                    apiCalls: 12, 
                    model: 'claude-haiku-4-5',
                    lastSeenMs: now - 1800000
                }
            ],
            subagents: [
                { 
                    id: 'sa-1', 
                    name: 'Theme Builder', 
                    agentOSName: 'Forge.TaskRunner-01',
                    parentAgent: 'forge', 
                    parentDisplay: 'Forge',
                    role: 'TaskRunner',
                    idStr: '01',
                    task: 'Building theme system', 
                    status: 'running', 
                    progress: 0.85, 
                    startTime: new Date(now - 1200000).toISOString(),
                    displayNames: {
                        full: 'Forge.TaskRunner-01',
                        abbreviated: 'F.TR-01'
                    },
                    model: 'claude-haiku-4-5'
                },
                { 
                    id: 'sa-2', 
                    name: 'Revenue Analyst', 
                    agentOSName: 'Hunter.Researcher-01',
                    parentAgent: 'hunter', 
                    parentDisplay: 'Hunter',
                    role: 'Researcher',
                    idStr: '01',
                    task: 'Q1 pipeline research', 
                    status: 'completed', 
                    progress: 1.0, 
                    startTime: new Date(now - 3600000).toISOString(),
                    endTime: new Date(now - 300000).toISOString(),
                    displayNames: {
                        full: 'Hunter.Researcher-01',
                        abbreviated: 'H.RE-01'
                    },
                    model: 'claude-sonnet-4'
                }
            ],
            missions: [
                { 
                    id: 'm-1', 
                    name: 'Build SpawnKit v2', 
                    title: 'Build SpawnKit v2',
                    status: 'active', 
                    progress: 0.92, 
                    assignedAgents: ['forge', 'atlas'], 
                    assignedTo: ['forge', 'atlas'],
                    startTime: new Date(now - 7200000).toISOString(), 
                    priority: 'high' 
                },
                { 
                    id: 'm-2', 
                    name: 'Launch Campaign', 
                    title: 'Launch Campaign',
                    status: 'pending', 
                    progress: 0.0, 
                    assignedAgents: ['echo', 'hunter'], 
                    assignedTo: ['echo', 'hunter'],
                    priority: 'medium' 
                }
            ],
            crons: [
                { 
                    id: 'c-1', 
                    name: 'Morning Brief', 
                    schedule: '6:30 AM daily', 
                    nextRun: new Date(Date.now() + 86400000 - (new Date().getHours() >= 6 ? 86400000 : 0) + (6 * 3600000) + (30 * 60000)).getTime(),
                    status: 'active', 
                    enabled: true,
                    owner: 'main',
                    emoji: '☀️',
                    lastRun: new Date(now - 86400000).toISOString(),
                    lastStatus: 'success',
                    description: 'Daily morning briefing and status update'
                },
                { 
                    id: 'c-2', 
                    name: 'Git Auto-Backup', 
                    schedule: 'Every 6h', 
                    nextRun: now + 3600000, 
                    status: 'active', 
                    enabled: true,
                    owner: 'forge',
                    emoji: '💾',
                    lastRun: new Date(now - 21600000).toISOString(),
                    lastStatus: 'success',
                    description: 'Automated git backup and sync'
                },
                { 
                    id: 'c-3', 
                    name: 'Fleet Standup', 
                    schedule: '8:00 AM Mon-Fri', 
                    nextRun: new Date(Date.now() + 86400000 - (new Date().getHours() >= 8 ? 86400000 : 0) + (8 * 3600000)).getTime(),
                    status: 'active', 
                    enabled: true,
                    owner: 'atlas',
                    emoji: '🤝',
                    lastRun: new Date(now - 86400000).toISOString(),
                    lastStatus: 'success',
                    description: 'Daily team coordination meeting'
                }
            ],
            metrics: {
                tokensToday: 54900,
                apiCallsToday: 187,
                sessionsActive: 6,
                totalTokens: 54900,
                totalCost: 0.247,
                uptime: '14h 32m',
                memoryUsage: 0.45,
                cpuUsage: 0.32,
                activeAgents: 4,
                activeSubagents: 1,
                model: 'claude-opus-4-6'
            },
            sessions: [],
            events: [],
            memory: { 
                lastUpdated: new Date(now - 3600000).toISOString(), 
                fileCount: 12, 
                totalSize: '48KB',
                longTerm: { 
                    content: 'Strategic planning notes from recent meetings...', 
                    size: 49152 
                },
                daily: [
                    { name: 'session-log-2024-12-20.txt', size: 8192 },
                    { name: 'agent-metrics-2024-12-20.json', size: 4096 },
                    { name: 'task-history-2024-12-20.md', size: 12288 }
                ],
                heartbeat: null
            },
            tasks: [
                { 
                    id: 't-1', 
                    name: 'Build frontend fixes', 
                    label: 'Build frontend fixes',
                    status: 'active', 
                    priority: 'high', 
                    assignedTo: 'forge' 
                },
                { 
                    id: 't-2', 
                    name: 'Update documentation', 
                    label: 'Update documentation',
                    status: 'pending', 
                    priority: 'medium', 
                    assignedTo: 'echo' 
                }
            ],
            skills: [
                { 
                    id: 's-1', 
                    name: 'data-bridge', 
                    version: '1.0.0', 
                    status: 'active',
                    enabled: true,
                    description: 'Universal data bridge for SpawnKit themes'
                },
                { 
                    id: 's-2', 
                    name: 'auth-handler', 
                    version: '2.1.0', 
                    status: 'active',
                    enabled: true,
                    description: 'Authentication and authorization management'
                }
            ]
        };
    }

    function medieval() {
        const baseData = base();
        const now = Date.now();

        // Medieval personality extensions for agents
        const medievalAgents = baseData.agents.map(agent => {
            const personalities = {
                forge: {
                    personality: 'Master Builder - A stoic craftsman who shapes stone and steel with unwavering precision. Values substance over spectacle, strength through simplicity.',
                    medievalRole: 'Master Builder'
                },
                atlas: {
                    personality: 'Grand Strategist - The keen mind behind every campaign. Maps territories both known and unknown, orchestrates movements across vast domains.',
                    medievalRole: 'Grand Strategist'
                },
                echo: {
                    personality: 'Royal Herald - The voice that carries the monarch\'s word across the realm. Crafts messages that inspire loyalty and rally the faithful.',
                    medievalRole: 'Royal Herald'
                },
                hunter: {
                    personality: 'Shadow Scout - Silent observer who moves between shadows and light. Gathers intelligence from the far reaches of the kingdom.',
                    medievalRole: 'Shadow Scout'
                },
                sentinel: {
                    personality: 'Castle Guardian - Eternal watchman who stands vigil over the realm\'s safety. Eyes that never sleep, shield that never falters.',
                    medievalRole: 'Castle Guardian'
                },
                kira: {
                    personality: 'Sovereign Ruler - The crown that unites all lands under one vision. Commands with wisdom earned through trials of leadership.',
                    medievalRole: 'Sovereign Ruler'
                }
            };

            return {
                ...agent,
                personality: personalities[agent.id]?.personality || agent.personality,
                medievalRole: personalities[agent.id]?.medievalRole || agent.role
            };
        });

        // Medieval-specific subagents (castle environment)
        const medievalSubagents = [
            ...baseData.subagents.map(sa => ({
                ...sa,
                // Convert existing tasks to medieval context
                task: sa.task === 'Building theme system' ? 'Constructing castle fortifications' : 
                      sa.task === 'Q1 pipeline research' ? 'Scouting merchant trade routes' : sa.task
            })),
            {
                id: 'sa-medieval-1',
                name: 'Blacksmith',
                agentOSName: 'Forge.CodeBuilder-02',
                parentAgent: 'forge',
                parentDisplay: 'Forge',
                role: 'CodeBuilder',
                idStr: '02',
                task: 'Forging ceremonial weapons and armor',
                status: 'running',
                progress: 0.67,
                startTime: new Date(now - 2400000).toISOString(),
                displayNames: {
                    full: 'Forge.CodeBuilder-02',
                    abbreviated: 'F.CB-02'
                },
                model: 'claude-haiku-4-5'
            },
            {
                id: 'sa-medieval-2',
                name: 'Royal Scribe',
                agentOSName: 'Echo.ContentCreator-02',
                parentAgent: 'echo',
                parentDisplay: 'Echo',
                role: 'ContentCreator',
                idStr: '02',
                task: 'Chronicling the realm\'s grand achievements',
                status: 'running',
                progress: 0.43,
                startTime: new Date(now - 1800000).toISOString(),
                displayNames: {
                    full: 'Echo.ContentCreator-02',
                    abbreviated: 'E.CC-02'
                },
                model: 'claude-sonnet-4'
            },
            {
                id: 'sa-medieval-3',
                name: 'Castle Keeper',
                agentOSName: 'Atlas.OpsRunner-01',
                parentAgent: 'atlas',
                parentDisplay: 'Atlas',
                role: 'OpsRunner',
                idStr: '01',
                task: 'Managing castle supplies and operations',
                status: 'completed',
                progress: 1.0,
                startTime: new Date(now - 4800000).toISOString(),
                endTime: new Date(now - 600000).toISOString(),
                displayNames: {
                    full: 'Atlas.OpsRunner-01',
                    abbreviated: 'A.OR-01'
                },
                model: 'claude-haiku-4-5'
            }
        ];

        // Medieval missions
        const medievalMissions = [
            {
                id: 'm-medieval-1',
                name: 'Fortify the Realm',
                title: 'Fortify the Realm',
                status: 'active',
                progress: 0.78,
                assignedAgents: ['forge', 'atlas'],
                assignedTo: ['forge', 'atlas'],
                startTime: new Date(now - 10800000).toISOString(),
                priority: 'high'
            },
            {
                id: 'm-medieval-2',
                name: 'Royal Tournament Preparation',
                title: 'Royal Tournament Preparation',
                status: 'pending',
                progress: 0.15,
                assignedAgents: ['echo', 'hunter'],
                assignedTo: ['echo', 'hunter'],
                priority: 'medium'
            }
        ];

        // Medieval crons
        const medievalCrons = [
            {
                id: 'c-medieval-1',
                name: 'Dawn Bell Ceremony',
                schedule: '6:00 AM daily',
                nextRun: new Date(Date.now() + 86400000 - (new Date().getHours() >= 6 ? 86400000 : 0) + (6 * 3600000)).getTime(),
                status: 'active',
                enabled: true,
                owner: 'echo',
                emoji: '🔔',
                lastRun: new Date(now - 86400000).toISOString(),
                lastStatus: 'success',
                description: 'Daily dawn ceremony and realm announcements'
            },
            {
                id: 'c-medieval-2',
                name: 'Guard Rotation',
                schedule: 'Every 8h',
                nextRun: now + 7200000,
                status: 'active',
                enabled: true,
                owner: 'sentinel',
                emoji: '⚔️',
                lastRun: new Date(now - 28800000).toISOString(),
                lastStatus: 'success',
                description: 'Castle guard rotation and security briefing'
            },
            {
                id: 'c-medieval-3',
                name: 'Royal Council',
                schedule: '2:00 PM Mon-Fri',
                nextRun: new Date(Date.now() + 86400000 - (new Date().getHours() >= 14 ? 86400000 : 0) + (14 * 3600000)).getTime(),
                status: 'active',
                enabled: true,
                owner: 'kira',
                emoji: '👑',
                lastRun: new Date(now - 86400000).toISOString(),
                lastStatus: 'success',
                description: 'Royal council strategic planning session'
            }
        ];

        return {
            ...baseData,
            agents: medievalAgents,
            subagents: medievalSubagents,
            missions: medievalMissions,
            crons: [...baseData.crons, ...medievalCrons],
            // Update metrics to reflect medieval context
            metrics: {
                ...baseData.metrics,
                activeSubagents: medievalSubagents.filter(sa => sa.status === 'running').length
            }
        };
    }

    // Export to window
    window.SpawnKitDemoData = {
        base: base,
        medieval: medieval
    };

})();