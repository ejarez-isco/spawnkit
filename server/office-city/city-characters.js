(function() {
    'use strict';

    // Agent definitions with role-specific colors and accessories
    var CITY_AGENTS = {
        sycopa:   { name: 'Sycopa',   title: 'CEO',     bodyColor: 0x1e293b, accentColor: 0xfbbf24 },
        forge:    { name: 'Forge',    title: 'CTO',     bodyColor: 0x1e3a5f, accentColor: 0x3b82f6 },
        hunter:   { name: 'Hunter',   title: 'CRO',     bodyColor: 0x14532d, accentColor: 0x22c55e },
        echo:     { name: 'Echo',     title: 'CMO',     bodyColor: 0x4a1942, accentColor: 0xec4899 },
        atlas:    { name: 'Atlas',    title: 'COO',     bodyColor: 0x164e63, accentColor: 0x06b6d4 },
        sentinel: { name: 'Sentinel', title: 'Auditor', bodyColor: 0x2e1065, accentColor: 0x7c3aed }
    };

    // Default zone positions fallback (must match city-world.js ZONE_POSITIONS)
    var DEFAULT_ZONE_POSITIONS = {
        hq:       { x: 0,   z: 0  },
        studio:   { x: 15,  z: 10 },
        lab:      { x: -15, z: 10 },
        comms:    { x: 10,  z: -15 },
        security: { x: -10, z: -15 },
        lounge:   { x: 0,   z: 20 },
        hub:      { x: -8,  z: 18 },
        street:   { x: 5,   z: 15 },
        parking:  { x: 12,  z: -5 }
    };

    // Zone assignments for each agent
    var AGENT_ZONES = {
        sycopa: 'hq',
        forge: 'studio',
        hunter: 'street',
        echo: 'comms',
        atlas: 'lab',
        sentinel: 'security'
    };

    /**
     * Creates a procedural low-poly character for the given agent
     * @param {string} agentId - The agent identifier (sycopa, forge, etc.)
     * @returns {THREE.Group} The complete character group
     */
    function createCharacter(agentId) {
        if (!window.THREE) {
            console.error('[CityCharacters] THREE.js not available');
            return null;
        }

        var agentData = CITY_AGENTS[agentId];
        if (!agentData) {
            console.error('[CityCharacters] Unknown agent:', agentId);
            return null;
        }

        var character = new window.THREE.Group();
        character.name = 'character-' + agentId;

        // Create materials
        var bodyMaterial = new window.THREE.MeshStandardMaterial({ color: agentData.bodyColor });
        var accentMaterial = new window.THREE.MeshStandardMaterial({ color: agentData.accentColor });
        var skinMaterial = new window.THREE.MeshStandardMaterial({ color: 0xf4a460 });

        // Body - tapered cylinder (torso)
        var bodyGeometry = new window.THREE.CylinderGeometry(0.3, 0.25, 1.0, 8);
        var body = new window.THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.set(0, 0.5, 0);
        body.castShadow = true;
        character.add(body);

        // Head - sphere on top of body
        var headGeometry = new window.THREE.SphereGeometry(0.25, 8, 6);
        var head = new window.THREE.Mesh(headGeometry, skinMaterial);
        head.position.set(0, 1.25, 0);
        head.castShadow = true;
        character.add(head);

        // Arms - two thin cylinders on sides
        var armGeometry = new window.THREE.CylinderGeometry(0.07, 0.07, 0.6, 6);
        
        var leftArm = new window.THREE.Mesh(armGeometry, skinMaterial);
        leftArm.position.set(-0.4, 0.7, 0);
        leftArm.rotation.z = Math.PI * 0.15;
        leftArm.castShadow = true;
        character.add(leftArm);

        var rightArm = new window.THREE.Mesh(armGeometry, skinMaterial);
        rightArm.position.set(0.4, 0.7, 0);
        rightArm.rotation.z = -Math.PI * 0.15;
        rightArm.castShadow = true;
        character.add(rightArm);

        // Legs - two thin cylinders at bottom
        var legGeometry = new window.THREE.CylinderGeometry(0.08, 0.08, 0.5, 6);
        
        var leftLeg = new window.THREE.Mesh(legGeometry, bodyMaterial);
        leftLeg.position.set(-0.15, -0.25, 0);
        leftLeg.castShadow = true;
        character.add(leftLeg);

        var rightLeg = new window.THREE.Mesh(legGeometry, bodyMaterial);
        rightLeg.position.set(0.15, -0.25, 0);
        rightLeg.castShadow = true;
        character.add(rightLeg);

        // Add role-specific accessories
        createAccessory(character, agentId, accentMaterial);

        // Store agent data for reference
        character.userData.agentId = agentId;
        character.userData.agentData = agentData;

        return character;
    }

    /**
     * Creates role-specific accessories for each agent type
     * @param {THREE.Group} character - The character group to add accessory to
     * @param {string} agentId - The agent identifier
     * @param {THREE.Material} accentMaterial - Material using the agent's accent color
     */
    function createAccessory(character, agentId, accentMaterial) {
        var accessory;

        switch (agentId) {
            case 'sycopa': // CEO - Top hat
                var hatGeometry = new window.THREE.CylinderGeometry(0.25, 0.25, 0.1, 8);
                accessory = new window.THREE.Mesh(hatGeometry, accentMaterial);
                accessory.position.set(0, 1.55, 0);
                break;

            case 'forge': // CTO - Gear-like torus
                var gearGeometry = new window.THREE.TorusGeometry(0.15, 0.05, 8, 6);
                accessory = new window.THREE.Mesh(gearGeometry, accentMaterial);
                accessory.position.set(0, 1.45, 0);
                accessory.rotation.x = Math.PI * 0.5;
                break;

            case 'hunter': // CRO - Pointed cone hat
                var coneGeometry = new window.THREE.ConeGeometry(0.15, 0.3, 8);
                accessory = new window.THREE.Mesh(coneGeometry, accentMaterial);
                accessory.position.set(0, 1.65, 0);
                break;

            case 'echo': // CMO - Antenna
                var antennaGeometry = new window.THREE.CylinderGeometry(0.02, 0.02, 0.4, 6);
                accessory = new window.THREE.Mesh(antennaGeometry, accentMaterial);
                accessory.position.set(0, 1.65, 0);
                break;

            case 'atlas': // COO - Glasses (two small torus)
                var glassGroup = new window.THREE.Group();
                var lensGeometry = new window.THREE.TorusGeometry(0.08, 0.02, 4, 6);
                
                var leftLens = new window.THREE.Mesh(lensGeometry, accentMaterial);
                leftLens.position.set(-0.1, 0, 0.22);
                glassGroup.add(leftLens);
                
                var rightLens = new window.THREE.Mesh(lensGeometry, accentMaterial);
                rightLens.position.set(0.1, 0, 0.22);
                glassGroup.add(rightLens);
                
                glassGroup.position.set(0, 1.25, 0);
                accessory = glassGroup;
                break;

            case 'sentinel': // Auditor - Shield on arm
                var shieldGeometry = new window.THREE.CircleGeometry(0.12, 8);
                accessory = new window.THREE.Mesh(shieldGeometry, accentMaterial);
                accessory.position.set(-0.4, 0.7, 0.1);
                accessory.rotation.y = Math.PI * 0.5;
                break;

            default:
                return;
        }

        if (accessory) {
            accessory.castShadow = true;
            character.add(accessory);
        }
    }

    /**
     * Creates a floating HTML label above a character
     * @param {string} agentId - The agent identifier
     * @param {string} name - Agent's name
     * @param {string} title - Agent's title/role
     * @returns {HTMLDivElement} The label element
     */
    function createFloatingLabel(agentId, name, title) {
        var label = document.createElement('div');
        label.className = 'city-label';
        label.id = 'label-' + agentId;
        label.innerHTML = '<strong>' + name + '</strong><br><span style="opacity: 0.8;">' + title + '</span>';
        
        // Apply styles directly
        label.style.position = 'absolute';
        label.style.pointerEvents = 'none';
        label.style.fontFamily = "'Inter', sans-serif";
        label.style.fontSize = '11px';
        label.style.background = 'rgba(15, 23, 42, 0.85)';
        label.style.color = '#f1f5f9';
        label.style.padding = '3px 8px';
        label.style.borderRadius = '6px';
        label.style.border = '1px solid rgba(148, 163, 184, 0.2)';
        label.style.whiteSpace = 'nowrap';
        label.style.transform = 'translate(-50%, -100%)';
        label.style.zIndex = '1000';
        label.style.visibility = 'hidden'; // Hidden until position is calculated

        document.body.appendChild(label);
        return label;
    }

    /**
     * Creates a canvas-based emoji sprite
     * @param {string} emoji - The emoji character to render
     * @returns {THREE.Sprite} The emoji sprite
     */
    function createEmojiSprite(emoji) {
        if (!window.THREE) return null;

        var canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        var context = canvas.getContext('2d');

        // Clear canvas
        context.clearRect(0, 0, canvas.width, canvas.height);

        // Draw emoji
        context.font = '48px serif';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(emoji, canvas.width / 2, canvas.height / 2);

        // Create texture and sprite
        var texture = new window.THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        
        var spriteMaterial = new window.THREE.SpriteMaterial({ map: texture });
        var sprite = new window.THREE.Sprite(spriteMaterial);
        sprite.scale.set(0.5, 0.5, 1);
        sprite.position.set(0, 0.8, 0);

        return sprite;
    }

    /**
     * Spawns all agents at their designated zone positions
     */
    function spawnAllAgents() {
        if (!window.cityApp || !window.cityApp.scene) {
            console.error('[CityCharacters] cityApp.scene not available');
            return;
        }

        if (!window.cityApp.agents) {
            window.cityApp.agents = new Map();
        }

        // Get zone positions from CityWorld or use defaults
        var zonePositions = (window.CityWorld && window.CityWorld.ZONE_POSITIONS) 
            ? window.CityWorld.ZONE_POSITIONS 
            : DEFAULT_ZONE_POSITIONS;

        // Create each agent
        Object.keys(CITY_AGENTS).forEach(function(agentId) {
            var agentData = CITY_AGENTS[agentId];
            var zone = AGENT_ZONES[agentId] || 'hq';
            var position = zonePositions[zone] || zonePositions.hq || { x: 0, y: 0, z: 0 };

            // Create character group
            var characterGroup = createCharacter(agentId);
            if (!characterGroup) return;

            // Position the character (Y is always 0 — ground level)
            characterGroup.position.set(position.x || 0, 0, position.z || 0);

            // Create floating label
            var label = createFloatingLabel(agentId, agentData.name, agentData.title);

            // Add idle animation
            addIdleAnimation(characterGroup);

            // Add to scene
            window.cityApp.scene.add(characterGroup);

            // Store in agents map
            window.cityApp.agents.set(agentId, {
                group: characterGroup,
                label: label,
                zone: zone,
                action: 'idle',
                emoji: null
            });

            console.log('🏙️ [CityCharacters] Spawned', agentData.name, 'at', zone);
        });

        console.log('🏙️ [CityCharacters] All agents spawned:', window.cityApp.agents.size);
    }

    /**
     * Updates floating label positions based on 3D character positions
     * Called each frame from the animation loop
     */
    function updateLabelPositions() {
        if (!window.cityApp || !window.cityApp.camera || !window.cityApp.renderer) return;

        var camera = window.cityApp.camera;
        var renderer = window.cityApp.renderer;
        var canvas = renderer.domElement;

        window.cityApp.agents.forEach(function(agentState, agentId) {
            var character = agentState.group;
            var label = agentState.label;

            if (!character || !label) return;

            // Get world position of character's head
            var worldPosition = new window.THREE.Vector3();
            character.getWorldPosition(worldPosition);
            worldPosition.y += 2; // Offset above character's head

            // Project to screen coordinates
            var screenPosition = worldPosition.clone();
            screenPosition.project(camera);

            // Convert to pixel coordinates
            var widthHalf = canvas.clientWidth / 2;
            var heightHalf = canvas.clientHeight / 2;

            var x = (screenPosition.x * widthHalf) + widthHalf;
            var y = -(screenPosition.y * heightHalf) + heightHalf;

            // Check if character is in front of camera
            var isVisible = screenPosition.z < 1 && 
                           x >= -100 && x <= canvas.clientWidth + 100 &&
                           y >= -50 && y <= canvas.clientHeight + 50;

            if (isVisible) {
                label.style.left = x + 'px';
                label.style.top = y + 'px';
                label.style.visibility = 'visible';
            } else {
                label.style.visibility = 'hidden';
            }
        });
    }

    /**
     * Adds subtle bobbing idle animation to a character
     * @param {THREE.Group} group - The character group to animate
     */
    function addIdleAnimation(group) {
        if (!group) return;

        var originalY = group.position.y;
        var startTime = Date.now() + Math.random() * 2000; // Random phase offset

        group.userData.idleAnimation = function() {
            var elapsed = (Date.now() - startTime) * 0.001;
            var bobOffset = Math.sin(elapsed * 1.5) * 0.02; // Gentle sine wave
            group.position.y = originalY + bobOffset;
        };
    }

    // Expose public API
    window.CityCharacters = {
        spawn: spawnAllAgents,
        createCharacter: createCharacter,
        updateLabels: updateLabelPositions,
        CITY_AGENTS: CITY_AGENTS
    };

    console.log('🏙️ [CityCharacters] Module loaded');

})();