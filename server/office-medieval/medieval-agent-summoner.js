/**
 * Medieval Knight Summoner - F004
 * Fantasy-themed agent creation wizard for SpawnKit Medieval theme
 */
(function() {
    'use strict';

    // ═══ MEDIEVAL CONFIGURATION ═══════════════════════════════════════════

    const KNIGHT_CLASSES = [
        { id: 'paladin', name: 'Paladin', emoji: '⚔️', description: 'Noble defender and code protector', skills: ['github', 'coding-agent'], traits: ['honorable', 'precise'] },
        { id: 'scholar', name: 'Scholar', emoji: '📚', description: 'Keeper of knowledge and wisdom', skills: ['web-search', 'summarize'], traits: ['wise', 'thorough'] },
        { id: 'bard', name: 'Bard', emoji: '🎭', description: 'Master of words and creative arts', skills: ['web-search', 'apple-notes'], traits: ['creative', 'eloquent'] },
        { id: 'artificer', name: 'Artificer', emoji: '🔨', description: 'Builder of magical constructs', skills: ['coding-agent', 'github'], traits: ['inventive', 'practical'] },
        { id: 'guardian', name: 'Guardian', emoji: '🛡️', description: 'Protector of secrets and realm', skills: ['1password', 'github'], traits: ['vigilant', 'loyal'] },
        { id: 'ranger', name: 'Ranger', emoji: '🏹', description: 'Scout and versatile adventurer', skills: ['weather', 'web-search'], traits: ['adaptable', 'swift'] }
    ];

    const KNIGHTLY_VIRTUES = [
        { id: 'honorable', name: 'Honorable', icon: '👑', description: 'Acts with integrity and moral clarity' },
        { id: 'wise', name: 'Wise', icon: '🦉', description: 'Seeks knowledge and understanding' },
        { id: 'brave', name: 'Brave', icon: '⚔️', description: 'Faces challenges without fear' },
        { id: 'loyal', name: 'Loyal', icon: '🤝', description: 'Faithful to duty and companions' },
        { id: 'precise', name: 'Precise', icon: '🎯', description: 'Meticulous attention to detail' },
        { id: 'creative', name: 'Creative', icon: '🎨', description: 'Finds innovative solutions' },
        { id: 'swift', name: 'Swift', icon: '⚡', description: 'Acts quickly and efficiently' },
        { id: 'vigilant', name: 'Vigilant', icon: '👁️', description: 'Always alert and watchful' }
    ];

    const MAGICAL_ARTIFACTS = [
        { id: '1password', name: 'Vault of Secrets', icon: '🗝️', description: 'Mystical key management' },
        { id: 'apple-notes', name: 'Tome of Records', icon: '📜', description: 'Sacred scroll keeping' },
        { id: 'github', name: 'Chronicle of Code', icon: '📚', description: 'Version control magic' },
        { id: 'coding-agent', name: 'Arcane Programming', icon: '✨', description: 'Code creation sorcery' },
        { id: 'weather', name: 'Crystal of Skies', icon: '🔮', description: 'Weather divination' },
        { id: 'web-search', name: 'Scrying Stone', icon: '🌟', description: 'Knowledge seeking' },
        { id: 'summarize', name: 'Essence Extractor', icon: '💎', description: 'Text distillation' },
        { id: 'openai-whisper', name: 'Voice of Truth', icon: '🎵', description: 'Speech enchantment' }
    ];

    const SPIRITUAL_PATRONS = [
        { id: 'opus', name: 'Ancient Oracle', description: 'Most powerful, speaks in riddles', cost: 'High' },
        { id: 'sonnet', name: 'Court Wizard', description: 'Balanced wisdom and speed', cost: 'Medium' },
        { id: 'codex', name: 'Swift Scribe', description: 'Quick with code and craft', cost: 'Low' }
    ];

    // ═══ KNIGHT SUMMONER CLASS ═══════════════════════════════════════════

    class KnightSummoner {
        constructor() {
            this.currentStep = 1;
            this.totalSteps = 4;
            this.knightData = {
                name: '',
                displayName: '',
                knightClass: '',
                customTitle: '',
                heraldry: '⚔️',
                patron: 'sonnet',
                artifacts: [],
                virtues: [],
                oath: ''
            };
            this.createSummonerHTML();
        }

        createSummonerHTML() {
            if (document.getElementById('knightSummoner')) return;

            const summonerHTML = `
                <div id="knightSummoner" class="medieval-overlay" style="display: none;">
                    <div class="summoner-scroll">
                        <div class="scroll-header">
                            <h2 class="scroll-title">🏰 Summon New Knight 🏰</h2>
                            <button class="scroll-close" onclick="window.KnightSummoner.close()">✕</button>
                        </div>
                        
                        <div class="summoning-progress">
                            <div class="progress-runes">
                                <div class="rune ${this.currentStep >= 1 ? 'active' : ''}" data-step="1">⚡</div>
                                <div class="progress-line ${this.currentStep >= 2 ? 'active' : ''}"></div>
                                <div class="rune ${this.currentStep >= 2 ? 'active' : ''}" data-step="2">⚔️</div>
                                <div class="progress-line ${this.currentStep >= 3 ? 'active' : ''}"></div>
                                <div class="rune ${this.currentStep >= 3 ? 'active' : ''}" data-step="3">🛡️</div>
                                <div class="progress-line ${this.currentStep >= 4 ? 'active' : ''}"></div>
                                <div class="rune ${this.currentStep >= 4 ? 'active' : ''}" data-step="4">👑</div>
                            </div>
                            <div class="progress-text">Step <span id="medievalCurrentStep">1</span> of 4</div>
                        </div>

                        <div class="scroll-content" id="summonerContent">
                            <!-- Steps will be rendered here -->
                        </div>

                        <div class="summoner-actions">
                            <button class="medieval-btn medieval-btn-secondary" id="prevKnightBtn" onclick="window.KnightSummoner.prevStep()">◀ Back</button>
                            <button class="medieval-btn medieval-btn-primary" id="nextKnightBtn" onclick="window.KnightSummoner.nextStep()">Continue ▶</button>
                            <button class="medieval-btn medieval-btn-gold" id="summonBtn" onclick="window.KnightSummoner.summonKnight()" style="display: none;">⚔️ Summon Knight</button>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', summonerHTML);
            this.injectMedievalStyles();
        }

        open() {
            this.currentStep = 1;
            this.knightData = {
                name: '',
                displayName: '',
                knightClass: '',
                customTitle: '',
                heraldry: '⚔️',
                patron: 'sonnet',
                artifacts: [],
                virtues: [],
                oath: ''
            };
            
            const summoner = document.getElementById('knightSummoner');
            summoner.style.display = 'flex';
            
            setTimeout(() => {
                summoner.classList.add('summoner-visible');
                this.renderStep();
            }, 10);
        }

        close() {
            const summoner = document.getElementById('knightSummoner');
            summoner.classList.remove('summoner-visible');
            
            setTimeout(() => {
                summoner.style.display = 'none';
            }, 300);
        }

        nextStep() {
            if (!this.validateCurrentStep()) return;
            
            if (this.currentStep < this.totalSteps) {
                this.currentStep++;
                this.renderStep();
                this.updateProgress();
            }
        }

        prevStep() {
            if (this.currentStep > 1) {
                this.currentStep--;
                this.renderStep();
                this.updateProgress();
            }
        }

        renderStep() {
            const content = document.getElementById('summonerContent');
            
            switch (this.currentStep) {
                case 1:
                    content.innerHTML = this.renderIdentityStep();
                    break;
                case 2:
                    content.innerHTML = this.renderClassStep();
                    break;
                case 3:
                    content.innerHTML = this.renderArtifactsStep();
                    break;
                case 4:
                    content.innerHTML = this.renderOathStep();
                    break;
            }

            this.updateProgress();
            this.updateButtons();
            this.attachStepListeners();
        }

        renderIdentityStep() {
            return `
                <div class="summoner-step">
                    <h3>🌟 Knight's Identity</h3>
                    <p class="step-flavor">Choose a name and heraldry for your noble companion</p>

                    <div class="medieval-form-group">
                        <label for="knightDisplayName" class="medieval-label">Knight's Name</label>
                        <input 
                            type="text" 
                            id="knightDisplayName" 
                            class="medieval-input"
                            placeholder="Sir Percival, Lady Morgan, etc."
                            value="${this.knightData.displayName}"
                            maxlength="50"
                        >
                        <small class="input-hint">The name by which your knight shall be known</small>
                    </div>

                    <div class="medieval-form-group">
                        <label for="knightHeraldry" class="medieval-label">Heraldic Symbol</label>
                        <div class="heraldry-picker">
                            ${['⚔️', '🛡️', '🏹', '📚', '🔨', '🎭', '🦅', '🐺', '🦁', '🌟', '💎', '⚡']
                                .map(symbol => `
                                    <button type="button" class="heraldry-option ${this.knightData.heraldry === symbol ? 'selected' : ''}" 
                                            data-heraldry="${symbol}">${symbol}</button>
                                `).join('')}
                        </div>
                    </div>

                    <div class="medieval-form-group">
                        <label for="knightSystemName" class="medieval-label">System Codename</label>
                        <input 
                            type="text" 
                            id="knightSystemName" 
                            class="medieval-input"
                            value="${this.knightData.name}"
                            readonly
                            placeholder="auto-generated-from-name"
                        >
                        <small class="input-hint">Used for system identification</small>
                    </div>
                </div>
            `;
        }

        renderClassStep() {
            return `
                <div class="summoner-step">
                    <h3>⚔️ Knight's Calling</h3>
                    <p class="step-flavor">What role shall this knight serve in your realm?</p>

                    <div class="knight-classes-grid">
                        ${KNIGHT_CLASSES.map(knightClass => `
                            <div class="knight-class-card ${this.knightData.knightClass === knightClass.id ? 'selected' : ''}" 
                                 data-class="${knightClass.id}">
                                <div class="class-heraldry">${knightClass.emoji}</div>
                                <div class="class-name">${knightClass.name}</div>
                                <div class="class-description">${knightClass.description}</div>
                                <div class="class-artifacts">
                                    ${knightClass.skills.slice(0, 2).map(skill => `<span class="artifact-tag">${skill}</span>`).join('')}
                                </div>
                            </div>
                        `).join('')}
                    </div>

                    <div class="medieval-form-group">
                        <label for="customTitle" class="medieval-label">Custom Title (Optional)</label>
                        <input 
                            type="text" 
                            id="customTitle" 
                            class="medieval-input"
                            placeholder="e.g., Master of Data, Keeper of Secrets"
                            value="${this.knightData.customTitle || ''}"
                        >
                    </div>
                </div>
            `;
        }

        renderArtifactsStep() {
            return `
                <div class="summoner-step">
                    <h3>🛡️ Magical Artifacts</h3>
                    <p class="step-flavor">Grant your knight mystical tools and abilities</p>

                    <div class="artifacts-grid">
                        ${MAGICAL_ARTIFACTS.map(artifact => `
                            <label class="artifact-item ${this.knightData.artifacts.includes(artifact.id) ? 'selected' : ''}">
                                <input 
                                    type="checkbox" 
                                    value="${artifact.id}"
                                    ${this.knightData.artifacts.includes(artifact.id) ? 'checked' : ''}
                                    style="display: none;"
                                >
                                <div class="artifact-icon">${artifact.icon}</div>
                                <div class="artifact-content">
                                    <div class="artifact-name">${artifact.name}</div>
                                    <div class="artifact-description">${artifact.description}</div>
                                </div>
                            </label>
                        `).join('')}
                    </div>

                    <div class="artifacts-summary">
                        <strong>Artifacts Granted:</strong> <span id="selectedArtifactsCount">${this.knightData.artifacts.length}</span>
                    </div>
                </div>
            `;
        }

        renderOathStep() {
            const selectedClass = KNIGHT_CLASSES.find(k => k.id === this.knightData.knightClass);
            
            return `
                <div class="summoner-step">
                    <h3>👑 Sacred Oath</h3>
                    <p class="step-flavor">Final preparations for the summoning ritual</p>

                    <div class="medieval-form-group">
                        <label for="knightPatron" class="medieval-label">Spiritual Patron</label>
                        <div class="patron-options">
                            ${SPIRITUAL_PATRONS.map(patron => `
                                <label class="patron-option ${this.knightData.patron === patron.id ? 'selected' : ''}">
                                    <input 
                                        type="radio" 
                                        name="patron" 
                                        value="${patron.id}"
                                        ${this.knightData.patron === patron.id ? 'checked' : ''}
                                        style="display: none;"
                                    >
                                    <div class="patron-content">
                                        <div class="patron-name">${patron.name}</div>
                                        <div class="patron-description">${patron.description}</div>
                                        <div class="patron-cost">Power Cost: ${patron.cost}</div>
                                    </div>
                                </label>
                            `).join('')}
                        </div>
                    </div>

                    <div class="medieval-form-group">
                        <label for="knightOath" class="medieval-label">Sacred Oath (Optional)</label>
                        <textarea 
                            id="knightOath" 
                            class="medieval-textarea"
                            rows="3"
                            placeholder="A solemn vow that shall guide this knight's actions..."
                            maxlength="500"
                        >${this.knightData.oath}</textarea>
                    </div>

                    <div class="knight-preview">
                        <h4 class="preview-title">🏰 Knight Preview</h4>
                        <div class="preview-scroll">
                            <div class="preview-heraldry">${this.knightData.heraldry}</div>
                            <div class="preview-info">
                                <div class="preview-name">${this.knightData.displayName || 'Knight Name'}</div>
                                <div class="preview-class">${selectedClass?.name || this.knightData.customTitle || 'Class'}</div>
                                <div class="preview-patron">${SPIRITUAL_PATRONS.find(p => p.id === this.knightData.patron)?.name}</div>
                                <div class="preview-artifacts">${this.knightData.artifacts.length} magical artifacts</div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        attachStepListeners() {
            switch (this.currentStep) {
                case 1:
                    this.attachIdentityListeners();
                    break;
                case 2:
                    this.attachClassListeners();
                    break;
                case 3:
                    this.attachArtifactsListeners();
                    break;
                case 4:
                    this.attachOathListeners();
                    break;
            }
        }

        attachIdentityListeners() {
            const nameInput = document.getElementById('knightDisplayName');
            const systemNameInput = document.getElementById('knightSystemName');
            const heraldryOptions = document.querySelectorAll('.heraldry-option');

            nameInput.addEventListener('input', (e) => {
                this.knightData.displayName = e.target.value;
                this.knightData.name = e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9\s]/g, '')
                    .replace(/\s+/g, '-')
                    .replace(/-+/g, '-')
                    .replace(/^-|-$/g, '');
                systemNameInput.value = this.knightData.name;
            });

            heraldryOptions.forEach(option => {
                option.addEventListener('click', (e) => {
                    heraldryOptions.forEach(opt => opt.classList.remove('selected'));
                    option.classList.add('selected');
                    this.knightData.heraldry = option.dataset.heraldry;
                });
            });
        }

        attachClassListeners() {
            const classCards = document.querySelectorAll('.knight-class-card');
            const customTitle = document.getElementById('customTitle');

            classCards.forEach(card => {
                card.addEventListener('click', () => {
                    classCards.forEach(c => c.classList.remove('selected'));
                    card.classList.add('selected');
                    
                    const classId = card.dataset.class;
                    const knightClass = KNIGHT_CLASSES.find(k => k.id === classId);
                    
                    this.knightData.knightClass = classId;
                    this.knightData.customTitle = '';
                    customTitle.value = '';
                    
                    if (knightClass) {
                        this.knightData.artifacts = [...knightClass.skills];
                        this.knightData.virtues = [...knightClass.traits];
                    }
                });
            });

            customTitle.addEventListener('input', (e) => {
                this.knightData.customTitle = e.target.value;
                if (e.target.value) {
                    classCards.forEach(c => c.classList.remove('selected'));
                    this.knightData.knightClass = '';
                }
            });
        }

        attachArtifactsListeners() {
            const artifactCheckboxes = document.querySelectorAll('.artifact-item input[type="checkbox"]');
            const artifactsCountEl = document.getElementById('selectedArtifactsCount');

            artifactCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', (e) => {
                    const artifactId = e.target.value;
                    const artifactItem = e.target.closest('.artifact-item');
                    
                    if (e.target.checked) {
                        this.knightData.artifacts.push(artifactId);
                        artifactItem.classList.add('selected');
                    } else {
                        this.knightData.artifacts = this.knightData.artifacts.filter(a => a !== artifactId);
                        artifactItem.classList.remove('selected');
                    }
                    
                    artifactsCountEl.textContent = this.knightData.artifacts.length;
                });
            });
        }

        attachOathListeners() {
            const patronOptions = document.querySelectorAll('input[name="patron"]');
            const oath = document.getElementById('knightOath');

            patronOptions.forEach(option => {
                option.addEventListener('change', (e) => {
                    this.knightData.patron = e.target.value;
                    document.querySelectorAll('.patron-option').forEach(opt => {
                        opt.classList.toggle('selected', opt.querySelector('input').checked);
                    });
                });
            });

            oath.addEventListener('input', (e) => {
                this.knightData.oath = e.target.value;
            });
        }

        validateCurrentStep() {
            switch (this.currentStep) {
                case 1:
                    if (!this.knightData.displayName.trim()) {
                        this.showMedievalError('A knight must have a name!');
                        return false;
                    }
                    break;
                case 2:
                    if (!this.knightData.knightClass && !this.knightData.customTitle) {
                        this.showMedievalError('Choose a calling or create a custom title');
                        return false;
                    }
                    break;
            }
            return true;
        }

        showMedievalError(message) {
            if (window.SpawnKitNotifications) {
                window.SpawnKitNotifications.error('Quest Failed', message);
            } else {
                alert(message);
            }
        }

        updateProgress() {
            const runes = document.querySelectorAll('.rune');
            const lines = document.querySelectorAll('.progress-line');
            
            runes.forEach((rune, index) => {
                rune.classList.toggle('active', index < this.currentStep);
            });
            
            lines.forEach((line, index) => {
                line.classList.toggle('active', index < this.currentStep - 1);
            });
            
            document.getElementById('medievalCurrentStep').textContent = this.currentStep;
        }

        updateButtons() {
            const prevBtn = document.getElementById('prevKnightBtn');
            const nextBtn = document.getElementById('nextKnightBtn');
            const summonBtn = document.getElementById('summonBtn');

            prevBtn.style.display = this.currentStep === 1 ? 'none' : 'inline-block';
            
            if (this.currentStep === this.totalSteps) {
                nextBtn.style.display = 'none';
                summonBtn.style.display = 'inline-block';
            } else {
                nextBtn.style.display = 'inline-block';
                summonBtn.style.display = 'none';
            }
        }

        async summonKnight() {
            const summonBtn = document.getElementById('summonBtn');
            const originalText = summonBtn.innerHTML;
            
            summonBtn.disabled = true;
            summonBtn.innerHTML = '✨ Summoning...';

            try {
                const selectedClass = KNIGHT_CLASSES.find(k => k.id === this.knightData.knightClass);
                
                const agentData = {
                    name: this.knightData.name,
                    displayName: this.knightData.displayName,
                    role: this.knightData.customTitle || selectedClass?.name,
                    emoji: this.knightData.heraldry,
                    model: this.knightData.patron,
                    skills: this.knightData.artifacts,
                    traits: this.knightData.virtues,
                    customInstructions: this.knightData.oath,
                    theme: 'medieval'
                };

                console.log('[KnightSummoner] Summoning knight:', agentData);

                const response = await fetch('/api/oc/agents/create', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + (localStorage.getItem('spawnkit-token') || 'demo')
                    },
                    body: JSON.stringify(agentData)
                });

                const result = await response.json();

                if (response.ok && result.ok) {
                    if (window.SpawnKitNotifications) {
                        window.SpawnKitNotifications.success(
                            'Knight Summoned', 
                            `Sir ${this.knightData.displayName} has joined your noble quest!`
                        );
                    }

                    // Store knight locally
                    const createdKnights = JSON.parse(localStorage.getItem('spawnkit-created-agents') || '[]');
                    createdKnights.push({
                        id: result.agentId,
                        name: agentData.displayName,
                        role: agentData.role,
                        emoji: agentData.emoji,
                        theme: 'medieval',
                        createdAt: new Date().toISOString()
                    });
                    localStorage.setItem('spawnkit-created-agents', JSON.stringify(createdKnights));

                    this.close();
                } else {
                    throw new Error(result.error || 'Summoning ritual failed');
                }
            } catch (error) {
                console.error('[KnightSummoner] Summoning failed:', error);
                
                if (window.SpawnKitNotifications) {
                    window.SpawnKitNotifications.error(
                        'Summoning Failed', 
                        error.message || 'The mystical forces resist the summon'
                    );
                } else {
                    alert('Failed to summon knight: ' + error.message);
                }
            } finally {
                summonBtn.disabled = false;
                summonBtn.innerHTML = originalText;
            }
        }

        injectMedievalStyles() {
            if (document.getElementById('knight-summoner-styles')) return;

            const style = document.createElement('style');
            style.id = 'knight-summoner-styles';
            style.textContent = `
                .medieval-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: linear-gradient(135deg, 
                        rgba(139, 69, 19, 0.9), 
                        rgba(160, 82, 45, 0.9),
                        rgba(101, 67, 33, 0.9)
                    );
                    backdrop-filter: blur(10px);
                    z-index: 10000;
                    align-items: center;
                    justify-content: center;
                    opacity: 0;
                    transition: opacity 0.3s ease;
                    font-family: 'Cinzel', 'Times New Roman', serif;
                }

                .medieval-overlay.summoner-visible {
                    opacity: 1;
                }

                .summoner-scroll {
                    background: linear-gradient(135deg, #F5DEB3, #DEB887);
                    border: 4px solid #8B4513;
                    border-radius: 20px;
                    width: 90%;
                    max-width: 700px;
                    max-height: 90vh;
                    box-shadow: 
                        0 0 30px rgba(0, 0, 0, 0.5),
                        inset 0 2px 10px rgba(255, 255, 255, 0.3);
                    overflow: hidden;
                    transform: scale(0.9) translateY(20px);
                    transition: all 0.3s ease;
                    position: relative;
                }

                .summoner-visible .summoner-scroll {
                    transform: scale(1) translateY(0);
                }

                .summoner-scroll::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background-image: 
                        radial-gradient(circle at 20% 20%, rgba(139, 69, 19, 0.1) 0%, transparent 50%),
                        radial-gradient(circle at 80% 80%, rgba(160, 82, 45, 0.1) 0%, transparent 50%);
                    pointer-events: none;
                }

                .scroll-header {
                    padding: 24px 32px 16px;
                    border-bottom: 3px solid #8B4513;
                    background: linear-gradient(135deg, #D2B48C, #DEB887);
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    position: relative;
                }

                .scroll-title {
                    margin: 0;
                    font-size: 24px;
                    font-weight: bold;
                    color: #654321;
                    text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
                }

                .scroll-close {
                    background: rgba(139, 69, 19, 0.2);
                    border: 2px solid #8B4513;
                    border-radius: 50%;
                    width: 32px;
                    height: 32px;
                    font-size: 18px;
                    color: #654321;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    font-weight: bold;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .scroll-close:hover {
                    background: rgba(139, 69, 19, 0.4);
                    transform: scale(1.1);
                }

                .summoning-progress {
                    padding: 20px 32px;
                    border-bottom: 2px solid #8B4513;
                    background: rgba(139, 69, 19, 0.1);
                }

                .progress-runes {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 12px;
                }

                .rune {
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    border: 3px solid #8B4513;
                    background: #F5DEB3;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 18px;
                    font-weight: bold;
                    color: #654321;
                    transition: all 0.3s ease;
                    opacity: 0.5;
                }

                .rune.active {
                    background: linear-gradient(135deg, #FFD700, #FFA500);
                    box-shadow: 0 0 15px rgba(255, 215, 0, 0.5);
                    opacity: 1;
                    transform: scale(1.1);
                }

                .progress-line {
                    width: 60px;
                    height: 3px;
                    background: #8B4513;
                    opacity: 0.3;
                    transition: all 0.3s ease;
                }

                .progress-line.active {
                    background: linear-gradient(90deg, #FFD700, #FFA500);
                    opacity: 1;
                    box-shadow: 0 0 10px rgba(255, 215, 0, 0.3);
                }

                .progress-text {
                    text-align: center;
                    font-size: 14px;
                    color: #654321;
                    font-weight: bold;
                }

                .scroll-content {
                    padding: 32px;
                    max-height: 60vh;
                    overflow-y: auto;
                    background: rgba(245, 222, 179, 0.5);
                }

                .summoner-step h3 {
                    margin: 0 0 8px 0;
                    font-size: 22px;
                    font-weight: bold;
                    color: #654321;
                    text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.1);
                }

                .step-flavor {
                    margin: 0 0 24px 0;
                    color: #8B4513;
                    font-style: italic;
                    font-size: 16px;
                }

                .medieval-form-group {
                    margin-bottom: 24px;
                }

                .medieval-label {
                    display: block;
                    font-weight: bold;
                    color: #654321;
                    margin-bottom: 8px;
                    font-size: 16px;
                }

                .medieval-input,
                .medieval-textarea {
                    width: 100%;
                    padding: 12px 16px;
                    border: 2px solid #8B4513;
                    border-radius: 8px;
                    background: rgba(245, 222, 179, 0.8);
                    color: #654321;
                    font-size: 14px;
                    font-family: 'Cinzel', 'Times New Roman', serif;
                    transition: all 0.2s ease;
                    box-sizing: border-box;
                }

                .medieval-input:focus,
                .medieval-textarea:focus {
                    outline: none;
                    border-color: #FFD700;
                    background: rgba(255, 215, 0, 0.1);
                    box-shadow: 0 0 10px rgba(255, 215, 0, 0.3);
                }

                .input-hint {
                    display: block;
                    margin-top: 6px;
                    font-size: 12px;
                    color: #8B4513;
                    font-style: italic;
                }

                .heraldry-picker {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                }

                .heraldry-option {
                    width: 48px;
                    height: 48px;
                    border: 2px solid #8B4513;
                    border-radius: 8px;
                    background: rgba(245, 222, 179, 0.8);
                    font-size: 22px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .heraldry-option:hover {
                    border-color: #FFD700;
                    background: rgba(255, 215, 0, 0.2);
                    transform: scale(1.05);
                }

                .heraldry-option.selected {
                    border-color: #FFD700;
                    background: linear-gradient(135deg, rgba(255, 215, 0, 0.3), rgba(255, 165, 0, 0.3));
                    box-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
                }

                .knight-classes-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .knight-class-card {
                    padding: 20px;
                    border: 2px solid #8B4513;
                    border-radius: 12px;
                    background: rgba(245, 222, 179, 0.8);
                    text-align: center;
                    cursor: pointer;
                    transition: all 0.3s ease;
                }

                .knight-class-card:hover {
                    border-color: #FFD700;
                    background: rgba(255, 215, 0, 0.1);
                    transform: translateY(-3px);
                    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
                }

                .knight-class-card.selected {
                    border-color: #FFD700;
                    background: linear-gradient(135deg, rgba(255, 215, 0, 0.2), rgba(255, 165, 0, 0.2));
                    box-shadow: 0 0 15px rgba(255, 215, 0, 0.4);
                }

                .class-heraldry {
                    font-size: 36px;
                    margin-bottom: 12px;
                }

                .class-name {
                    font-weight: bold;
                    color: #654321;
                    margin-bottom: 8px;
                    font-size: 18px;
                }

                .class-description {
                    font-size: 13px;
                    color: #8B4513;
                    margin-bottom: 12px;
                    font-style: italic;
                }

                .class-artifacts {
                    display: flex;
                    gap: 4px;
                    justify-content: center;
                    flex-wrap: wrap;
                }

                .artifact-tag {
                    font-size: 10px;
                    background: rgba(139, 69, 19, 0.2);
                    color: #654321;
                    padding: 2px 6px;
                    border-radius: 4px;
                    border: 1px solid #8B4513;
                }

                .artifacts-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                    gap: 12px;
                    margin-bottom: 16px;
                }

                .artifact-item {
                    display: flex;
                    align-items: flex-start;
                    padding: 16px;
                    border: 2px solid #8B4513;
                    border-radius: 8px;
                    background: rgba(245, 222, 179, 0.8);
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .artifact-item:hover {
                    border-color: #FFD700;
                    background: rgba(255, 215, 0, 0.1);
                }

                .artifact-item.selected {
                    border-color: #FFD700;
                    background: linear-gradient(135deg, rgba(255, 215, 0, 0.2), rgba(255, 165, 0, 0.1));
                    box-shadow: 0 0 10px rgba(255, 215, 0, 0.3);
                }

                .artifact-icon {
                    font-size: 24px;
                    margin-right: 12px;
                    margin-top: 2px;
                }

                .artifact-content {
                    flex: 1;
                }

                .artifact-name {
                    font-weight: bold;
                    color: #654321;
                    margin-bottom: 4px;
                    font-size: 16px;
                }

                .artifact-description {
                    font-size: 13px;
                    color: #8B4513;
                    font-style: italic;
                }

                .artifacts-summary {
                    padding: 12px 16px;
                    background: rgba(139, 69, 19, 0.1);
                    border: 1px solid #8B4513;
                    border-radius: 8px;
                    font-size: 14px;
                    color: #654321;
                    font-weight: bold;
                }

                .patron-options {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .patron-option {
                    display: flex;
                    align-items: flex-start;
                    padding: 16px;
                    border: 2px solid #8B4513;
                    border-radius: 8px;
                    background: rgba(245, 222, 179, 0.8);
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .patron-option:hover {
                    border-color: #FFD700;
                    background: rgba(255, 215, 0, 0.1);
                }

                .patron-option.selected {
                    border-color: #FFD700;
                    background: linear-gradient(135deg, rgba(255, 215, 0, 0.2), rgba(255, 165, 0, 0.1));
                    box-shadow: 0 0 10px rgba(255, 215, 0, 0.3);
                }

                .patron-content {
                    flex: 1;
                }

                .patron-name {
                    font-weight: bold;
                    color: #654321;
                    margin-bottom: 4px;
                    font-size: 16px;
                }

                .patron-description {
                    font-size: 13px;
                    color: #8B4513;
                    margin-bottom: 4px;
                    font-style: italic;
                }

                .patron-cost {
                    font-size: 12px;
                    font-weight: bold;
                    color: #FFD700;
                    text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.3);
                }

                .knight-preview {
                    margin-top: 24px;
                    padding: 20px;
                    background: rgba(139, 69, 19, 0.1);
                    border: 2px solid #8B4513;
                    border-radius: 12px;
                }

                .preview-title {
                    margin: 0 0 16px 0;
                    font-size: 18px;
                    font-weight: bold;
                    color: #654321;
                    text-align: center;
                }

                .preview-scroll {
                    display: flex;
                    align-items: center;
                    padding: 16px;
                    background: rgba(245, 222, 179, 0.8);
                    border-radius: 8px;
                    border: 1px solid #8B4513;
                }

                .preview-heraldry {
                    width: 48px;
                    height: 48px;
                    font-size: 28px;
                    border-radius: 12px;
                    background: linear-gradient(135deg, rgba(255, 215, 0, 0.3), rgba(255, 165, 0, 0.3));
                    border: 2px solid #FFD700;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-right: 16px;
                }

                .preview-info {
                    flex: 1;
                }

                .preview-name {
                    font-weight: bold;
                    color: #654321;
                    margin-bottom: 4px;
                    font-size: 16px;
                }

                .preview-class,
                .preview-patron,
                .preview-artifacts {
                    font-size: 13px;
                    color: #8B4513;
                    margin-bottom: 2px;
                    font-style: italic;
                }

                .summoner-actions {
                    padding: 24px 32px;
                    border-top: 2px solid #8B4513;
                    background: linear-gradient(135deg, #D2B48C, #DEB887);
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                }

                .medieval-btn {
                    padding: 12px 24px;
                    border-radius: 8px;
                    font-size: 14px;
                    font-weight: bold;
                    cursor: pointer;
                    border: 2px solid #8B4513;
                    transition: all 0.2s ease;
                    font-family: 'Cinzel', 'Times New Roman', serif;
                }

                .medieval-btn-secondary {
                    background: rgba(245, 222, 179, 0.8);
                    color: #654321;
                }

                .medieval-btn-secondary:hover {
                    background: rgba(139, 69, 19, 0.1);
                    transform: translateY(-1px);
                }

                .medieval-btn-primary {
                    background: linear-gradient(135deg, #4169E1, #1E90FF);
                    color: white;
                    border-color: #1E90FF;
                }

                .medieval-btn-primary:hover {
                    background: linear-gradient(135deg, #1E90FF, #4169E1);
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(30, 144, 255, 0.3);
                }

                .medieval-btn-gold {
                    background: linear-gradient(135deg, #FFD700, #FFA500);
                    color: #654321;
                    border-color: #FFD700;
                    font-weight: bold;
                }

                .medieval-btn-gold:hover {
                    background: linear-gradient(135deg, #FFA500, #FFD700);
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(255, 215, 0, 0.4);
                }

                .medieval-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                    transform: none !important;
                }

                /* Mobile responsiveness */
                @media (max-width: 768px) {
                    .summoner-scroll {
                        width: 95%;
                        margin: 20px;
                    }

                    .scroll-content {
                        padding: 24px;
                    }

                    .knight-classes-grid {
                        grid-template-columns: 1fr;
                    }

                    .artifacts-grid {
                        grid-template-columns: 1fr;
                    }

                    .summoner-actions {
                        flex-direction: column-reverse;
                    }

                    .medieval-btn {
                        width: 100%;
                        text-align: center;
                    }

                    .progress-runes {
                        flex-wrap: wrap;
                        gap: 8px;
                    }

                    .progress-line {
                        width: 30px;
                    }

                    .patron-options {
                        gap: 8px;
                    }

                    .scroll-title {
                        font-size: 20px;
                    }
                }

                /* Scrollbar styling for medieval theme */
                .scroll-content::-webkit-scrollbar {
                    width: 8px;
                }

                .scroll-content::-webkit-scrollbar-track {
                    background: rgba(139, 69, 19, 0.1);
                    border-radius: 4px;
                }

                .scroll-content::-webkit-scrollbar-thumb {
                    background: linear-gradient(135deg, #8B4513, #D2691E);
                    border-radius: 4px;
                }

                .scroll-content::-webkit-scrollbar-thumb:hover {
                    background: linear-gradient(135deg, #D2691E, #8B4513);
                }
            `;

            document.head.appendChild(style);
        }
    }

    // ═══ GLOBAL INITIALIZATION ═══════════════════════════════════════════

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.KnightSummoner = new KnightSummoner();
        });
    } else {
        window.KnightSummoner = new KnightSummoner();
    }

})();