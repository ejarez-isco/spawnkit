/**
 * Agent Creation Wizard for SpawnKit Executive Theme - F004
 * Professional wizard interface for creating custom AI agents
 */
(function() {
    'use strict';

    // ═══ CONFIGURATION ═══════════════════════════════════════════════════

    const SKILL_CATALOG = [
        { id: '1password', name: '1Password', description: 'Secure password and secret management' },
        { id: 'apple-notes', name: 'Apple Notes', description: 'Manage notes and documentation' },
        { id: 'github', name: 'GitHub', description: 'Git operations and code management' },
        { id: 'coding-agent', name: 'Coding Agent', description: 'Advanced code development and review' },
        { id: 'weather', name: 'Weather', description: 'Weather forecasts and current conditions' },
        { id: 'web-search', name: 'Web Search', description: 'Internet search and research' },
        { id: 'summarize', name: 'Summarize', description: 'Content summarization and extraction' },
        { id: 'openai-whisper', name: 'Whisper', description: 'Speech-to-text transcription' },
        { id: 'openai-image-gen', name: 'Image Generation', description: 'AI image creation' }
    ];

    const ROLE_TEMPLATES = [
        { id: 'code-reviewer', name: 'Code Reviewer', emoji: '🔍', skills: ['github', 'coding-agent'], traits: ['precise', 'analytical'] },
        { id: 'researcher', name: 'Researcher', emoji: '📚', skills: ['web-search', 'summarize'], traits: ['thorough', 'analytical'] },
        { id: 'writer', name: 'Content Writer', emoji: '✍️', skills: ['web-search', 'apple-notes'], traits: ['creative', 'eloquent'] },
        { id: 'builder', name: 'Builder', emoji: '🛠️', skills: ['coding-agent', 'github'], traits: ['practical', 'efficient'] },
        { id: 'guardian', name: 'Security Guardian', emoji: '🛡️', skills: ['1password', 'github'], traits: ['security-focused', 'vigilant'] },
        { id: 'assistant', name: 'General Assistant', emoji: '🤖', skills: ['weather', 'web-search'], traits: ['helpful', 'versatile'] }
    ];

    const MODEL_OPTIONS = [
        { id: 'opus', name: 'Claude Opus', description: 'Most capable, slowest, highest cost', cost: 'High' },
        { id: 'sonnet', name: 'Claude Sonnet', description: 'Balanced performance and speed', cost: 'Medium' },
        { id: 'codex', name: 'Codex', description: 'Fast coding specialist', cost: 'Low' }
    ];

    // ═══ WIZARD STATE ═══════════════════════════════════════════════════

    class AgentCreationWizard {
        constructor() {
            this.currentStep = 1;
            this.totalSteps = 4;
            this.formData = {
                name: '',
                displayName: '',
                role: '',
                emoji: '🤖',
                model: 'sonnet',
                skills: [],
                traits: [],
                customInstructions: ''
            };
            this.createWizardHTML();
        }

        createWizardHTML() {
            // Check if wizard already exists
            if (document.getElementById('agentCreationWizard')) return;

            const wizardHTML = `
                <div id="agentCreationWizard" class="wizard-overlay" style="display: none;">
                    <div class="wizard-container">
                        <div class="wizard-header">
                            <h2>Create New Agent</h2>
                            <button class="wizard-close" onclick="window.AgentWizard.close()">&times;</button>
                        </div>
                        
                        <div class="wizard-progress">
                            <div class="progress-track">
                                <div class="progress-fill" id="wizardProgress"></div>
                            </div>
                            <div class="progress-text">
                                Step <span id="currentStep">1</span> of <span id="totalSteps">4</span>
                            </div>
                        </div>

                        <div class="wizard-content" id="wizardContent">
                            <!-- Steps will be rendered here -->
                        </div>

                        <div class="wizard-actions">
                            <button class="btn btn-secondary" id="prevBtn" onclick="window.AgentWizard.prevStep()">Previous</button>
                            <button class="btn btn-primary" id="nextBtn" onclick="window.AgentWizard.nextStep()">Next</button>
                            <button class="btn btn-success" id="createBtn" onclick="window.AgentWizard.createAgent()" style="display: none;">Create Agent</button>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', wizardHTML);
            this.injectStyles();
        }

        open() {
            this.currentStep = 1;
            this.formData = {
                name: '',
                displayName: '',
                role: '',
                emoji: '🤖',
                model: 'sonnet',
                skills: [],
                traits: [],
                customInstructions: ''
            };
            
            const wizard = document.getElementById('agentCreationWizard');
            wizard.style.display = 'flex';
            
            setTimeout(() => {
                wizard.classList.add('wizard-visible');
                this.renderStep();
            }, 10);
        }

        close() {
            const wizard = document.getElementById('agentCreationWizard');
            wizard.classList.remove('wizard-visible');
            
            setTimeout(() => {
                wizard.style.display = 'none';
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
            const content = document.getElementById('wizardContent');
            
            switch (this.currentStep) {
                case 1:
                    content.innerHTML = this.renderIdentityStep();
                    break;
                case 2:
                    content.innerHTML = this.renderRoleStep();
                    break;
                case 3:
                    content.innerHTML = this.renderSkillsStep();
                    break;
                case 4:
                    content.innerHTML = this.renderConfigStep();
                    break;
            }

            this.updateProgress();
            this.updateButtons();
            this.attachStepListeners();
        }

        renderIdentityStep() {
            return `
                <div class="wizard-step">
                    <h3>🎭 Agent Identity</h3>
                    <p>Give your agent a name and personality</p>

                    <div class="form-group">
                        <label for="agentDisplayName">Display Name</label>
                        <input 
                            type="text" 
                            id="agentDisplayName" 
                            placeholder="e.g., Sarah, Marcus, Luna"
                            value="${this.formData.displayName}"
                            maxlength="50"
                        >
                        <small>The human-friendly name for your agent</small>
                    </div>

                    <div class="form-group">
                        <label for="agentEmoji">Agent Emoji</label>
                        <div class="emoji-picker">
                            ${['🤖', '👩‍💻', '👨‍💻', '🔍', '📚', '✍️', '🛠️', '🛡️', '🎯', '💡', '🚀', '⚡']
                                .map(emoji => `
                                    <button type="button" class="emoji-option ${this.formData.emoji === emoji ? 'selected' : ''}" 
                                            data-emoji="${emoji}">${emoji}</button>
                                `).join('')}
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="agentName">System ID</label>
                        <input 
                            type="text" 
                            id="agentName" 
                            value="${this.formData.name}"
                            readonly
                            placeholder="auto-generated-from-display-name"
                        >
                        <small>Automatically generated system identifier</small>
                    </div>
                </div>
            `;
        }

        renderRoleStep() {
            return `
                <div class="wizard-step">
                    <h3>💼 Agent Role</h3>
                    <p>Choose your agent's primary function</p>

                    <div class="role-grid">
                        ${ROLE_TEMPLATES.map(role => `
                            <div class="role-card ${this.formData.role === role.id ? 'selected' : ''}" 
                                 data-role="${role.id}">
                                <div class="role-emoji">${role.emoji}</div>
                                <div class="role-name">${role.name}</div>
                                <div class="role-skills">
                                    ${role.skills.slice(0, 2).map(skill => `<span class="skill-tag">${skill}</span>`).join('')}
                                </div>
                            </div>
                        `).join('')}
                    </div>

                    <div class="form-group">
                        <label for="customRole">Custom Role (Optional)</label>
                        <input 
                            type="text" 
                            id="customRole" 
                            placeholder="e.g., Data Analyst, Project Manager"
                            value="${this.formData.customRole || ''}"
                        >
                    </div>
                </div>
            `;
        }

        renderSkillsStep() {
            return `
                <div class="wizard-step">
                    <h3>🛠️ Agent Skills</h3>
                    <p>Select tools and capabilities for your agent</p>

                    <div class="skills-section">
                        <div class="skills-grid">
                            ${SKILL_CATALOG.map(skill => `
                                <label class="skill-item ${this.formData.skills.includes(skill.id) ? 'selected' : ''}">
                                    <input 
                                        type="checkbox" 
                                        value="${skill.id}"
                                        ${this.formData.skills.includes(skill.id) ? 'checked' : ''}
                                    >
                                    <div class="skill-content">
                                        <div class="skill-name">${skill.name}</div>
                                        <div class="skill-description">${skill.description}</div>
                                    </div>
                                </label>
                            `).join('')}
                        </div>
                    </div>

                    <div class="skills-summary">
                        <strong>Selected:</strong> <span id="selectedSkillsCount">${this.formData.skills.length}</span> skills
                    </div>
                </div>
            `;
        }

        renderConfigStep() {
            const selectedRole = ROLE_TEMPLATES.find(r => r.id === this.formData.role);
            
            return `
                <div class="wizard-step">
                    <h3>⚙️ Configuration</h3>
                    <p>Final settings and review</p>

                    <div class="form-group">
                        <label for="agentModel">AI Model</label>
                        <div class="model-options">
                            ${MODEL_OPTIONS.map(model => `
                                <label class="model-option ${this.formData.model === model.id ? 'selected' : ''}">
                                    <input 
                                        type="radio" 
                                        name="model" 
                                        value="${model.id}"
                                        ${this.formData.model === model.id ? 'checked' : ''}
                                    >
                                    <div class="model-content">
                                        <div class="model-name">${model.name}</div>
                                        <div class="model-description">${model.description}</div>
                                        <div class="model-cost">Cost: ${model.cost}</div>
                                    </div>
                                </label>
                            `).join('')}
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="customInstructions">Special Instructions (Optional)</label>
                        <textarea 
                            id="customInstructions" 
                            rows="3"
                            placeholder="Any specific behaviors or constraints for this agent..."
                            maxlength="500"
                        >${this.formData.customInstructions}</textarea>
                    </div>

                    <div class="agent-preview">
                        <h4>Agent Preview</h4>
                        <div class="preview-card">
                            <div class="preview-avatar">${this.formData.emoji}</div>
                            <div class="preview-info">
                                <div class="preview-name">${this.formData.displayName || 'Agent Name'}</div>
                                <div class="preview-role">${selectedRole?.name || this.formData.customRole || 'Role'}</div>
                                <div class="preview-model">${MODEL_OPTIONS.find(m => m.id === this.formData.model)?.name}</div>
                                <div class="preview-skills">${this.formData.skills.length} skills configured</div>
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
                    this.attachRoleListeners();
                    break;
                case 3:
                    this.attachSkillsListeners();
                    break;
                case 4:
                    this.attachConfigListeners();
                    break;
            }
        }

        attachIdentityListeners() {
            const nameInput = document.getElementById('agentDisplayName');
            const systemIdInput = document.getElementById('agentName');
            const emojiOptions = document.querySelectorAll('.emoji-option');

            nameInput.addEventListener('input', (e) => {
                this.formData.displayName = e.target.value;
                // Generate system ID from display name
                this.formData.name = e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9\s]/g, '')
                    .replace(/\s+/g, '-')
                    .replace(/-+/g, '-')
                    .replace(/^-|-$/g, '');
                systemIdInput.value = this.formData.name;
            });

            emojiOptions.forEach(option => {
                option.addEventListener('click', (e) => {
                    emojiOptions.forEach(opt => opt.classList.remove('selected'));
                    option.classList.add('selected');
                    this.formData.emoji = option.dataset.emoji;
                });
            });
        }

        attachRoleListeners() {
            const roleCards = document.querySelectorAll('.role-card');
            const customRole = document.getElementById('customRole');

            roleCards.forEach(card => {
                card.addEventListener('click', () => {
                    roleCards.forEach(c => c.classList.remove('selected'));
                    card.classList.add('selected');
                    
                    const roleId = card.dataset.role;
                    const role = ROLE_TEMPLATES.find(r => r.id === roleId);
                    
                    this.formData.role = roleId;
                    this.formData.customRole = '';
                    customRole.value = '';
                    
                    // Auto-select role skills
                    if (role) {
                        this.formData.skills = [...role.skills];
                        this.formData.traits = [...role.traits];
                    }
                });
            });

            customRole.addEventListener('input', (e) => {
                this.formData.customRole = e.target.value;
                if (e.target.value) {
                    roleCards.forEach(c => c.classList.remove('selected'));
                    this.formData.role = '';
                }
            });
        }

        attachSkillsListeners() {
            const skillCheckboxes = document.querySelectorAll('.skill-item input[type="checkbox"]');
            const skillsCountEl = document.getElementById('selectedSkillsCount');

            skillCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', (e) => {
                    const skillId = e.target.value;
                    const skillItem = e.target.closest('.skill-item');
                    
                    if (e.target.checked) {
                        this.formData.skills.push(skillId);
                        skillItem.classList.add('selected');
                    } else {
                        this.formData.skills = this.formData.skills.filter(s => s !== skillId);
                        skillItem.classList.remove('selected');
                    }
                    
                    skillsCountEl.textContent = this.formData.skills.length;
                });
            });
        }

        attachConfigListeners() {
            const modelOptions = document.querySelectorAll('input[name="model"]');
            const customInstructions = document.getElementById('customInstructions');

            modelOptions.forEach(option => {
                option.addEventListener('change', (e) => {
                    this.formData.model = e.target.value;
                    // Update visual selection
                    document.querySelectorAll('.model-option').forEach(opt => {
                        opt.classList.toggle('selected', opt.querySelector('input').checked);
                    });
                });
            });

            customInstructions.addEventListener('input', (e) => {
                this.formData.customInstructions = e.target.value;
            });
        }

        validateCurrentStep() {
            switch (this.currentStep) {
                case 1:
                    if (!this.formData.displayName.trim()) {
                        this.showError('Please enter an agent name');
                        return false;
                    }
                    break;
                case 2:
                    if (!this.formData.role && !this.formData.customRole) {
                        this.showError('Please select a role or enter a custom role');
                        return false;
                    }
                    break;
            }
            return true;
        }

        showError(message) {
            if (window.SpawnKitNotifications) {
                window.SpawnKitNotifications.error('Validation Error', message);
            } else {
                alert(message);
            }
        }

        updateProgress() {
            const progress = (this.currentStep / this.totalSteps) * 100;
            document.getElementById('wizardProgress').style.width = progress + '%';
            document.getElementById('currentStep').textContent = this.currentStep;
        }

        updateButtons() {
            const prevBtn = document.getElementById('prevBtn');
            const nextBtn = document.getElementById('nextBtn');
            const createBtn = document.getElementById('createBtn');

            prevBtn.style.display = this.currentStep === 1 ? 'none' : 'inline-block';
            
            if (this.currentStep === this.totalSteps) {
                nextBtn.style.display = 'none';
                createBtn.style.display = 'inline-block';
            } else {
                nextBtn.style.display = 'inline-block';
                createBtn.style.display = 'none';
            }
        }

        async createAgent() {
            const createBtn = document.getElementById('createBtn');
            const originalText = createBtn.textContent;
            
            createBtn.disabled = true;
            createBtn.textContent = 'Creating...';

            try {
                const agentData = {
                    name: this.formData.name,
                    displayName: this.formData.displayName,
                    role: this.formData.customRole || ROLE_TEMPLATES.find(r => r.id === this.formData.role)?.name,
                    emoji: this.formData.emoji,
                    model: this.formData.model,
                    skills: this.formData.skills,
                    traits: this.formData.traits,
                    customInstructions: this.formData.customInstructions,
                    theme: 'executive'
                };

                console.log('[AgentWizard] Creating agent:', agentData);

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
                            'Agent Created', 
                            `${this.formData.displayName} is ready for action!`
                        );
                    }

                    // Store agent locally for immediate UI update
                    const createdAgents = JSON.parse(localStorage.getItem('spawnkit-created-agents') || '[]');
                    createdAgents.push({
                        id: result.agentId,
                        name: agentData.displayName,
                        role: agentData.role,
                        emoji: agentData.emoji,
                        createdAt: new Date().toISOString()
                    });
                    localStorage.setItem('spawnkit-created-agents', JSON.stringify(createdAgents));

                    // Trigger UI refresh if mission desk is available
                    if (window.MissionDesk && typeof window.MissionDesk.refresh === 'function') {
                        window.MissionDesk.refresh();
                    }

                    this.close();
                } else {
                    throw new Error(result.error || 'Failed to create agent');
                }
            } catch (error) {
                console.error('[AgentWizard] Creation failed:', error);
                
                if (window.SpawnKitNotifications) {
                    window.SpawnKitNotifications.error(
                        'Creation Failed', 
                        error.message || 'Could not create agent'
                    );
                } else {
                    alert('Failed to create agent: ' + error.message);
                }
            } finally {
                createBtn.disabled = false;
                createBtn.textContent = originalText;
            }
        }

        injectStyles() {
            if (document.getElementById('agent-wizard-styles')) return;

            const style = document.createElement('style');
            style.id = 'agent-wizard-styles';
            style.textContent = `
                .wizard-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.6);
                    backdrop-filter: blur(8px);
                    z-index: 10000;
                    align-items: center;
                    justify-content: center;
                    opacity: 0;
                    transition: opacity 0.3s ease;
                }

                .wizard-overlay.wizard-visible {
                    opacity: 1;
                }

                .wizard-container {
                    background: white;
                    border-radius: 16px;
                    width: 90%;
                    max-width: 600px;
                    max-height: 90vh;
                    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
                    overflow: hidden;
                    transform: translateY(20px);
                    transition: transform 0.3s ease;
                }

                .wizard-visible .wizard-container {
                    transform: translateY(0);
                }

                .wizard-header {
                    padding: 24px 32px 16px;
                    border-bottom: 1px solid #e5e5e7;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .wizard-header h2 {
                    margin: 0;
                    font-size: 24px;
                    font-weight: 600;
                    color: #1d1d1f;
                }

                .wizard-close {
                    background: none;
                    border: none;
                    font-size: 24px;
                    color: #86868b;
                    cursor: pointer;
                    padding: 4px 8px;
                    border-radius: 6px;
                    transition: all 0.2s ease;
                }

                .wizard-close:hover {
                    background: #f5f5f7;
                    color: #1d1d1f;
                }

                .wizard-progress {
                    padding: 16px 32px;
                    border-bottom: 1px solid #e5e5e7;
                }

                .progress-track {
                    height: 4px;
                    background: #e5e5e7;
                    border-radius: 2px;
                    overflow: hidden;
                }

                .progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #007AFF, #5856D6);
                    border-radius: 2px;
                    transition: width 0.3s ease;
                    width: 25%;
                }

                .progress-text {
                    margin-top: 8px;
                    font-size: 14px;
                    color: #86868b;
                    text-align: center;
                }

                .wizard-content {
                    padding: 32px;
                    max-height: 60vh;
                    overflow-y: auto;
                }

                .wizard-step h3 {
                    margin: 0 0 8px 0;
                    font-size: 20px;
                    font-weight: 600;
                    color: #1d1d1f;
                }

                .wizard-step p {
                    margin: 0 0 24px 0;
                    color: #86868b;
                }

                .form-group {
                    margin-bottom: 24px;
                }

                .form-group label {
                    display: block;
                    font-weight: 600;
                    color: #1d1d1f;
                    margin-bottom: 8px;
                }

                .form-group input[type="text"],
                .form-group textarea {
                    width: 100%;
                    padding: 12px 16px;
                    border: 1px solid #d2d2d7;
                    border-radius: 8px;
                    font-size: 14px;
                    transition: border-color 0.2s ease;
                    box-sizing: border-box;
                }

                .form-group input[type="text"]:focus,
                .form-group textarea:focus {
                    outline: none;
                    border-color: #007AFF;
                    box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.1);
                }

                .form-group small {
                    display: block;
                    margin-top: 4px;
                    font-size: 12px;
                    color: #86868b;
                }

                .emoji-picker {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                }

                .emoji-option {
                    width: 44px;
                    height: 44px;
                    border: 1px solid #d2d2d7;
                    border-radius: 8px;
                    background: white;
                    font-size: 20px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .emoji-option:hover {
                    border-color: #007AFF;
                    transform: scale(1.05);
                }

                .emoji-option.selected {
                    border-color: #007AFF;
                    background: rgba(0, 122, 255, 0.1);
                }

                .role-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .role-card {
                    padding: 20px;
                    border: 1px solid #d2d2d7;
                    border-radius: 12px;
                    text-align: center;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    background: white;
                }

                .role-card:hover {
                    border-color: #007AFF;
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
                }

                .role-card.selected {
                    border-color: #007AFF;
                    background: rgba(0, 122, 255, 0.05);
                }

                .role-emoji {
                    font-size: 32px;
                    margin-bottom: 8px;
                }

                .role-name {
                    font-weight: 600;
                    color: #1d1d1f;
                    margin-bottom: 8px;
                }

                .role-skills {
                    display: flex;
                    gap: 4px;
                    justify-content: center;
                    flex-wrap: wrap;
                }

                .skill-tag {
                    font-size: 10px;
                    background: #f5f5f7;
                    color: #86868b;
                    padding: 2px 6px;
                    border-radius: 4px;
                }

                .skills-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
                    gap: 12px;
                    margin-bottom: 16px;
                }

                .skill-item {
                    display: flex;
                    align-items: flex-start;
                    padding: 16px;
                    border: 1px solid #d2d2d7;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    background: white;
                }

                .skill-item:hover {
                    border-color: #007AFF;
                }

                .skill-item.selected {
                    border-color: #007AFF;
                    background: rgba(0, 122, 255, 0.05);
                }

                .skill-item input[type="checkbox"] {
                    margin-right: 12px;
                    margin-top: 2px;
                }

                .skill-content {
                    flex: 1;
                }

                .skill-name {
                    font-weight: 600;
                    color: #1d1d1f;
                    margin-bottom: 4px;
                }

                .skill-description {
                    font-size: 13px;
                    color: #86868b;
                }

                .skills-summary {
                    padding: 12px 16px;
                    background: #f5f5f7;
                    border-radius: 8px;
                    font-size: 14px;
                    color: #1d1d1f;
                }

                .model-options {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .model-option {
                    display: flex;
                    align-items: flex-start;
                    padding: 16px;
                    border: 1px solid #d2d2d7;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    background: white;
                }

                .model-option:hover {
                    border-color: #007AFF;
                }

                .model-option.selected {
                    border-color: #007AFF;
                    background: rgba(0, 122, 255, 0.05);
                }

                .model-option input[type="radio"] {
                    margin-right: 12px;
                    margin-top: 2px;
                }

                .model-content {
                    flex: 1;
                }

                .model-name {
                    font-weight: 600;
                    color: #1d1d1f;
                    margin-bottom: 4px;
                }

                .model-description {
                    font-size: 13px;
                    color: #86868b;
                    margin-bottom: 4px;
                }

                .model-cost {
                    font-size: 12px;
                    font-weight: 600;
                    color: #007AFF;
                }

                .agent-preview {
                    margin-top: 24px;
                    padding: 20px;
                    background: #f5f5f7;
                    border-radius: 12px;
                }

                .agent-preview h4 {
                    margin: 0 0 16px 0;
                    font-size: 16px;
                    font-weight: 600;
                    color: #1d1d1f;
                }

                .preview-card {
                    display: flex;
                    align-items: center;
                    padding: 16px;
                    background: white;
                    border-radius: 8px;
                }

                .preview-avatar {
                    width: 48px;
                    height: 48px;
                    font-size: 24px;
                    border-radius: 12px;
                    background: rgba(0, 122, 255, 0.1);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-right: 16px;
                }

                .preview-info {
                    flex: 1;
                }

                .preview-name {
                    font-weight: 600;
                    color: #1d1d1f;
                    margin-bottom: 4px;
                }

                .preview-role,
                .preview-model,
                .preview-skills {
                    font-size: 13px;
                    color: #86868b;
                    margin-bottom: 2px;
                }

                .wizard-actions {
                    padding: 24px 32px;
                    border-top: 1px solid #e5e5e7;
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                }

                .btn {
                    padding: 12px 24px;
                    border-radius: 8px;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    border: none;
                    transition: all 0.2s ease;
                }

                .btn-secondary {
                    background: #f5f5f7;
                    color: #1d1d1f;
                }

                .btn-secondary:hover {
                    background: #e5e5e7;
                }

                .btn-primary {
                    background: #007AFF;
                    color: white;
                }

                .btn-primary:hover {
                    background: #0056CC;
                }

                .btn-success {
                    background: #30D158;
                    color: white;
                }

                .btn-success:hover {
                    background: #28A745;
                }

                .btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* Mobile responsiveness */
                @media (max-width: 768px) {
                    .wizard-container {
                        width: 95%;
                        margin: 20px;
                    }

                    .wizard-content {
                        padding: 24px;
                    }

                    .role-grid {
                        grid-template-columns: 1fr;
                    }

                    .skills-grid {
                        grid-template-columns: 1fr;
                    }

                    .wizard-actions {
                        flex-direction: column-reverse;
                    }

                    .btn {
                        width: 100%;
                    }
                }
            `;

            document.head.appendChild(style);
        }
    }

    // ═══ GLOBAL INITIALIZATION ═══════════════════════════════════════════

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.AgentWizard = new AgentCreationWizard();
        });
    } else {
        window.AgentWizard = new AgentCreationWizard();
    }

})();