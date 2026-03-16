/**
 * Medieval Arena Battle Engine
 * AI vs AI prompt technique battles for gamified learning
 */

class ArenaEngine {
    constructor() {
        this.battles = new Map();
        this.techniques = this.initPromptTechniques();
        this.metrics = this.initMetrics();
        this.battleHistory = [];
    }

    // Core prompt techniques with battle stats
    initPromptTechniques() {
        return {
            'chain-of-thought': {
                name: 'Chain of Thought',
                description: 'Step-by-step reasoning',
                stats: { clarity: 90, creativity: 60, efficiency: 70 },
                battleCry: 'Step by step, I shall unravel truth!',
                weapon: 'Logical Sword',
                armor: 'Reasoning Chain Mail'
            },
            'few-shot': {
                name: 'Few-Shot Learning',
                description: 'Learning from examples',
                stats: { clarity: 80, creativity: 85, efficiency: 90 },
                battleCry: 'By example I learn, by pattern I conquer!',
                weapon: 'Example Bow',
                armor: 'Pattern Recognition Shield'
            },
            'role-playing': {
                name: 'Role Playing',
                description: 'Adopting specific personas',
                stats: { clarity: 70, creativity: 95, efficiency: 60 },
                battleCry: 'I am who the task demands!',
                weapon: 'Persona Staff',
                armor: 'Character Cloak'
            },
            'system-2-thinking': {
                name: 'System 2 Thinking',
                description: 'Deep, deliberate analysis',
                stats: { clarity: 95, creativity: 70, efficiency: 50 },
                battleCry: 'Patience and depth shall triumph!',
                weapon: 'Analysis Hammer',
                armor: 'Contemplation Plate'
            },
            'adversarial': {
                name: 'Adversarial Testing',
                description: 'Challenge and counter-argue',
                stats: { clarity: 85, creativity: 80, efficiency: 75 },
                battleCry: 'I question everything to find truth!',
                weapon: 'Doubt Daggers',
                armor: 'Skeptic Scale'
            }
        };
    }

    // Battle metrics for scoring
    initMetrics() {
        return {
            clarity: { weight: 0.3, description: 'How clear and understandable' },
            creativity: { weight: 0.3, description: 'Novel approaches and insights' },
            efficiency: { weight: 0.2, description: 'Speed and resource usage' },
            accuracy: { weight: 0.2, description: 'Correctness of results' }
        };
    }

