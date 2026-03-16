/**
 * Medieval Arena UI
 * Visualizes AI vs AI prompt technique battles
 */

class ArenaUI {
    constructor() {
        this.arena = new ArenaEngine();
        this.currentBattle = null;
        this.init();
    }

    init() {
        this.createArenaPanel();
        this.setupEventListeners();
        console.log('🏟️ [Arena UI] Arena interface initialized');
    }

    createArenaPanel() {
        // Create arena panel HTML
        const arenaHTML = `
            <div id="arena-panel" class="medieval-panel" style="display: none; width: 800px; max-width: 95vw;">
                <div class="panel-header">
                    <h2>🏟️ AI Combat Arena</h2>
                    <p>Watch AI agents battle using different prompt techniques</p>
                    <button id="close-arena" class="close-btn">×</button>
                </div>
                
                <div class="arena-content">
                    <!-- Battle Setup -->
                    <div id="battle-setup" class="arena-section">
                        <h3>⚔️ Setup Battle</h3>
                        <div class="combatant-setup">
                            <div class="combatant">
                                <h4>Combatant 1</h4>
                                <select id="agent1" class="agent-select">
                                    <option value="sycopa">Sycopa</option>
                                    <option value="forge">Forge</option>
                                    <option value="atlas">Atlas</option>
                                    <option value="hunter">Hunter</option>
                                    <option value="echo">Echo</option>
                                    <option value="sentinel">Sentinel</option>
                                </select>
                                <select id="technique1" class="technique-select">
                                    <option value="chain-of-thought">Chain of Thought</option>
                                    <option value="few-shot">Few-Shot Learning</option>
                                    <option value="role-playing">Role Playing</option>
                                    <option value="system-2-thinking">System 2 Thinking</option>
                                    <option value="adversarial">Adversarial Testing</option>
                                </select>
                            </div>
                            <div class="vs-divider">VS</div>
                            <div class="combatant">
                                <h4>Combatant 2</h4>
                                <select id="agent2" class="agent-select">
                                    <option value="forge" selected>Forge</option>
                                    <option value="sycopa">Sycopa</option>
                                    <option value="atlas">Atlas</option>
                                    <option value="hunter">Hunter</option>
                                    <option value="echo">Echo</option>
                                    <option value="sentinel">Sentinel</option>
                                </select>
                                <select id="technique2" class="technique-select">
                                    <option value="few-shot" selected>Few-Shot Learning</option>
                                    <option value="chain-of-thought">Chain of Thought</option>
                                    <option value="role-playing">Role Playing</option>
                                    <option value="system-2-thinking">System 2 Thinking</option>
                                    <option value="adversarial">Adversarial Testing</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="challenge-setup">
                            <h4>Challenge</h4>
                            <textarea id="challenge-prompt" placeholder="Enter the challenge prompt both agents will tackle..." rows="4"></textarea>
                            <button id="start-battle" class="battle-btn">⚔️ Begin Battle</button>
                        </div>
                    </div>

                    <!-- Battle Visualization -->
                    <div id="battle-view" class="arena-section" style="display: none;">
                        <div class="battle-header">
                            <h3 id="battle-title">Battle in Progress</h3>
                            <div class="battle-controls">
                                <button id="pause-battle">⏸️ Pause</button>
                                <button id="new-battle">🔄 New Battle</button>
                            </div>
                        </div>
                        
                        <div class="combatants-display">
                            <div class="combatant-card" id="combatant1-card">
                                <div class="combatant-info">
                                    <h4 id="c1-name">Agent 1</h4>
                                    <p id="c1-technique">Technique</p>
                                    <div class="battle-cry" id="c1-cry"></div>
                                </div>
                                <div class="stats">
                                    <div class="hp-bar">
                                        <div class="bar-fill" id="c1-hp" style="width: 100%"></div>
                                        <span class="bar-label">HP: <span id="c1-hp-text">100</span></span>
                                    </div>
                                    <div class="score-display">
                                        Score: <span id="c1-score">0</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="battle-center">
                                <div id="battle-status">Preparing...</div>
                                <div id="round-counter">Round 0</div>
                            </div>
                            
                            <div class="combatant-card" id="combatant2-card">
                                <div class="combatant-info">
                                    <h4 id="c2-name">Agent 2</h4>
                                    <p id="c2-technique">Technique</p>
                                    <div class="battle-cry" id="c2-cry"></div>
                                </div>
                                <div class="stats">
                                    <div class="hp-bar">
                                        <div class="bar-fill" id="c2-hp" style="width: 100%"></div>
                                        <span class="bar-label">HP: <span id="c2-hp-text">100</span></span>
                                    </div>
                                    <div class="score-display">
                                        Score: <span id="c2-score">0</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="battle-log" id="battle-log">
                            <h4>Battle Log</h4>
                            <div class="log-entries" id="log-entries"></div>
                        </div>
                    </div>

                    <!-- Battle History -->
                    <div id="battle-history" class="arena-section">
                        <h3>📊 Battle Statistics</h3>
                        <div id="stats-display"></div>
                    </div>
                </div>
            </div>
        `;

        // Add styles
        const arenaStyles = `
            <style>
                .arena-section { margin: 20px 0; padding: 15px; background: rgba(26, 26, 46, 0.3); border-radius: 8px; }
                .combatant-setup { display: grid; grid-template-columns: 1fr auto 1fr; gap: 20px; align-items: center; margin: 15px 0; }
                .combatant { text-align: center; }
                .vs-divider { font-size: 24px; font-weight: bold; color: var(--castle-gold); }
                .agent-select, .technique-select { width: 100%; margin: 5px 0; padding: 8px; border-radius: 4px; }
                .challenge-setup { margin-top: 20px; }
                #challenge-prompt { width: 100%; margin: 10px 0; padding: 10px; border-radius: 4px; }
                .battle-btn { background: var(--castle-gold); color: var(--castle-navy); padding: 12px 24px; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; }
                .battle-btn:hover { background: #FFD700; }
                
                .battle-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
                .combatants-display { display: grid; grid-template-columns: 1fr auto 1fr; gap: 20px; margin: 20px 0; }
                .combatant-card { background: rgba(0,0,0,0.2); padding: 15px; border-radius: 8px; border: 2px solid var(--border-gold); }
                .battle-center { text-align: center; display: flex; flex-direction: column; justify-content: center; }
                .battle-cry { font-style: italic; color: var(--castle-gold); margin: 10px 0; min-height: 20px; }
                
                .hp-bar { position: relative; background: #333; height: 20px; border-radius: 10px; margin: 10px 0; overflow: hidden; }
                .bar-fill { height: 100%; background: linear-gradient(90deg, #ff4444, #ffaa44, #44ff44); transition: width 0.5s ease; }
                .bar-label { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 12px; font-weight: bold; color: white; text-shadow: 1px 1px 2px black; }
                .score-display { text-align: center; font-weight: bold; font-size: 18px; color: var(--castle-gold); }
                
                .battle-log { margin-top: 20px; max-height: 200px; overflow-y: auto; }
                .log-entries { font-family: monospace; font-size: 12px; }
                .log-entry { margin: 5px 0; padding: 5px; background: rgba(0,0,0,0.2); border-radius: 3px; }
                
                @media (max-width: 768px) {
                    .combatant-setup, .combatants-display { grid-template-columns: 1fr; text-align: center; }
                    .vs-divider { margin: 10px 0; }
                }
            </style>
        `;

        // Add to document
        document.head.insertAdjacentHTML('beforeend', arenaStyles);
        document.body.insertAdjacentHTML('beforeend', arenaHTML);
    }

