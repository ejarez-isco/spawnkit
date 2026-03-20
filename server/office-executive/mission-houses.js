/**
 * Executive Mission Houses — 3D visual status system for SpawnKit missions
 * 
 * Integrates with the Executive Office theme to provide visual mission tracking:
 * - 3D buildings that represent active missions
 * - Status indicators: pending, active, completing, completed, error
 * - Click interactions to open mission control
 * - Smooth animations for state transitions
 * - Responsive to backend mission updates
 * 
 * Based on medieval-mission-houses.js but adapted for Executive Office theme
 */
(function() {
    'use strict';

    var LOG_PREFIX = '[MissionHouses]';
    function log() { console.log.apply(console, [LOG_PREFIX].concat(Array.prototype.slice.call(arguments))); }
    function warn() { console.warn.apply(console, [LOG_PREFIX].concat(Array.prototype.slice.call(arguments))); }
    function err() { console.error.apply(console, [LOG_PREFIX].concat(Array.prototype.slice.call(arguments))); }

    // ── Configuration ─────────────────────────────────────────────────
    var CONFIG = {
        MAX_HOUSES: 12,
        REFRESH_INTERVAL: 30000, // 30 seconds
        ANIMATION_DURATION: 800,
        API_BASE: null, // Will be set dynamically
        STORAGE_KEY: 'spawnkit-executive-missions'
    };

    // ── Status Colors & Icons ─────────────────────────────────────────
    var STATUS_CONFIG = {
        pending: { color: '#8E8E93', icon: '⏳', label: 'Pending' },
        active: { color: '#30D158', icon: '🚀', label: 'Active' },
        completing: { color: '#FF9F0A', icon: '⚡', label: 'Completing' },
        completed: { color: '#007AFF', icon: '✅', label: 'Completed' },
        error: { color: '#FF453A', icon: '❌', label: 'Error' },
        archived: { color: '#636366', icon: '📦', label: 'Archived' }
    };

    // ── State Management ──────────────────────────────────────────────
    var state = {
        houses: new Map(),
        scene: null,
        camera: null,
        renderer: null,
        container: null,
        refreshTimer: null,
        initialized: false
    };

    // ── Mission Houses API ────────────────────────────────────────────
    var MissionHouses = {
        // Initialize the 3D scene
        init: function(containerId) {
            if (state.initialized) {
                warn('Already initialized');
                return;
            }

            var container = document.getElementById(containerId);
            if (!container) {
                err('Container not found:', containerId);
                return;
            }

            state.container = container;
            CONFIG.API_BASE = window.OC_API_URL || window.location.origin;

            this.setupScene();
            this.setupEventHandlers();
            this.loadExistingMissions();
            this.startRefreshTimer();

            state.initialized = true;
            log('Mission Houses initialized');
        },

        // Setup Three.js scene
        setupScene: function() {
            if (!window.THREE) {
                err('Three.js not loaded');
                return;
            }

            // Create scene
            state.scene = new THREE.Scene();
            state.scene.background = new THREE.Color(0x1a1a2e);

            // Setup camera
            state.camera = new THREE.PerspectiveCamera(
                60,
                state.container.clientWidth / state.container.clientHeight,
                0.1,
                1000
            );
            state.camera.position.set(0, 15, 25);
            state.camera.lookAt(0, 0, 0);

            // Setup renderer
            state.renderer = new THREE.WebGLRenderer({ antialias: true });
            state.renderer.setSize(state.container.clientWidth, state.container.clientHeight);
            state.renderer.setPixelRatio(window.devicePixelRatio);
            state.renderer.shadowMap.enabled = true;
            state.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            
            state.container.appendChild(state.renderer.domElement);

            // Add lighting
            this.setupLighting();

            // Add ground plane
            this.setupGround();

            // Start render loop
            this.startRenderLoop();

            log('3D scene setup complete');
        },

        setupLighting: function() {
            // Ambient light
            var ambientLight = new THREE.AmbientLight(0x404040, 0.4);
            state.scene.add(ambientLight);

            // Directional light (sun)
            var directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
            directionalLight.position.set(20, 30, 10);
            directionalLight.castShadow = true;
            directionalLight.shadow.mapSize.width = 2048;
            directionalLight.shadow.mapSize.height = 2048;
            directionalLight.shadow.camera.near = 0.5;
            directionalLight.shadow.camera.far = 100;
            directionalLight.shadow.camera.left = -50;
            directionalLight.shadow.camera.right = 50;
            directionalLight.shadow.camera.top = 50;
            directionalLight.shadow.camera.bottom = -50;
            state.scene.add(directionalLight);

            // Point lights for accent
            var pointLight1 = new THREE.PointLight(0x007AFF, 0.5, 30);
            pointLight1.position.set(-10, 10, 10);
            state.scene.add(pointLight1);

            var pointLight2 = new THREE.PointLight(0x30D158, 0.5, 30);
            pointLight2.position.set(10, 10, -10);
            state.scene.add(pointLight2);
        },

        setupGround: function() {
            var groundGeometry = new THREE.PlaneGeometry(100, 100);
            var groundMaterial = new THREE.MeshLambertMaterial({ 
                color: 0x2a2a3e,
                transparent: true,
                opacity: 0.8
            });
            var ground = new THREE.Mesh(groundGeometry, groundMaterial);
            ground.rotation.x = -Math.PI / 2;
            ground.receiveShadow = true;
            state.scene.add(ground);

            // Add grid
            var gridHelper = new THREE.GridHelper(100, 50, 0x404040, 0x404040);
            gridHelper.material.transparent = true;
            gridHelper.material.opacity = 0.2;
            state.scene.add(gridHelper);
        },

        // Add new mission house
        addHouse: function(mission) {
            if (state.houses.has(mission.id)) {
                warn('House already exists for mission:', mission.id);
                return this.updateHouse(mission);
            }

            log('Adding house for mission:', mission.id, mission.name);

            var position = this.getNextHousePosition();
            var house = this.createHouse(mission, position);
            
            state.houses.set(mission.id, house);
            state.scene.add(house.group);

            // Animate construction
            this.animateHouseConstruction(house);

            this.saveState();
            return house;
        },

        // Update existing house status
        updateHouse: function(mission) {
            var house = state.houses.get(mission.id);
            if (!house) {
                warn('House not found for mission:', mission.id);
                return;
            }

            var oldStatus = house.mission.status;
            var newStatus = mission.status;

            if (oldStatus !== newStatus) {
                log('Updating house status:', mission.id, oldStatus, '→', newStatus);
                
                house.mission = mission;
                this.updateHouseVisuals(house);
                this.animateStatusChange(house, oldStatus, newStatus);
            }

            return house;
        },

        // Remove mission house
        removeHouse: function(missionId) {
            var house = state.houses.get(missionId);
            if (!house) {
                warn('House not found for mission:', missionId);
                return;
            }

            log('Removing house for mission:', missionId);

            // Animate destruction
            this.animateHouseDestruction(house).then(function() {
                state.scene.remove(house.group);
                state.houses.delete(missionId);
                MissionHouses.saveState();
            });
        },

        // Create 3D house geometry
        createHouse: function(mission, position) {
            var statusConfig = STATUS_CONFIG[mission.status] || STATUS_CONFIG.pending;
            var group = new THREE.Group();
            
            // Base structure
            var baseGeometry = new THREE.BoxGeometry(4, 3, 4);
            var baseMaterial = new THREE.MeshLambertMaterial({ color: 0x4a4a5e });
            var base = new THREE.Mesh(baseGeometry, baseMaterial);
            base.position.y = 1.5;
            base.castShadow = true;
            base.receiveShadow = true;
            group.add(base);

            // Status indicator roof
            var roofGeometry = new THREE.ConeGeometry(3, 2, 4);
            var roofMaterial = new THREE.MeshLambertMaterial({ 
                color: statusConfig.color,
                transparent: true,
                opacity: 0.9
            });
            var roof = new THREE.Mesh(roofGeometry, roofMaterial);
            roof.position.y = 4;
            roof.rotation.y = Math.PI / 4;
            roof.castShadow = true;
            group.add(roof);

            // Mission icon (floating above)
            var iconGeometry = new THREE.PlaneGeometry(1.5, 1.5);
            var iconTexture = this.createIconTexture(mission.icon || '🎯', statusConfig.color);
            var iconMaterial = new THREE.MeshBasicMaterial({ 
                map: iconTexture,
                transparent: true,
                alphaTest: 0.1
            });
            var icon = new THREE.Mesh(iconGeometry, iconMaterial);
            icon.position.y = 6;
            icon.lookAt(state.camera.position);
            group.add(icon);

            // Progress ring
            var ringGeometry = new THREE.RingGeometry(2.5, 3, 16);
            var ringMaterial = new THREE.MeshBasicMaterial({ 
                color: statusConfig.color,
                transparent: true,
                opacity: 0.3,
                side: THREE.DoubleSide
            });
            var ring = new THREE.Mesh(ringGeometry, ringMaterial);
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.1;
            group.add(ring);

            // Position the house
            group.position.set(position.x, 0, position.z);

            // Store references
            var house = {
                group: group,
                base: base,
                roof: roof,
                icon: icon,
                ring: ring,
                mission: mission,
                position: position,
                userData: { missionId: mission.id }
            };

            // Add interaction
            this.makeInteractive(house);

            return house;
        },

        // Generate icon texture from emoji
        createIconTexture: function(emoji, color) {
            var canvas = document.createElement('canvas');
            canvas.width = 128;
            canvas.height = 128;
            var ctx = canvas.getContext('2d');

            // Background circle
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(64, 64, 60, 0, Math.PI * 2);
            ctx.fill();

            // Emoji
            ctx.font = '48px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(emoji, 64, 64);

            var texture = new THREE.CanvasTexture(canvas);
            texture.needsUpdate = true;
            return texture;
        },

        // Get next available position for new house
        getNextHousePosition: function() {
            var POSITIONS = [
                {x: 0, z: 0}, {x: 8, z: 0}, {x: -8, z: 0},
                {x: 4, z: 7}, {x: -4, z: 7}, {x: 0, z: -8},
                {x: 8, z: 7}, {x: -8, z: 7}, {x: 12, z: 0},
                {x: -12, z: 0}, {x: 0, z: 12}, {x: 0, z: -12}
            ];

            var usedPositions = Array.from(state.houses.values()).map(h => h.position);
            var availablePositions = POSITIONS.filter(pos => 
                !usedPositions.some(used => used.x === pos.x && used.z === pos.z)
            );

            return availablePositions.length > 0 
                ? availablePositions[0]
                : POSITIONS[state.houses.size % POSITIONS.length];
        },

        // Update house visual elements
        updateHouseVisuals: function(house) {
            var statusConfig = STATUS_CONFIG[house.mission.status] || STATUS_CONFIG.pending;
            
            // Update roof color
            house.roof.material.color.setStyle(statusConfig.color);
            
            // Update ring opacity based on status
            var ringOpacity = house.mission.status === 'active' ? 0.6 : 0.3;
            house.ring.material.opacity = ringOpacity;
            house.ring.material.color.setStyle(statusConfig.color);

            // Update icon
            var iconTexture = this.createIconTexture(house.mission.icon || '🎯', statusConfig.color);
            house.icon.material.map = iconTexture;
            house.icon.material.needsUpdate = true;
        },

        // Animation: House construction
        animateHouseConstruction: function(house) {
            // Start scaled down and transparent
            house.group.scale.set(0, 0, 0);
            house.group.children.forEach(function(child) {
                if (child.material) {
                    child.material.transparent = true;
                    child.material.opacity = 0;
                }
            });

            // Animate to full size and opacity
            var startTime = Date.now();
            var duration = CONFIG.ANIMATION_DURATION;

            function animate() {
                var elapsed = Date.now() - startTime;
                var progress = Math.min(elapsed / duration, 1);
                var eased = 1 - Math.pow(1 - progress, 3); // Ease out cubic

                // Scale animation
                house.group.scale.setScalar(eased);

                // Opacity animation
                house.group.children.forEach(function(child) {
                    if (child.material) {
                        child.material.opacity = eased * (child === house.ring ? 0.3 : 1);
                    }
                });

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    log('House construction complete:', house.mission.id);
                }
            }

            animate();
        },

        // Animation: Status change
        animateStatusChange: function(house, oldStatus, newStatus) {
            var oldConfig = STATUS_CONFIG[oldStatus] || STATUS_CONFIG.pending;
            var newConfig = STATUS_CONFIG[newStatus] || STATUS_CONFIG.pending;

            log('Animating status change:', house.mission.id, oldStatus, '→', newStatus);

            // Pulse animation
            var originalScale = house.group.scale.clone();
            var pulseScale = originalScale.clone().multiplyScalar(1.2);

            var startTime = Date.now();
            var pulseDuration = 300;

            function animatePulse() {
                var elapsed = Date.now() - startTime;
                var progress = Math.min(elapsed / pulseDuration, 1);
                var scale = elapsed < pulseDuration / 2 
                    ? originalScale.clone().lerp(pulseScale, progress * 2)
                    : pulseScale.clone().lerp(originalScale, (progress - 0.5) * 2);

                house.group.scale.copy(scale);

                if (progress < 1) {
                    requestAnimationFrame(animatePulse);
                } else {
                    house.group.scale.copy(originalScale);
                    MissionHouses.updateHouseVisuals(house);
                }
            }

            animatePulse();
        },

        // Animation: House destruction
        animateHouseDestruction: function(house) {
            return new Promise(function(resolve) {
                var startTime = Date.now();
                var duration = CONFIG.ANIMATION_DURATION;

                function animate() {
                    var elapsed = Date.now() - startTime;
                    var progress = Math.min(elapsed / duration, 1);
                    var eased = Math.pow(progress, 2); // Ease in

                    // Shrink and fade
                    house.group.scale.setScalar(1 - eased);
                    house.group.rotation.y = eased * Math.PI * 2;

                    house.group.children.forEach(function(child) {
                        if (child.material) {
                            child.material.opacity = (1 - eased) * (child === house.ring ? 0.3 : 1);
                        }
                    });

                    if (progress < 1) {
                        requestAnimationFrame(animate);
                    } else {
                        resolve();
                    }
                }

                animate();
            });
        },

        // Make house interactive
        makeInteractive: function(house) {
            house.group.userData.missionId = house.mission.id;
            house.group.userData.clickable = true;

            // Add hover effect
            var originalY = house.group.position.y;
            
            house.group.userData.onHover = function(isHovering) {
                var targetY = originalY + (isHovering ? 0.5 : 0);
                
                var animate = function() {
                    var currentY = house.group.position.y;
                    var diff = targetY - currentY;
                    if (Math.abs(diff) > 0.01) {
                        house.group.position.y += diff * 0.1;
                        requestAnimationFrame(animate);
                    }
                };
                animate();
            };

            house.group.userData.onClick = function() {
                MissionHouses.onHouseClick(house.mission.id);
            };
        },

        // Handle house click
        onHouseClick: function(missionId) {
            log('House clicked:', missionId);
            
            // Open mission control if available
            if (window.openMissionControl) {
                window.openMissionControl(missionId);
            } else if (window.MissionControl && window.MissionControl.open) {
                window.MissionControl.open(missionId);
            } else {
                // Fallback - show mission details in a toast/modal
                this.showMissionDetails(missionId);
            }
        },

        showMissionDetails: function(missionId) {
            var house = state.houses.get(missionId);
            if (!house) return;

            var mission = house.mission;
            var statusConfig = STATUS_CONFIG[mission.status] || STATUS_CONFIG.pending;
            
            var details = [
                `${statusConfig.icon} ${mission.name}`,
                `Status: ${statusConfig.label}`,
                mission.description ? `Goal: ${mission.description}` : null,
                mission.tasks ? `Tasks: ${mission.tasks.length}` : null
            ].filter(Boolean).join('\n');

            if (window.showToast) {
                window.showToast(details);
            } else {
                alert(details);
            }
        },

        // Event handlers
        setupEventHandlers: function() {
            // Mouse interaction for 3D scene
            var raycaster = new THREE.Raycaster();
            var mouse = new THREE.Vector2();
            var hoveredHouse = null;

            function onMouseMove(event) {
                var rect = state.container.getBoundingClientRect();
                mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
                mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

                raycaster.setFromCamera(mouse, state.camera);
                var intersects = raycaster.intersectObjects(state.scene.children, true);

                var newHoveredHouse = null;
                for (var i = 0; i < intersects.length; i++) {
                    var obj = intersects[i].object;
                    while (obj.parent && !obj.userData.clickable) {
                        obj = obj.parent;
                    }
                    if (obj.userData.clickable) {
                        newHoveredHouse = obj;
                        break;
                    }
                }

                if (newHoveredHouse !== hoveredHouse) {
                    if (hoveredHouse && hoveredHouse.userData.onHover) {
                        hoveredHouse.userData.onHover(false);
                    }
                    if (newHoveredHouse && newHoveredHouse.userData.onHover) {
                        newHoveredHouse.userData.onHover(true);
                    }
                    hoveredHouse = newHoveredHouse;
                    state.container.style.cursor = hoveredHouse ? 'pointer' : 'default';
                }
            }

            function onMouseClick(event) {
                if (!hoveredHouse) return;
                if (hoveredHouse.userData.onClick) {
                    hoveredHouse.userData.onClick();
                }
            }

            state.container.addEventListener('mousemove', onMouseMove);
            state.container.addEventListener('click', onMouseClick);

            // Resize handler
            window.addEventListener('resize', this.onWindowResize.bind(this));
        },

        onWindowResize: function() {
            if (!state.camera || !state.renderer || !state.container) return;

            state.camera.aspect = state.container.clientWidth / state.container.clientHeight;
            state.camera.updateProjectionMatrix();
            state.renderer.setSize(state.container.clientWidth, state.container.clientHeight);
        },

        // Start render loop
        startRenderLoop: function() {
            var animate = function() {
                requestAnimationFrame(animate);
                
                // Rotate icons to face camera
                state.houses.forEach(function(house) {
                    if (house.icon) {
                        house.icon.lookAt(state.camera.position);
                    }
                    
                    // Subtle ring rotation for active missions
                    if (house.mission.status === 'active' && house.ring) {
                        house.ring.rotation.z += 0.01;
                    }
                });

                state.renderer.render(state.scene, state.camera);
            };
            animate();
        },

        // Data persistence
        saveState: function() {
            try {
                var missions = Array.from(state.houses.values()).map(function(house) {
                    return {
                        id: house.mission.id,
                        name: house.mission.name,
                        status: house.mission.status,
                        icon: house.mission.icon,
                        position: house.position
                    };
                });
                localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(missions));
            } catch(e) {
                warn('Failed to save state:', e);
            }
        },

        // Load existing missions from backend
        loadExistingMissions: function() {
            fetch(CONFIG.API_BASE + '/api/oc/missions')
                .then(function(response) { return response.json(); })
                .then(function(data) {
                    var missions = data.missions || [];
                    log('Loaded', missions.length, 'existing missions');
                    
                    missions.forEach(function(mission) {
                        if (mission.status !== 'archived') {
                            MissionHouses.addHouse(mission);
                        }
                    });
                })
                .catch(function(error) {
                    err('Failed to load existing missions:', error);
                });
        },

        // Start refresh timer
        startRefreshTimer: function() {
            if (state.refreshTimer) {
                clearInterval(state.refreshTimer);
            }

            state.refreshTimer = setInterval(function() {
                MissionHouses.refreshMissions();
            }, CONFIG.REFRESH_INTERVAL);
        },

        // Refresh mission status from backend
        refreshMissions: function() {
            fetch(CONFIG.API_BASE + '/api/oc/missions')
                .then(function(response) { return response.json(); })
                .then(function(data) {
                    var missions = data.missions || [];
                    
                    missions.forEach(function(mission) {
                        if (mission.status === 'archived') {
                            if (state.houses.has(mission.id)) {
                                MissionHouses.removeHouse(mission.id);
                            }
                        } else {
                            if (state.houses.has(mission.id)) {
                                MissionHouses.updateHouse(mission);
                            } else {
                                MissionHouses.addHouse(mission);
                            }
                        }
                    });
                })
                .catch(function(error) {
                    warn('Failed to refresh missions:', error);
                });
        },

        // Cleanup
        destroy: function() {
            if (state.refreshTimer) {
                clearInterval(state.refreshTimer);
                state.refreshTimer = null;
            }

            if (state.renderer) {
                state.renderer.dispose();
                if (state.container && state.renderer.domElement) {
                    state.container.removeChild(state.renderer.domElement);
                }
            }

            state.houses.clear();
            state.initialized = false;
            
            log('Mission Houses destroyed');
        }
    };

    // ── CSS for container ─────────────────────────────────────────────
    var style = document.createElement('style');
    style.textContent = `
        .mission-houses-container {
            position: relative;
            width: 100%;
            height: 400px;
            border-radius: 16px;
            overflow: hidden;
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
            border: 1px solid var(--border-subtle, rgba(255,255,255,0.1));
        }

        .mission-houses-overlay {
            position: absolute;
            top: 16px;
            right: 16px;
            z-index: 10;
            background: rgba(0,0,0,0.5);
            backdrop-filter: blur(10px);
            padding: 8px 12px;
            border-radius: 8px;
            color: #FFFFFF;
            font-size: 12px;
            font-weight: 500;
        }

        @media (max-width: 768px) {
            .mission-houses-container {
                height: 300px;
            }
        }
    `;
    document.head.appendChild(style);

    // ── Global Export ─────────────────────────────────────────────────
    window.MissionHouses = MissionHouses;

    log('Mission Houses system loaded');

})();