    // Create a new battle between two AI agents
    createBattle(agent1, technique1, agent2, technique2, challenge) {
        const battleId = `battle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        const battle = {
            id: battleId,
            timestamp: new Date().toISOString(),
            status: 'preparing',
            
            // Combatants
            combatant1: {
                agent: agent1,
                technique: technique1,
                stats: this.techniques[technique1].stats,
                hp: 100,
                mana: 100,
                modifiers: {}
            },
            combatant2: {
                agent: agent2,
                technique: technique2,
                stats: this.techniques[technique2].stats,
                hp: 100,
                mana: 100,
                modifiers: {}
            },

            // Challenge
            challenge: {
                type: challenge.type || 'problem-solving',
                prompt: challenge.prompt,
                expectedOutcome: challenge.expectedOutcome,
                judgeModel: challenge.judgeModel || 'sonnet',
                timeLimit: challenge.timeLimit || 60 // seconds
            },

            // Battle log
            rounds: [],
            winner: null,
            finalScores: null
        };

        this.battles.set(battleId, battle);
        console.log(`🏟️ [Arena] Battle created: ${agent1} (${technique1}) vs ${agent2} (${technique2})`);
        
        return battleId;
    }

    // Execute a battle round
    async executeBattle(battleId) {
        const battle = this.battles.get(battleId);
        if (!battle) throw new Error('Battle not found');

        battle.status = 'active';
        
        try {
            // Round 1: Initial responses
            const round1 = await this.executeRound(battle, 1);
            battle.rounds.push(round1);

            // Round 2: Refinement (if needed)
            if (Math.abs(round1.scores.combatant1 - round1.scores.combatant2) < 10) {
                const round2 = await this.executeRound(battle, 2, round1);
                battle.rounds.push(round2);
            }

            // Determine winner
            const finalScores = this.calculateFinalScores(battle);
            battle.finalScores = finalScores;
            battle.winner = finalScores.combatant1 > finalScores.combatant2 ? 'combatant1' : 'combatant2';
            battle.status = 'completed';

            this.battleHistory.push({
                id: battleId,
                timestamp: battle.timestamp,
                winner: battle.winner,
                techniques: [battle.combatant1.technique, battle.combatant2.technique],
                finalScores: finalScores
            });

            console.log(`🏆 [Arena] Battle completed: ${battle.winner} wins!`);
            return battle;

        } catch (error) {
            battle.status = 'error';
            battle.error = error.message;
            console.error(`❌ [Arena] Battle failed:`, error);
            throw error;
        }
    }

    // Execute a single round
    async executeRound(battle, roundNumber, previousRound = null) {
        const round = {
            number: roundNumber,
            timestamp: new Date().toISOString(),
            combatant1: {},
            combatant2: {},
            scores: {}
        };

        // Prepare prompts based on techniques
        const prompt1 = this.buildTechniquePrompt(
            battle.combatant1.technique,
            battle.challenge.prompt,
            previousRound
        );
        const prompt2 = this.buildTechniquePrompt(
            battle.combatant2.technique,
            battle.challenge.prompt,
            previousRound
        );

        // Simulate AI responses (in real implementation, call actual AI models)
        round.combatant1 = await this.simulateAIResponse(battle.combatant1.agent, prompt1);
        round.combatant2 = await this.simulateAIResponse(battle.combatant2.agent, prompt2);

        // Score the responses
        round.scores = await this.scoreResponses(
            round.combatant1.response,
            round.combatant2.response,
            battle.challenge
        );

        // Apply damage based on scores
        this.applyBattleDamage(battle, round);

        console.log(`⚔️ [Arena] Round ${roundNumber}: ${round.scores.combatant1} vs ${round.scores.combatant2}`);
        return round;
    }

    // Build technique-specific prompts
    buildTechniquePrompt(technique, basePrompt, previousRound = null) {
        const tech = this.techniques[technique];
        
        switch (technique) {
            case 'chain-of-thought':
                return `${basePrompt}\n\nPlease think through this step by step, showing your reasoning clearly.`;
                
            case 'few-shot':
                return `Here are some examples of similar problems:\n[Examples would be inserted here]\n\n${basePrompt}\n\nFollowing the pattern above, solve this:`;
                
            case 'role-playing':
                return `You are an expert in this domain. As a seasoned professional, approach this challenge:\n\n${basePrompt}`;
                
            case 'system-2-thinking':
                return `Take your time to analyze this deeply. Consider multiple angles, potential pitfalls, and alternative approaches:\n\n${basePrompt}`;
                
            case 'adversarial':
                return `Challenge this problem from multiple perspectives. What could go wrong? What are the counter-arguments?\n\n${basePrompt}`;
                
            default:
                return basePrompt;
        }
    }

    // Simulate AI response (placeholder - would call real AI in implementation)
    async simulateAIResponse(agentId, prompt) {
        // Simulate response time based on technique
        const responseTime = Math.random() * 2000 + 500;
        await new Promise(resolve => setTimeout(resolve, responseTime));

        return {
            agentId,
            response: `Simulated response to: ${prompt.substring(0, 50)}...`,
            responseTime,
            tokenCount: Math.floor(Math.random() * 200 + 50)
        };
    }

    // Score responses against the challenge
    async scoreResponses(response1, response2, challenge) {
        // Simplified scoring - in real implementation would use judge model
        const score1 = Math.floor(Math.random() * 40 + 60); // 60-100
        const score2 = Math.floor(Math.random() * 40 + 60); // 60-100

        return {
            combatant1: score1,
            combatant2: score2,
            breakdown: {
                clarity: [Math.random() * 100, Math.random() * 100],
                creativity: [Math.random() * 100, Math.random() * 100],
                efficiency: [Math.random() * 100, Math.random() * 100],
                accuracy: [Math.random() * 100, Math.random() * 100]
            }
        };
    }

    // Apply damage/effects based on round results
    applyBattleDamage(battle, round) {
        const damage1 = Math.max(0, round.scores.combatant2 - round.scores.combatant1) / 2;
        const damage2 = Math.max(0, round.scores.combatant1 - round.scores.combatant2) / 2;

        battle.combatant1.hp = Math.max(0, battle.combatant1.hp - damage1);
        battle.combatant2.hp = Math.max(0, battle.combatant2.hp - damage2);

        console.log(`💥 [Arena] Damage: C1 takes ${damage1.toFixed(1)}, C2 takes ${damage2.toFixed(1)}`);
    }

    // Calculate final battle scores
    calculateFinalScores(battle) {
        const totalRounds = battle.rounds.length;
        let score1 = 0, score2 = 0;

        battle.rounds.forEach(round => {
            score1 += round.scores.combatant1;
            score2 += round.scores.combatant2;
        });

        return {
            combatant1: score1 / totalRounds,
            combatant2: score2 / totalRounds
        };
    }

    // Get battle status
    getBattle(battleId) {
        return this.battles.get(battleId);
    }

    // List all battles
    listBattles() {
        return Array.from(this.battles.values());
    }

    // Get battle history statistics
    getStats() {
        const techniques = {};
        this.battleHistory.forEach(battle => {
            battle.techniques.forEach(tech => {
                if (!techniques[tech]) techniques[tech] = { wins: 0, battles: 0 };
                techniques[tech].battles++;
                if ((battle.winner === 'combatant1' && battle.techniques[0] === tech) ||
                    (battle.winner === 'combatant2' && battle.techniques[1] === tech)) {
                    techniques[tech].wins++;
                }
            });
        });

        return {
            totalBattles: this.battleHistory.length,
            techniqueStats: techniques,
            recentBattles: this.battleHistory.slice(-10)
        };
    }
}

// Export for use in medieval scene
window.ArenaEngine = ArenaEngine;

console.log('🏟️ [Arena] Arena Engine loaded');