    setupEventListeners() {
        // Close arena
        document.getElementById('close-arena')?.addEventListener('click', () => {
            this.closeArena();
        });

        // Start battle
        document.getElementById('start-battle')?.addEventListener('click', () => {
            this.startBattle();
        });

        // New battle
        document.getElementById('new-battle')?.addEventListener('click', () => {
            this.showSetup();
        });

        // Technique selection - show battle cries
        document.getElementById('technique1')?.addEventListener('change', (e) => {
            this.updateBattleCry('c1-cry', e.target.value);
        });
        document.getElementById('technique2')?.addEventListener('change', (e) => {
            this.updateBattleCry('c2-cry', e.target.value);
        });
    }

    showArena() {
        document.getElementById('arena-panel').style.display = 'block';
        this.updateStats();
    }

    closeArena() {
        document.getElementById('arena-panel').style.display = 'none';
    }

    showSetup() {
        document.getElementById('battle-setup').style.display = 'block';
        document.getElementById('battle-view').style.display = 'none';
        this.currentBattle = null;
    }

    updateBattleCry(elementId, technique) {
        const cry = this.arena.techniques[technique]?.battleCry || '';
        const element = document.getElementById(elementId);
        if (element) element.textContent = cry;
    }

    async startBattle() {
        const agent1 = document.getElementById('agent1').value;
        const technique1 = document.getElementById('technique1').value;
        const agent2 = document.getElementById('agent2').value;
        const technique2 = document.getElementById('technique2').value;
        const prompt = document.getElementById('challenge-prompt').value;

        if (!prompt.trim()) {
            alert('Please enter a challenge prompt');
            return;
        }

        // Create battle
        const battleId = this.arena.createBattle(agent1, technique1, agent2, technique2, {
            type: 'problem-solving',
            prompt: prompt
        });

        this.currentBattle = this.arena.getBattle(battleId);

        // Setup battle view
        this.setupBattleView();
        
        // Execute battle
        try {
            await this.executeBattleWithAnimation();
        } catch (error) {
            console.error('Battle execution failed:', error);
            this.addLogEntry(`❌ Battle failed: ${error.message}`);
        }
    }

