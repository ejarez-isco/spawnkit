/**
 * Office City Minimap — Top-down 2D overlay of the city
 * 
 * Creates a real-time minimap showing buildings, agents, missions,
 * and camera position with click-to-navigate functionality.
 */
(function() {
    'use strict';

    // Configuration
    var MINIMAP_SIZE = 200;
    var WORLD_SIZE = 80; // -40 to +40 world coords
    var UPDATE_INTERVAL = 2000; // 2 seconds
    
    // Building positions (from city-world.js)
    var ZONE_POSITIONS = {
        hq:       { x: 0,   z: 0,   color: '#3b82f6', name: 'HQ' },
        studio:   { x: 15,  z: 10,  color: '#22c55e', name: 'Studio' },
        lab:      { x: -15, z: 10,  color: '#64748b', name: 'Lab' },
        comms:    { x: 10,  z: -15, color: '#ef4444', name: 'Comms' },
        security: { x: -10, z: -15, color: '#1f2937', name: 'Security' },
        lounge:   { x: 0,   z: 20,  color: '#92400e', name: 'Lounge' }
    };

    // Road grid positions
    var ROAD_GRID = [
        { x1: -25, z1: 0, x2: 25, z2: 0, width: 4 },    // main road X
        { x1: 0, z1: -25, x2: 0, z2: 25, width: 4 },     // main road Z
        { x1: -25, z1: 15, x2: 25, z2: 15, width: 3 },   // secondary road
        { x1: -25, z1: -15, x2: 25, z2: -15, width: 3 }, // secondary road
        { x1: 15, z1: -25, x2: 15, z2: 25, width: 3 },   // secondary road
        { x1: -15, z1: -25, x2: -15, z2: 25, width: 3 }  // secondary road
    ];

    var minimapContainer = null;
    var minimapCanvas = null;
    var canvasCtx = null;
    var isVisible = false;
    var updateTimer = null;

    /**
     * Convert world coordinates to minimap canvas coordinates
     */
    function worldToMinimap(worldX, worldZ) {
        return {
            x: ((worldX + 40) / 80) * MINIMAP_SIZE,
            y: ((worldZ + 40) / 80) * MINIMAP_SIZE
        };
    }

    /**
     * Convert minimap canvas coordinates to world coordinates
     */
    function minimapToWorld(canvasX, canvasY) {
        return {
            x: (canvasX / MINIMAP_SIZE) * 80 - 40,
            z: (canvasY / MINIMAP_SIZE) * 80 - 40
        };
    }

    /**
     * Create minimap DOM elements
     */
    function createMinimapElements() {
        // Container
        minimapContainer = document.createElement('div');
        minimapContainer.className = 'city-minimap';
        minimapContainer.style.cssText = [
            'position: fixed',
            'top: 20px',
            'right: 20px',
            'width: ' + MINIMAP_SIZE + 'px',
            'height: ' + MINIMAP_SIZE + 'px',
            'background: rgba(10, 10, 30, 0.85)',
            'border: 1px solid rgba(148, 163, 184, 0.3)',
            'border-radius: 12px',
            'backdrop-filter: blur(8px)',
            'z-index: 1000',
            'cursor: pointer',
            'overflow: hidden',
            'box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3)',
            'display: none'
        ].join(';');

        // Canvas
        minimapCanvas = document.createElement('canvas');
        minimapCanvas.width = MINIMAP_SIZE;
        minimapCanvas.height = MINIMAP_SIZE;
        minimapCanvas.style.cssText = [
            'display: block',
            'width: 100%',
            'height: 100%'
        ].join(';');

        minimapContainer.appendChild(minimapCanvas);
        document.body.appendChild(minimapContainer);
        
        canvasCtx = minimapCanvas.getContext('2d');
        
        // Click handler for navigation
        minimapCanvas.addEventListener('click', onMinimapClick);
        
        console.log('[CityMinimap] DOM elements created');
    }

    /**
     * Draw road grid on minimap
     */
    function drawRoads(ctx) {
        ctx.strokeStyle = '#404040';
        ctx.lineWidth = 2;
        
        ROAD_GRID.forEach(function(road) {
            var start = worldToMinimap(road.x1, road.z1);
            var end = worldToMinimap(road.x2, road.z2);
            
            ctx.lineWidth = road.width * 0.5; // scale road width
            ctx.beginPath();
            ctx.moveTo(start.x, start.y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();
        });
    }

    /**
     * Draw buildings on minimap
     */
    function drawBuildings(ctx) {
        Object.keys(ZONE_POSITIONS).forEach(function(zoneKey) {
            var zone = ZONE_POSITIONS[zoneKey];
            var pos = worldToMinimap(zone.x, zone.z);
            
            // Building rectangle
            ctx.fillStyle = zone.color;
            var size = 12; // building size on minimap
            ctx.fillRect(pos.x - size/2, pos.y - size/2, size, size);
            
            // Building border
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.strokeRect(pos.x - size/2, pos.y - size/2, size, size);
            
            // Building label
            ctx.fillStyle = '#ffffff';
            ctx.font = '8px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(zone.name, pos.x, pos.y + size/2 + 10);
        });
    }

    /**
     * Draw mission buildings in construction district
     */
    function drawMissionBuildings(ctx) {
        if (!window.CityMissionBuildings) return;
        
        var buildings = window.CityMissionBuildings.getBuildings();
        if (!buildings) return;
        
        buildings.forEach(function(buildingData, missionId) {
            var mission = buildingData.mission;
            var position = buildingData.position;
            var pos = worldToMinimap(position.x, position.z);
            
            // Mission building square
            var statusColors = {
                active: '#3b82f6',
                pending: '#64748b', 
                completed: '#22c55e',
                failed: '#ef4444'
            };
            
            ctx.fillStyle = statusColors[mission.status] || statusColors.pending;
            var size = 6;
            ctx.fillRect(pos.x - size/2, pos.y - size/2, size, size);
            
            // Border for active missions
            if (mission.status === 'active') {
                ctx.strokeStyle = '#ffa500';
                ctx.lineWidth = 1;
                ctx.strokeRect(pos.x - size/2, pos.y - size/2, size, size);
            }
        });
    }

    /**
     * Draw agent positions with pulsing animation
     */
    function drawAgents(ctx) {
        if (!window.cityApp || !window.cityApp.agents) return;
        
        var agents = window.cityApp.agents;
        var time = Date.now() / 1000;
        
        Object.keys(agents).forEach(function(agentId) {
            var agent = agents[agentId];
            if (!agent.position) return;
            
            var pos = worldToMinimap(agent.position.x, agent.position.z);
            
            // Agent dot with pulsing effect for active agents
            var isActive = agent.status === 'active' || agent.activity === 'working';
            var pulseScale = isActive ? (1 + Math.sin(time * 3) * 0.3) : 1;
            var radius = 3 * pulseScale;
            
            // Agent color (use accent color if available)
            ctx.fillStyle = agent.color || agent.accentColor || '#ffffff';
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Agent border
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
            ctx.stroke();
            
            // Agent label for active agents
            if (isActive && agent.name) {
                ctx.fillStyle = '#ffffff';
                ctx.font = '8px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(agent.name.substring(0, 8), pos.x, pos.y + radius + 10);
            }
        });
    }

    /**
     * Draw camera frustum indicator
     */
    function drawCameraFrustum(ctx) {
        if (!window.cityApp || !window.cityApp.camera) return;
        
        var camera = window.cityApp.camera;
        var pos = worldToMinimap(camera.position.x, camera.position.z);
        
        // Get camera direction
        var direction = new window.THREE.Vector3(0, 0, -1);
        direction.applyQuaternion(camera.quaternion);
        
        // Draw triangle pointing in camera direction
        var angle = Math.atan2(direction.x, direction.z);
        var size = 8;
        
        ctx.fillStyle = '#ffff00';
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(angle);
        
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(-size/2, size/2);
        ctx.lineTo(size/2, size/2);
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        ctx.restore();
    }

    /**
     * Draw compass
     */
    function drawCompass(ctx) {
        var centerX = MINIMAP_SIZE - 25;
        var centerY = 25;
        var radius = 15;
        
        // Compass circle
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
        
        // North indicator
        ctx.fillStyle = '#ffffff';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('N', centerX, centerY - radius + 4);
        
        // Direction lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ['E', 'S', 'W'].forEach(function(dir, index) {
            var angle = (index + 1) * Math.PI / 2;
            var x = centerX + Math.sin(angle) * (radius - 4);
            var y = centerY - Math.cos(angle) * (radius - 4) + 3;
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.textAlign = 'center';
            ctx.fillText(dir, x, y);
        });
    }

    /**
     * Handle minimap click for navigation
     */
    function onMinimapClick(event) {
        if (!window.cityApp || !window.cityApp.camera || !window.cityApp.controls) return;
        
        var rect = minimapCanvas.getBoundingClientRect();
        var canvasX = event.clientX - rect.left;
        var canvasY = event.clientY - rect.top;
        
        // Convert to world coordinates
        var worldPos = minimapToWorld(canvasX, canvasY);
        
        // Move camera/controls to that position
        var camera = window.cityApp.camera;
        var controls = window.cityApp.controls;
        
        // Set camera target (for orbit controls)
        if (controls && controls.target) {
            controls.target.set(worldPos.x, 0, worldPos.z);
            controls.update();
        }
        
        // Move camera position to look at the clicked point
        var cameraHeight = camera.position.y;
        var distance = 15; // distance from target
        camera.position.set(worldPos.x, cameraHeight, worldPos.z + distance);
        camera.lookAt(worldPos.x, 0, worldPos.z);
        
        console.log('[CityMinimap] Navigated to:', worldPos);
    }

    /**
     * Initialize minimap
     */
    function initMinimap() {
        if (!minimapContainer) {
            createMinimapElements();
        }
        
        // Initial draw
        updateMinimap();
        
        console.log('[CityMinimap] Initialized');
    }

    /**
     * Update minimap display
     */
    function updateMinimap() {
        if (!canvasCtx) return;
        
        // Clear canvas
        canvasCtx.clearRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);
        
        // Draw layers
        drawRoads(canvasCtx);
        drawBuildings(canvasCtx);
        drawMissionBuildings(canvasCtx);
        drawAgents(canvasCtx);
        drawCameraFrustum(canvasCtx);
        drawCompass(canvasCtx);
        
        // Add grid overlay for better readability
        canvasCtx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        canvasCtx.lineWidth = 1;
        var gridSize = MINIMAP_SIZE / 8;
        for (var i = 1; i < 8; i++) {
            var pos = i * gridSize;
            // Vertical lines
            canvasCtx.beginPath();
            canvasCtx.moveTo(pos, 0);
            canvasCtx.lineTo(pos, MINIMAP_SIZE);
            canvasCtx.stroke();
            
            // Horizontal lines
            canvasCtx.beginPath();
            canvasCtx.moveTo(0, pos);
            canvasCtx.lineTo(MINIMAP_SIZE, pos);
            canvasCtx.stroke();
        }
    }

    /**
     * Toggle minimap visibility
     */
    function toggleMinimap() {
        if (!minimapContainer) {
            initMinimap();
        }
        
        isVisible = !isVisible;
        minimapContainer.style.display = isVisible ? 'block' : 'none';
        
        if (isVisible) {
            updateMinimap();
            startUpdateTimer();
        } else {
            stopUpdateTimer();
        }
        
        console.log('[CityMinimap] Toggled:', isVisible ? 'visible' : 'hidden');
    }

    /**
     * Start automatic updates
     */
    function startUpdateTimer() {
        if (updateTimer) return;
        
        updateTimer = setInterval(function() {
            if (isVisible) {
                updateMinimap();
            }
        }, UPDATE_INTERVAL);
    }

    /**
     * Stop automatic updates
     */
    function stopUpdateTimer() {
        if (updateTimer) {
            clearInterval(updateTimer);
            updateTimer = null;
        }
    }

    /**
     * Show minimap
     */
    function showMinimap() {
        if (!minimapContainer) {
            initMinimap();
        }
        
        isVisible = true;
        minimapContainer.style.display = 'block';
        updateMinimap();
        startUpdateTimer();
        
        console.log('[CityMinimap] Shown');
    }

    /**
     * Hide minimap
     */
    function hideMinimap() {
        isVisible = false;
        if (minimapContainer) {
            minimapContainer.style.display = 'none';
        }
        stopUpdateTimer();
        
        console.log('[CityMinimap] Hidden');
    }

    // Cleanup on page unload
    if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', function() {
            stopUpdateTimer();
        });
    }

    // Listen for hotbar events if available
    if (typeof window !== 'undefined') {
        window.addEventListener('cityHotbarAction', function(event) {
            if (event.detail && event.detail.action === 'map') {
                toggleMinimap();
            }
        });
    }

    // Public API
    window.CityMinimap = {
        init: initMinimap,
        update: updateMinimap,
        toggle: toggleMinimap,
        show: showMinimap,
        hide: hideMinimap,
        isVisible: function() { return isVisible; }
    };

    console.log('[CityMinimap] Module loaded and ready');
})();