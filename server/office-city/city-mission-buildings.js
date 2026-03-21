/**
 * Office City Mission Buildings — Dynamic 3D buildings for active missions
 * 
 * Creates visual 3D buildings in the city construction district for each mission.
 * Buildings appear with construction animations, update progress visually,
 * and celebrate completion with particle effects.
 */
(function() {
    'use strict';

    // Configuration
    var CONSTRUCTION_DISTRICT = {
        startX: 5, endX: 25,    // x range: 5-25
        startZ: 20, endZ: 35   // z range: 20-35 (northeast quadrant)
    };
    var GRID_SPACING = 3;      // spacing between buildings
    var POLLING_INTERVAL = 10000;  // 10 seconds
    var BUILD_ANIMATION_DURATION = 1000; // 1 second rise animation

    // Building size based on task count
    var BUILDING_SIZES = {
        small:  { width: 3, height: 3, depth: 3, taskMax: 3 },
        medium: { width: 4, height: 5, depth: 3.5, taskMax: 7 },
        large:  { width: 5, height: 7, depth: 4, taskMax: Infinity }
    };

    // Status colors
    var STATUS_COLORS = {
        active: 0x3b82f6,      // blue
        pending: 0x64748b,     // gray
        completed: 0x22c55e,   // green
        failed: 0xef4444       // red
    };

    // Global registry
    var missionBuildings = new Map(); // missionId → { group, label, mission, position }
    var usedPositions = new Set();
    var pollingActive = false;
    var pollingTimer = null;
    
    /**
     * Get building size based on task count
     */
    function getBuildingSize(taskCount) {
        if (taskCount <= BUILDING_SIZES.small.taskMax) return BUILDING_SIZES.small;
        if (taskCount <= BUILDING_SIZES.medium.taskMax) return BUILDING_SIZES.medium;
        return BUILDING_SIZES.large;
    }

    /**
     * Get mission progress percentage
     */
    function getMissionProgress(mission) {
        if (!mission.tasks || mission.tasks.length === 0) return 0;
        var completedTasks = mission.tasks.filter(function(task) {
            return task.status === 'completed' || task.status === 'done';
        }).length;
        return (completedTasks / mission.tasks.length) * 100;
    }

    /**
     * Generate unique position in construction district
     */
    function generatePosition() {
        var maxAttempts = 100;
        var attempt = 0;
        
        while (attempt < maxAttempts) {
            var x = CONSTRUCTION_DISTRICT.startX + 
                    (Math.floor(Math.random() * 
                    ((CONSTRUCTION_DISTRICT.endX - CONSTRUCTION_DISTRICT.startX) / GRID_SPACING)) * GRID_SPACING);
            var z = CONSTRUCTION_DISTRICT.startZ + 
                    (Math.floor(Math.random() * 
                    ((CONSTRUCTION_DISTRICT.endZ - CONSTRUCTION_DISTRICT.startZ) / GRID_SPACING)) * GRID_SPACING);
            
            var posKey = x + ',' + z;
            if (!usedPositions.has(posKey)) {
                usedPositions.add(posKey);
                return { x: x, z: z };
            }
            attempt++;
        }
        
        // Fallback: sequential placement
        console.warn('[CityMissionBuildings] No free position found, using fallback');
        var fallbackX = CONSTRUCTION_DISTRICT.startX;
        var fallbackZ = CONSTRUCTION_DISTRICT.startZ;
        var fallbackKey = fallbackX + ',' + fallbackZ;
        usedPositions.add(fallbackKey);
        return { x: fallbackX, z: fallbackZ };
    }

    /**
     * Create construction scaffolding wireframe
     */
    function createConstructionScaffolding(building, size) {
        if (!window.THREE) return null;
        
        var scaffoldGeometry = new window.THREE.BoxGeometry(
            size.width + 0.5, 
            size.height + 0.5, 
            size.depth + 0.5
        );
        var scaffoldMaterial = new window.THREE.MeshBasicMaterial({ 
            color: 0xffa500, 
            wireframe: true, 
            transparent: true, 
            opacity: 0.6 
        });
        
        var scaffold = new window.THREE.Mesh(scaffoldGeometry, scaffoldMaterial);
        scaffold.position.y = size.height / 2;
        scaffold.name = 'scaffolding';
        
        return scaffold;
    }

    /**
     * Create progress bar on building face
     */
    function createProgressBar(building, progress, size) {
        if (!window.THREE) return null;
        
        // Remove existing progress bar
        var existing = building.getObjectByName('progressBar');
        if (existing) {
            building.remove(existing);
        }
        
        var progressWidth = (size.width * 0.8) * (progress / 100);
        var barGeometry = new window.THREE.BoxGeometry(progressWidth, 0.3, 0.02);
        var barMaterial = new window.THREE.MeshBasicMaterial({ 
            color: progress < 100 ? 0xffa500 : 0x22c55e,
            emissive: progress < 100 ? 0x442200 : 0x004400
        });
        
        var progressBar = new window.THREE.Mesh(barGeometry, barMaterial);
        progressBar.position.set(
            -(size.width * 0.4) + (progressWidth / 2), 
            size.height * 0.7, 
            size.depth / 2 + 0.01
        );
        progressBar.name = 'progressBar';
        
        return progressBar;
    }

    /**
     * Create windows on building faces
     */
    function createWindows(building, size) {
        if (!window.THREE) return;
        
        var windowMaterial = new window.THREE.MeshBasicMaterial({ 
            color: 0x87ceeb,
            emissive: 0x001122,
            transparent: true,
            opacity: 0.8
        });
        
        var windowsPerFace = Math.floor(size.height / 1.5);
        var windowWidth = 0.6;
        var windowHeight = 0.4;
        
        // Front and back faces
        for (var i = 0; i < windowsPerFace; i++) {
            var y = (i + 1) * (size.height / (windowsPerFace + 1));
            
            // Front face
            var frontWindow = new window.THREE.Mesh(
                new window.THREE.BoxGeometry(windowWidth, windowHeight, 0.02),
                windowMaterial
            );
            frontWindow.position.set(0, y, size.depth / 2 + 0.01);
            building.add(frontWindow);
            
            // Back face
            var backWindow = new window.THREE.Mesh(
                new window.THREE.BoxGeometry(windowWidth, windowHeight, 0.02),
                windowMaterial
            );
            backWindow.position.set(0, y, -size.depth / 2 - 0.01);
            building.add(backWindow);
        }
    }

    /**
     * Create mission icon sprite above building
     */
    function createMissionIcon(mission, size) {
        if (!window.THREE) return null;
        
        var canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        var ctx = canvas.getContext('2d');
        
        // Create circular background
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(32, 32, 30, 0, Math.PI * 2);
        ctx.fill();
        
        // Add icon
        ctx.fillStyle = '#333333';
        ctx.font = '32px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(mission.icon || '🎯', 32, 32);
        
        var texture = new window.THREE.CanvasTexture(canvas);
        var spriteMaterial = new window.THREE.SpriteMaterial({ map: texture });
        var sprite = new window.THREE.Sprite(spriteMaterial);
        sprite.position.set(0, size.height + 1, 0);
        sprite.scale.set(2, 2, 1);
        sprite.name = 'missionIcon';
        
        return sprite;
    }

    /**
     * Create floating mission label
     */
    function createMissionLabel(mission, position, size) {
        var label = document.createElement('div');
        label.className = 'mission-building-label';
        label.textContent = mission.name || 'Mission';
        label.style.cssText = [
            'position: absolute',
            'background: rgba(0, 0, 0, 0.8)',
            'color: white',
            'padding: 4px 8px',
            'border-radius: 4px',
            'font-family: "Segoe UI", sans-serif',
            'font-size: 11px',
            'font-weight: 500',
            'white-space: nowrap',
            'pointer-events: none',
            'z-index: 1000',
            'border: 1px solid rgba(255, 255, 255, 0.2)',
            'transform: translateX(-50%)',
            'text-shadow: none'
        ].join(';');
        
        document.body.appendChild(label);
        
        // Update label position based on world position
        function updateLabelPosition() {
            if (!window.cityApp || !window.cityApp.camera || !window.cityApp.renderer) return;
            
            var worldPos = new window.THREE.Vector3(position.x, size.height + 2, position.z);
            var screenPos = worldPos.project(window.cityApp.camera);
            
            var rect = window.cityApp.renderer.domElement.getBoundingClientRect();
            var x = (screenPos.x + 1) / 2 * rect.width + rect.left;
            var y = (-screenPos.y + 1) / 2 * rect.height + rect.top;
            
            label.style.left = x + 'px';
            label.style.top = y + 'px';
            label.style.display = screenPos.z < 1 ? 'block' : 'none';
        }
        
        updateLabelPosition();
        return { element: label, update: updateLabelPosition };
    }

    /**
     * Main function to create a mission building
     */
    function createMissionBuilding(mission) {
        if (!window.THREE || !window.cityApp || !window.cityApp.scene) {
            console.error('[CityMissionBuildings] THREE.js or scene not available');
            return null;
        }
        
        var size = getBuildingSize(mission.tasks ? mission.tasks.length : 1);
        var position = generatePosition();
        var statusColor = STATUS_COLORS[mission.status] || STATUS_COLORS.pending;
        
        // Create main building group
        var buildingGroup = new window.THREE.Group();
        buildingGroup.name = 'missionBuilding_' + mission.id;
        
        // Main building geometry
        var buildingGeometry = new window.THREE.BoxGeometry(size.width, size.height, size.depth);
        var buildingMaterial = new window.THREE.MeshStandardMaterial({ 
            color: statusColor,
            roughness: 0.7,
            metalness: 0.1
        });
        
        var buildingMesh = new window.THREE.Mesh(buildingGeometry, buildingMaterial);
        buildingMesh.position.y = size.height / 2;
        buildingMesh.castShadow = true;
        buildingMesh.receiveShadow = true;
        buildingMesh.name = 'buildingMain';
        
        buildingGroup.add(buildingMesh);
        
        // Add windows
        createWindows(buildingGroup, size);
        
        // Add construction scaffolding for active missions
        if (mission.status === 'active') {
            var scaffolding = createConstructionScaffolding(buildingGroup, size);
            if (scaffolding) {
                buildingGroup.add(scaffolding);
            }
        }
        
        // Add progress bar
        var progress = getMissionProgress(mission);
        var progressBar = createProgressBar(buildingGroup, progress, size);
        if (progressBar) {
            buildingGroup.add(progressBar);
        }
        
        // Add mission icon
        var icon = createMissionIcon(mission, size);
        if (icon) {
            buildingGroup.add(icon);
        }
        
        // Position the building
        buildingGroup.position.set(position.x, 0, position.z);
        
        // Construction animation: start underground and rise
        buildingGroup.position.y = -2;
        
        // Add to scene
        window.cityApp.scene.add(buildingGroup);
        
        // Create floating label
        var label = createMissionLabel(mission, position, size);
        
        // Animate building rising
        var startTime = Date.now();
        function animateRise() {
            var elapsed = Date.now() - startTime;
            var progress = Math.min(elapsed / BUILD_ANIMATION_DURATION, 1);
            
            // Ease-out animation
            var easedProgress = 1 - Math.pow(1 - progress, 3);
            buildingGroup.position.y = -2 + (easedProgress * 2);
            
            if (progress < 1) {
                requestAnimationFrame(animateRise);
            } else {
                buildingGroup.position.y = 0;
            }
        }
        animateRise();
        
        // Store in registry
        var buildingData = {
            group: buildingGroup,
            label: label,
            mission: mission,
            position: position,
            size: size
        };
        missionBuildings.set(mission.id, buildingData);
        
        console.log('[CityMissionBuildings] Created building for mission:', mission.name);
        return buildingGroup;
    }

    /**
     * Update mission buildings based on current mission data
     */
    function updateMissionBuildings(missions) {
        if (!Array.isArray(missions)) {
            console.warn('[CityMissionBuildings] Invalid missions data');
            return;
        }
        
        var existingIds = new Set(missionBuildings.keys());
        var currentIds = new Set(missions.map(function(m) { return m.id; }));
        
        // Add new buildings
        missions.forEach(function(mission) {
            if (!missionBuildings.has(mission.id)) {
                createMissionBuilding(mission);
            } else {
                // Update existing building
                var buildingData = missionBuildings.get(mission.id);
                updateBuildingStatus(buildingData, mission);
            }
        });
        
        // Remove deleted buildings
        existingIds.forEach(function(id) {
            if (!currentIds.has(id)) {
                removeMissionBuilding(id);
            }
        });
        
        // Update label positions
        missionBuildings.forEach(function(data) {
            if (data.label && data.label.update) {
                data.label.update();
            }
        });
        
        console.log('[CityMissionBuildings] Updated buildings. Current count:', missionBuildings.size);
    }

    /**
     * Update building status and appearance
     */
    function updateBuildingStatus(buildingData, mission) {
        if (!buildingData || !mission) return;
        
        var building = buildingData.group;
        var mainMesh = building.getObjectByName('buildingMain');
        var scaffolding = building.getObjectByName('scaffolding');
        
        // Update color based on status
        var statusColor = STATUS_COLORS[mission.status] || STATUS_COLORS.pending;
        if (mainMesh && mainMesh.material) {
            mainMesh.material.color.setHex(statusColor);
        }
        
        // Update scaffolding visibility
        if (mission.status === 'active' && !scaffolding) {
            var newScaffolding = createConstructionScaffolding(building, buildingData.size);
            if (newScaffolding) {
                building.add(newScaffolding);
            }
        } else if (mission.status !== 'active' && scaffolding) {
            building.remove(scaffolding);
        }
        
        // Update progress bar
        var progress = getMissionProgress(mission);
        var progressBar = createProgressBar(building, progress, buildingData.size);
        if (progressBar) {
            building.add(progressBar);
        }
        
        // Update stored mission data
        buildingData.mission = mission;
    }

    /**
     * Celebrate mission completion with particle effects
     */
    function celebrateMission(missionId) {
        var buildingData = missionBuildings.get(missionId);
        if (!buildingData || !window.THREE) return;
        
        var position = buildingData.position;
        var size = buildingData.size;
        
        // Create particle system
        var particleGeometry = new window.THREE.BufferGeometry();
        var particleCount = 50;
        var positions = new Float32Array(particleCount * 3);
        var colors = new Float32Array(particleCount * 3);
        var velocities = [];
        
        for (var i = 0; i < particleCount; i++) {
            var i3 = i * 3;
            positions[i3] = position.x + (Math.random() - 0.5) * size.width;
            positions[i3 + 1] = size.height + Math.random() * 2;
            positions[i3 + 2] = position.z + (Math.random() - 0.5) * size.depth;
            
            // Green and gold particles
            var isGold = Math.random() > 0.5;
            colors[i3] = isGold ? 1 : 0.2;     // R
            colors[i3 + 1] = isGold ? 0.8 : 1; // G
            colors[i3 + 2] = isGold ? 0 : 0.2; // B
            
            velocities.push({
                x: (Math.random() - 0.5) * 0.1,
                y: Math.random() * 0.15 + 0.1,
                z: (Math.random() - 0.5) * 0.1
            });
        }
        
        particleGeometry.setAttribute('position', new window.THREE.BufferAttribute(positions, 3));
        particleGeometry.setAttribute('color', new window.THREE.BufferAttribute(colors, 3));
        
        var particleMaterial = new window.THREE.PointsMaterial({
            size: 0.1,
            vertexColors: true,
            transparent: true,
            opacity: 0.8
        });
        
        var particles = new window.THREE.Points(particleGeometry, particleMaterial);
        window.cityApp.scene.add(particles);
        
        // Animate particles
        var startTime = Date.now();
        var duration = 3000;
        
        function animateParticles() {
            var elapsed = Date.now() - startTime;
            var progress = elapsed / duration;
            
            if (progress < 1) {
                var positionAttr = particles.geometry.getAttribute('position');
                var positions = positionAttr.array;
                
                for (var i = 0; i < particleCount; i++) {
                    var i3 = i * 3;
                    positions[i3] += velocities[i].x;
                    positions[i3 + 1] += velocities[i].y;
                    positions[i3 + 2] += velocities[i].z;
                    
                    velocities[i].y -= 0.005; // gravity
                }
                
                positionAttr.needsUpdate = true;
                particleMaterial.opacity = 0.8 * (1 - progress);
                
                requestAnimationFrame(animateParticles);
            } else {
                window.cityApp.scene.remove(particles);
                particles.geometry.dispose();
                particles.material.dispose();
            }
        }
        animateParticles();
        
        console.log('[CityMissionBuildings] Celebrating mission completion:', missionId);
    }

    /**
     * Remove mission building with fade animation
     */
    function removeMissionBuilding(missionId) {
        var buildingData = missionBuildings.get(missionId);
        if (!buildingData) return;
        
        var building = buildingData.group;
        var label = buildingData.label;
        var position = buildingData.position;
        
        // Remove from registry first
        missionBuildings.delete(missionId);
        usedPositions.delete(position.x + ',' + position.z);
        
        // Remove label
        if (label && label.element && label.element.parentNode) {
            label.element.parentNode.removeChild(label.element);
        }
        
        // Fade out animation
        var startTime = Date.now();
        var duration = 1000;
        var initialY = building.position.y;
        
        function animateFadeOut() {
            var elapsed = Date.now() - startTime;
            var progress = elapsed / duration;
            
            if (progress < 1) {
                building.position.y = initialY - (progress * 3); // sink into ground
                building.traverse(function(child) {
                    if (child.material && child.material.transparent !== undefined) {
                        child.material.transparent = true;
                        child.material.opacity = 1 - progress;
                    }
                });
                requestAnimationFrame(animateFadeOut);
            } else {
                // Remove from scene and cleanup
                if (building.parent) {
                    building.parent.remove(building);
                }
                building.traverse(function(child) {
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) {
                        if (Array.isArray(child.material)) {
                            child.material.forEach(function(mat) { mat.dispose(); });
                        } else {
                            child.material.dispose();
                        }
                    }
                });
            }
        }
        animateFadeOut();
        
        console.log('[CityMissionBuildings] Removed building for mission:', missionId);
    }

    /**
     * Fetch missions from API and update buildings
     */
    function fetchAndUpdateMissions() {
        var apiUrl = (window.API_URL || '') + '/api/oc/missions';
        
        fetch(apiUrl)
            .then(function(response) {
                if (!response.ok) {
                    throw new Error('HTTP ' + response.status);
                }
                return response.json();
            })
            .then(function(data) {
                var missions = data.missions || [];
                updateMissionBuildings(missions);
            })
            .catch(function(error) {
                console.warn('[CityMissionBuildings] Failed to fetch missions:', error);
            });
    }

    /**
     * Start polling for mission updates
     */
    function startPolling() {
        if (pollingActive) {
            console.warn('[CityMissionBuildings] Polling already active');
            return;
        }
        
        pollingActive = true;
        console.log('[CityMissionBuildings] Starting mission polling...');
        
        // Initial fetch
        fetchAndUpdateMissions();
        
        // Set up interval
        pollingTimer = setInterval(fetchAndUpdateMissions, POLLING_INTERVAL);
    }

    /**
     * Stop polling
     */
    function stopPolling() {
        if (pollingTimer) {
            clearInterval(pollingTimer);
            pollingTimer = null;
        }
        pollingActive = false;
        console.log('[CityMissionBuildings] Polling stopped');
    }

    // Cleanup on page unload
    if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', function() {
            stopPolling();
            
            // Cleanup labels
            missionBuildings.forEach(function(data) {
                if (data.label && data.label.element && data.label.element.parentNode) {
                    data.label.element.parentNode.removeChild(data.label.element);
                }
            });
        });
    }

    // Public API
    window.CityMissionBuildings = {
        update: updateMissionBuildings,
        create: createMissionBuilding,
        celebrate: celebrateMission,
        remove: removeMissionBuilding,
        startPolling: startPolling,
        stopPolling: stopPolling,
        getBuildings: function() { return missionBuildings; }
    };

    console.log('[CityMissionBuildings] Module loaded and ready');
})();