    setupBattleView() {
        // Switch to battle view
        document.getElementById('battle-setup').style.display = 'none';
        document.getElementById('battle-view').style.display = 'block';

        const battle = this.currentBattle;
        
        // Setup combatant displays
        document.getElementById('c1-name').textContent = battle.combatant1.agent;
        document.getElementById('c1-technique').textContent = this.arena.techniques[battle.combatant1.technique].name;
        document.getElementById('c1-cry').textContent = this.arena.techniques[battle.combatant1.technique].battleCry;
        
        document.getElementById('c2-name').textContent = battle.combatant2.agent;
        document.getElementById('c2-technique').textContent = this.arena.techniques[battle.combatant2.technique].name;
        document.getElementById('c2-cry').textContent = this.arena.techniques[battle.combatant2.technique].battleCry;

        // Clear log
        document.getElementById('log-entries').innerHTML = '';
        
        // Initial status
        this.updateBattleDisplay();
        this.addLogEntry(`🏟️ Battle begins: ${battle.combatant1.agent} vs ${battle.combatant2.agent}`);
    }

    async executeBattleWithAnimation() {
        document.getElementById('battle-status').textContent = 'Battle Active!';
        
        try {
            await this.arena.executeBattle(this.currentBattle.id);
            
            // Update display after battle
            this.currentBattle = this.arena.getBattle(this.currentBattle.id);
            this.updateBattleDisplay();
            
            // Show winner
            const winner = this.currentBattle.winner === 'combatant1' ? 
                this.currentBattle.combatant1.agent : this.currentBattle.combatant2.agent;
            
            document.getElementById('battle-status').textContent = `🏆 ${winner} Victorious!`;
            this.addLogEntry(`🏆 Victory: ${winner} wins the battle!`);
            
        } catch (error) {
            document.getElementById('battle-status').textContent = '❌ Battle Failed';
            throw error;
        }
    }

    updateBattleDisplay() {
        if (!this.currentBattle) return;

        const battle = this.currentBattle;
        
        // Update HP bars
        document.getElementById('c1-hp').style.width = `${battle.combatant1.hp}%`;
        document.getElementById('c1-hp-text').textContent = Math.round(battle.combatant1.hp);
        document.getElementById('c2-hp').style.width = `${battle.combatant2.hp}%`;
        document.getElementById('c2-hp-text').textContent = Math.round(battle.combatant2.hp);
        
        // Update scores
        if (battle.finalScores) {
            document.getElementById('c1-score').textContent = Math.round(battle.finalScores.combatant1);
            document.getElementById('c2-score').textContent = Math.round(battle.finalScores.combatant2);
        }
        
        // Update round counter
        document.getElementById('round-counter').textContent = `Round ${battle.rounds.length}`;
    }

    addLogEntry(message) {
        const logEntries = document.getElementById('log-entries');
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.textContent = `${new Date().toLocaleTimeString()}: ${message}`;
        logEntries.appendChild(entry);
        logEntries.scrollTop = logEntries.scrollHeight;
    }

    updateStats() {
        const stats = this.arena.getStats();
        const display = document.getElementById('stats-display');
        
        let html = `
            <p><strong>Total Battles:</strong> ${stats.totalBattles}</p>
            <div class="technique-stats">
                <h4>Technique Performance:</h4>
        `;
        
        Object.entries(stats.techniqueStats).forEach(([tech, data]) => {
            const winRate = data.battles > 0 ? ((data.wins / data.battles) * 100).toFixed(1) : 0;
            html += `<p><strong>${tech}:</strong> ${data.wins}/${data.battles} (${winRate}% win rate)</p>`;
        });
        
        html += '</div>';
        display.innerHTML = html;
    }
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (window.ArenaEngine) {
            window.arenaUI = new ArenaUI();
        }
    });
} else if (window.ArenaEngine) {
    window.arenaUI = new ArenaUI();
}

console.log('🏟️ [Arena UI] Arena interface loaded');