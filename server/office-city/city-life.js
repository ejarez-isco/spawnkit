/**
 * City Life — Autonomous simulation for Office City
 * T1: Agent walking with collision avoidance
 * T2: Auto traffic loop with collision detection
 * T3: NPC pedestrians
 * T4: Time-aware activities (day/night schedules)
 * T5: Vehicle headlights at night
 */
(function() {
    'use strict';

    // ── Configuration ──
    var AGENT_WALK_SPEED = 2.0;       // units/sec
    var AGENT_PAUSE_MIN = 8;          // seconds at destination
    var AGENT_PAUSE_MAX = 18;
    var NPC_WALK_SPEED = 1.2;
    var TRAFFIC_INTERVAL_MIN = 6;     // seconds between auto-drives
    var TRAFFIC_INTERVAL_MAX = 14;
    var MAX_ACTIVE_CARS = 3;
    var MAX_NPCS = 10;
    var COLLISION_RADIUS = 1.2;       // minimum distance between entities
    var NPC_COLLISION_RADIUS = 0.8;

    // ── State ──
    var initialized = false;
    var agentStates = {};     // agentId → { state, target, path, pathIndex, pauseUntil, walkPhase }
    var npcEntities = [];     // { mesh, route, routeIndex, speed, direction, active, type }
    var activeTraffic = 0;
    var lastTrafficTime = 0;
    var lastPhase = null;
    var headlightsEnabled = false;

    // ── Road waypoints (grid intersections agents walk between) ──
    var ROAD_WAYPOINTS = [
        { x: 0, z: 0 },     // HQ center
        { x: 0, z: 10 },
        { x: 0, z: 20 },    // lounge
        { x: 10, z: 0 },
        { x: 10, z: 10 },
        { x: 10, z: -15 },  // comms
        { x: 15, z: 10 },   // studio
        { x: -10, z: 0 },
        { x: -10, z: 10 },
        { x: -10, z: -15 }, // security
        { x: -15, z: 10 },  // lab
        { x: 5, z: 15 },    // street
        { x: -8, z: 18 },   // hub
        { x: 12, z: -5 },   // parking
        { x: 0, z: -15 },
        { x: -5, z: 22 },   // park area
    ];

    // Zone positions for destinations
    var ZONES = {
        hq:       { x: 0,   z: 0  },
        studio:   { x: 15,  z: 10 },
        lab:      { x: -15, z: 10 },
        comms:    { x: 10,  z: -15 },
        security: { x: -10, z: -15 },
        lounge:   { x: 0,   z: 20 },
        hub:      { x: -8,  z: 18 },
        parking:  { x: 12,  z: -5 }
    };

    // Agent home zones
    var AGENT_HOMES = {
        sycopa: 'hq', forge: 'studio', hunter: 'hq',
        echo: 'comms', atlas: 'lab', sentinel: 'security'
    };

    // Sidewalk routes for NPCs (paths along sidewalks)
    var SIDEWALK_ROUTES = [
        // East-west sidewalk top
        [{ x: -35, z: 5 }, { x: -15, z: 5 }, { x: 0, z: 5 }, { x: 15, z: 5 }, { x: 35, z: 5 }],
        // East-west sidewalk bottom
        [{ x: 35, z: -5 }, { x: 15, z: -5 }, { x: 0, z: -5 }, { x: -15, z: -5 }, { x: -35, z: -5 }],
        // North-south sidewalk left
        [{ x: -5, z: -30 }, { x: -5, z: -15 }, { x: -5, z: 0 }, { x: -5, z: 15 }, { x: -5, z: 30 }],
        // North-south sidewalk right
        [{ x: 5, z: 30 }, { x: 5, z: 15 }, { x: 5, z: 0 }, { x: 5, z: -15 }, { x: 5, z: -30 }],
        // Park loop
        [{ x: -8, z: 20 }, { x: -3, z: 24 }, { x: -8, z: 25 }, { x: -10, z: 22 }, { x: -8, z: 20 }],
        // Outer ring
        [{ x: -25, z: 15 }, { x: -20, z: 20 }, { x: -10, z: 25 }, { x: 5, z: 25 }, { x: 15, z: 20 }, { x: 20, z: 10 }],
    ];

    // ── Collision System ──
    function getAllEntityPositions() {
        var positions = [];
        // Agents
        if (window.cityApp && window.cityApp.agents) {
            window.cityApp.agents.forEach(function(agent, id) {
                if (agent.group) {
                    positions.push({ x: agent.group.position.x, z: agent.group.position.z, id: 'agent_' + id, radius: COLLISION_RADIUS });
                }
            });
        }
        // NPCs
        npcEntities.forEach(function(npc, i) {
            if (npc.active && npc.mesh) {
                positions.push({ x: npc.mesh.position.x, z: npc.mesh.position.z, id: 'npc_' + i, radius: NPC_COLLISION_RADIUS });
            }
        });
        return positions;
    }

    function checkCollision(x, z, selfId, radius) {
        var positions = getAllEntityPositions();
        for (var i = 0; i < positions.length; i++) {
            var p = positions[i];
            if (p.id === selfId) continue;
            var dx = p.x - x;
            var dz = p.z - z;
            var dist = Math.sqrt(dx * dx + dz * dz);
            if (dist < (radius + p.radius)) {
                return p; // Return the blocking entity
            }
        }
        return null;
    }

    function avoidCollision(currentX, currentZ, targetX, targetZ, selfId, radius) {
        var blocker = checkCollision(targetX, targetZ, selfId, radius);
        if (!blocker) return { x: targetX, z: targetZ, blocked: false };

        // Try perpendicular offset
        var dx = targetX - currentX;
        var dz = targetZ - currentZ;
        var len = Math.sqrt(dx * dx + dz * dz) || 1;

        // Perpendicular directions
        var perpX = -dz / len;
        var perpZ = dx / len;
        var offset = radius * 1.5;

        // Try left
        var leftX = targetX + perpX * offset;
        var leftZ = targetZ + perpZ * offset;
        if (!checkCollision(leftX, leftZ, selfId, radius * 0.8)) {
            return { x: leftX, z: leftZ, blocked: false };
        }

        // Try right
        var rightX = targetX - perpX * offset;
        var rightZ = targetZ - perpZ * offset;
        if (!checkCollision(rightX, rightZ, selfId, radius * 0.8)) {
            return { x: rightX, z: rightZ, blocked: false };
        }

        // Can't avoid — stop and wait
        return { x: currentX, z: currentZ, blocked: true };
    }

    // ── T1: Agent Walking ──
    function initAgentWalking() {
        if (!window.cityApp || !window.cityApp.agents) return;

        window.cityApp.agents.forEach(function(agent, agentId) {
            var home = AGENT_HOMES[agentId] || 'hq';
            agentStates[agentId] = {
                state: 'idle',        // idle | walking | paused
                homeZone: home,
                target: null,         // { x, z }
                pauseUntil: Date.now() + (3000 + Math.random() * 5000), // Stagger start
                walkPhase: 0,         // For leg animation
                lastX: agent.group.position.x,
                lastZ: agent.group.position.z
            };
        });
    }

    function pickAgentDestination(agentId) {
        var state = agentStates[agentId];
        if (!state) return null;

        var phase = getCurrentPhase();
        var zoneKeys = Object.keys(ZONES);

        // Time-aware destination picking
        if (phase === 'night') {
            // At night: mostly go home or HQ
            var nightDests = [state.homeZone, 'hq', 'security'];
            return ZONES[nightDests[Math.floor(Math.random() * nightDests.length)]];
        } else if (phase === 'evening') {
            // Evening: lounge or home
            var eveDests = ['lounge', 'hub', state.homeZone, 'parking'];
            return ZONES[eveDests[Math.floor(Math.random() * eveDests.length)]];
        } else if (phase === 'morning') {
            // Morning: from parking to home zone
            if (Math.random() < 0.6) return ZONES[state.homeZone];
            return ZONES[zoneKeys[Math.floor(Math.random() * zoneKeys.length)]];
        }

        // Daytime: wander freely
        var dest;
        do {
            dest = zoneKeys[Math.floor(Math.random() * zoneKeys.length)];
        } while (ZONES[dest].x === state.lastX && ZONES[dest].z === state.lastZ);
        return ZONES[dest];
    }

    function updateAgentWalking(deltaTime) {
        if (!window.cityApp || !window.cityApp.agents) return;
        var now = Date.now();

        window.cityApp.agents.forEach(function(agent, agentId) {
            var state = agentStates[agentId];
            if (!state) return;
            var group = agent.group;
            if (!group) return;

            if (state.state === 'idle' || state.state === 'paused') {
                // Check if pause is over
                if (now < state.pauseUntil) return;

                // Pick new destination
                var dest = pickAgentDestination(agentId);
                if (!dest) return;

                state.target = { x: dest.x, z: dest.z };
                state.state = 'walking';
                state.walkPhase = 0;

                // Override idle animation while walking
                group.userData._savedIdleAnimation = group.userData.idleAnimation;
                group.userData.idleAnimation = function() {}; // Disable idle bob
            }

            if (state.state === 'walking') {
                var tx = state.target.x;
                var tz = state.target.z;
                var cx = group.position.x;
                var cz = group.position.z;

                var dx = tx - cx;
                var dz = tz - cz;
                var dist = Math.sqrt(dx * dx + dz * dz);

                if (dist < 0.5) {
                    // Arrived
                    group.position.x = tx;
                    group.position.z = tz;
                    state.state = 'paused';
                    state.pauseUntil = now + (AGENT_PAUSE_MIN + Math.random() * (AGENT_PAUSE_MAX - AGENT_PAUSE_MIN)) * 1000;
                    state.lastX = tx;
                    state.lastZ = tz;
                    group.position.y = 0;

                    // Restore idle animation
                    if (group.userData._savedIdleAnimation) {
                        group.userData.idleAnimation = group.userData._savedIdleAnimation;
                    }
                    return;
                }

                // Move toward target
                var step = AGENT_WALK_SPEED * deltaTime;
                var moveX = (dx / dist) * step;
                var moveZ = (dz / dist) * step;

                var nextX = cx + moveX;
                var nextZ = cz + moveZ;

                // Collision avoidance
                var result = avoidCollision(cx, cz, nextX, nextZ, 'agent_' + agentId, COLLISION_RADIUS);
                if (result.blocked) {
                    // Wait a moment then retry
                    state.state = 'paused';
                    state.pauseUntil = now + 1500 + Math.random() * 1500;
                    return;
                }

                group.position.x = result.x;
                group.position.z = result.z;

                // Face direction of movement
                var faceDx = result.x - cx;
                var faceDz = result.z - cz;
                if (Math.abs(faceDx) > 0.01 || Math.abs(faceDz) > 0.01) {
                    group.rotation.y = Math.atan2(faceDx, faceDz);
                }

                // Walking bob animation (leg swing simulation)
                state.walkPhase += deltaTime * 8;
                group.position.y = Math.abs(Math.sin(state.walkPhase)) * 0.08;

                // Animate children to simulate walking (tilt body slightly)
                group.rotation.x = Math.sin(state.walkPhase) * 0.03;
            }
        });
    }

    // ── T2: Auto Traffic Loop ──
    function updateTrafficLoop(now) {
        if (!window.CityVehicles || !window.cityApp) return;

        // Count active movements from the vehicle engine
        var movements = window.CityVehicles.getActiveMovements ? window.CityVehicles.getActiveMovements() : [];
        activeTraffic = movements.length;

        var phase = getCurrentPhase();
        var maxCars = phase === 'night' ? 1 : MAX_ACTIVE_CARS;

        if (activeTraffic >= maxCars) return;

        var interval = (TRAFFIC_INTERVAL_MIN + Math.random() * (TRAFFIC_INTERVAL_MAX - TRAFFIC_INTERVAL_MIN)) * 1000;
        if (now - lastTrafficTime < interval) return;

        lastTrafficTime = now;

        // Pick a random vehicle from CityVehicles internal map
        var vehicleMap = window.CityVehicles.getVehicles ? window.CityVehicles.getVehicles() : null;
        if (!vehicleMap || vehicleMap.size === 0) return;
        var vehicleIds = [];
        vehicleMap.forEach(function(v, id) { vehicleIds.push(id); });

        // Filter to parked vehicles (not currently in activeMovements)
        var available = vehicleIds.filter(function(id) {
            // Check if vehicle is currently moving
            return true; // Let driveToZone handle it
        });

        if (available.length === 0) return;

        var vehicleId = available[Math.floor(Math.random() * available.length)];
        var zoneKeys = Object.keys(ZONES);
        var targetZone = zoneKeys[Math.floor(Math.random() * zoneKeys.length)];

        // Check if destination road is clear of other vehicles
        var targetPos = ZONES[targetZone];
        var vehicleCollision = false;
        vehicleMap.forEach(function(v, id) {
            if (id === vehicleId || !v || !v.position) return;
            var dx = v.position.x - targetPos.x;
            var dz = v.position.z - targetPos.z;
            if (Math.sqrt(dx * dx + dz * dz) < 3) vehicleCollision = true;
        });

        if (vehicleCollision) return; // Don't drive to occupied zone

        try {
            window.CityVehicles.driveToZone(vehicleId, targetZone);
        } catch(e) {
            // Vehicle might not exist or be already moving
        }
    }

    // ── T3: NPC Pedestrians ──
    function createNPCMesh(color, scale) {
        var THREE = window.THREE;
        if (!THREE) return null;

        var g = new THREE.Group();
        scale = scale || 1;

        // Body
        var bodyMat = new THREE.MeshStandardMaterial({ color: color });
        var body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2 * scale, 0.25 * scale, 0.8 * scale, 6),
            bodyMat
        );
        body.position.y = 0.6 * scale;
        body.castShadow = true;
        g.add(body);

        // Head
        var skinMat = new THREE.MeshStandardMaterial({ color: 0xdeb887 });
        var head = new THREE.Mesh(
            new THREE.SphereGeometry(0.15 * scale, 6, 5),
            skinMat
        );
        head.position.y = 1.15 * scale;
        head.castShadow = true;
        g.add(head);

        // Legs (two thin cylinders)
        var legMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
        [[-0.08, 0], [0.08, 0]].forEach(function(offset) {
            var leg = new THREE.Mesh(
                new THREE.CylinderGeometry(0.06 * scale, 0.06 * scale, 0.4 * scale, 4),
                legMat
            );
            leg.position.set(offset[0] * scale, 0.2 * scale, offset[1]);
            leg.castShadow = true;
            leg.userData.isLeg = true;
            g.add(leg);
        });

        return g;
    }

    function spawnNPCs() {
        var scene = window.cityApp && window.cityApp.scene;
        if (!scene || !window.THREE) return;

        var phase = getCurrentPhase();
        var targetCount = phase === 'night' ? 2 : (phase === 'evening' ? 5 : MAX_NPCS);

        // Spawn missing NPCs
        var npcColors = [0x4466aa, 0xaa4444, 0x44aa44, 0x8844aa, 0xaa8844,
                         0x448888, 0x884444, 0x446644, 0x664488, 0x886644];

        while (npcEntities.length < targetCount) {
            var routeIdx = Math.floor(Math.random() * SIDEWALK_ROUTES.length);
            var route = SIDEWALK_ROUTES[routeIdx];
            var colorIdx = npcEntities.length % npcColors.length;

            // Decide if this is a "kid" (smaller, only spawns daytime near park)
            var isKid = phase !== 'night' && phase !== 'evening' && routeIdx === 4 && Math.random() < 0.4;
            var scale = isKid ? 0.6 : 1;

            var mesh = createNPCMesh(npcColors[colorIdx], scale);
            if (!mesh) break;

            var startIdx = Math.floor(Math.random() * route.length);
            mesh.position.set(route[startIdx].x, 0, route[startIdx].z);
            scene.add(mesh);

            npcEntities.push({
                mesh: mesh,
                route: route,
                routeIndex: startIdx,
                speed: NPC_WALK_SPEED * (0.8 + Math.random() * 0.4) * (isKid ? 1.3 : 1),
                active: true,
                walkPhase: Math.random() * Math.PI * 2,
                isKid: isKid,
                type: isKid ? 'kid' : 'pedestrian'
            });
        }

        // Despawn excess NPCs (night mode etc)
        while (npcEntities.length > targetCount) {
            var npc = npcEntities.pop();
            if (npc.mesh && npc.mesh.parent) {
                npc.mesh.parent.remove(npc.mesh);
                npc.mesh.traverse(function(child) {
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) child.material.dispose();
                });
            }
        }
    }

    function updateNPCs(deltaTime) {
        npcEntities.forEach(function(npc, npcIdx) {
            if (!npc.active || !npc.mesh) return;

            var route = npc.route;
            var nextIdx = (npc.routeIndex + 1) % route.length;
            var target = route[nextIdx];

            var cx = npc.mesh.position.x;
            var cz = npc.mesh.position.z;
            var dx = target.x - cx;
            var dz = target.z - cz;
            var dist = Math.sqrt(dx * dx + dz * dz);

            if (dist < 0.5) {
                // Reached waypoint, advance
                npc.routeIndex = nextIdx;

                // If looped and at end, respawn at start
                if (npc.routeIndex === 0 && route[0].x === route[route.length - 1].x) {
                    // Loop route — just continue
                } else if (npc.routeIndex >= route.length - 1) {
                    // Linear route — respawn at start
                    npc.routeIndex = 0;
                    npc.mesh.position.set(route[0].x, 0, route[0].z);
                }
                return;
            }

            var step = npc.speed * deltaTime;
            var moveX = (dx / dist) * step;
            var moveZ = (dz / dist) * step;
            var nextX = cx + moveX;
            var nextZ = cz + moveZ;

            // NPC collision avoidance (lighter than agents)
            var blocker = checkCollision(nextX, nextZ, 'npc_' + npcIdx, NPC_COLLISION_RADIUS);
            if (blocker) {
                // Simple: just slow down and offset sideways slightly
                nextX = cx + moveX * 0.2;
                nextZ = cz + moveZ * 0.2;
                // Slight perpendicular nudge
                nextX += (Math.random() - 0.5) * 0.3;
                nextZ += (Math.random() - 0.5) * 0.3;
            }

            npc.mesh.position.x = nextX;
            npc.mesh.position.z = nextZ;

            // Face movement direction
            if (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) {
                npc.mesh.rotation.y = Math.atan2(dx, dz);
            }

            // Walking animation — bob + leg swing
            npc.walkPhase += deltaTime * 7;
            npc.mesh.position.y = Math.abs(Math.sin(npc.walkPhase)) * 0.04;

            // Leg animation
            npc.mesh.children.forEach(function(child) {
                if (child.userData && child.userData.isLeg) {
                    child.rotation.x = Math.sin(npc.walkPhase) * 0.4;
                }
            });
            // Alternate legs
            var legs = npc.mesh.children.filter(function(c) { return c.userData && c.userData.isLeg; });
            if (legs.length === 2) {
                legs[0].rotation.x = Math.sin(npc.walkPhase) * 0.4;
                legs[1].rotation.x = Math.sin(npc.walkPhase + Math.PI) * 0.4;
            }
        });
    }

    // ── T4: Time-Aware Activities ──
    function getCurrentPhase() {
        if (window.CitySky && window.CitySky.getPhase) {
            return window.CitySky.getPhase();
        }
        // Fallback: derive from real time
        var hour = new Date().getHours();
        if (hour >= 6 && hour < 10) return 'morning';
        if (hour >= 10 && hour < 17) return 'day';
        if (hour >= 17 && hour < 21) return 'evening';
        return 'night';
    }

    function handlePhaseChange(newPhase) {
        if (newPhase === lastPhase) return;
        console.log('[CityLife] Phase changed:', lastPhase, '→', newPhase);
        lastPhase = newPhase;

        // Adjust NPC count based on time
        spawnNPCs();

        // Update headlights
        var needLights = (newPhase === 'night' || newPhase === 'evening');
        if (needLights !== headlightsEnabled) {
            toggleHeadlights(needLights);
            headlightsEnabled = needLights;
        }

        // Night: most agents go home
        if (newPhase === 'night') {
            Object.keys(agentStates).forEach(function(agentId) {
                var state = agentStates[agentId];
                if (state && agentId !== 'sentinel') { // Sentinel patrols at night
                    state.target = ZONES[state.homeZone];
                    state.state = 'walking';
                }
            });
        }
    }

    // ── T5: Vehicle Headlights ──
    function toggleHeadlights(enable) {
        var vehicleMap = window.CityVehicles && window.CityVehicles.getVehicles ? window.CityVehicles.getVehicles() : null;
        if (!vehicleMap) return;
        var THREE = window.THREE;
        if (!THREE) return;

        vehicleMap.forEach(function(vehicle) {
            if (!vehicle) return;

            // Check if headlights already exist
            var existingLight = null;
            vehicle.traverse(function(child) {
                if (child.userData && child.userData.isHeadlight) existingLight = child;
            });

            if (enable && !existingLight) {
                // Add headlights
                var headlight = new THREE.PointLight(0xffffcc, 0.6, 10);
                headlight.position.set(0, 0.5, 1.2);
                headlight.userData.isHeadlight = true;
                vehicle.add(headlight);

                // Visible bulb meshes
                [[-0.3, 0.4, 1.0], [0.3, 0.4, 1.0]].forEach(function(pos) {
                    var bulb = new THREE.Mesh(
                        new THREE.SphereGeometry(0.06, 4, 3),
                        new THREE.MeshStandardMaterial({
                            color: 0xffffcc,
                            emissive: 0xffffcc,
                            emissiveIntensity: 0.8
                        })
                    );
                    bulb.position.set(pos[0], pos[1], pos[2]);
                    bulb.userData.isHeadlight = true;
                    vehicle.add(bulb);
                });

                // Tail lights (red, back)
                [[-0.3, 0.4, -1.0], [0.3, 0.4, -1.0]].forEach(function(pos) {
                    var tail = new THREE.Mesh(
                        new THREE.SphereGeometry(0.05, 4, 3),
                        new THREE.MeshStandardMaterial({
                            color: 0xff2222,
                            emissive: 0xff2222,
                            emissiveIntensity: 0.6
                        })
                    );
                    tail.position.set(pos[0], pos[1], pos[2]);
                    tail.userData.isHeadlight = true;
                    vehicle.add(tail);
                });
            } else if (!enable && existingLight) {
                // Remove headlights
                var toRemove = [];
                vehicle.traverse(function(child) {
                    if (child.userData && child.userData.isHeadlight) toRemove.push(child);
                });
                toRemove.forEach(function(obj) {
                    if (obj.parent) obj.parent.remove(obj);
                    if (obj.geometry) obj.geometry.dispose();
                    if (obj.material) obj.material.dispose();
                    if (obj.dispose) obj.dispose(); // PointLight
                });
            }
        });

        console.log('[CityLife] Headlights', enable ? 'ON' : 'OFF');
    }

    // ── Bench Sitters (daytime park activity) ──
    var benchSitters = [];

    function spawnBenchSitters() {
        var scene = window.cityApp && window.cityApp.scene;
        if (!scene || !window.THREE) return;

        var phase = getCurrentPhase();
        var shouldSit = (phase === 'day' || phase === 'morning');

        if (shouldSit && benchSitters.length === 0) {
            // Park bench positions (from city-world.js park)
            var benchPositions = [
                { x: -7, z: 22, ry: 0 },
                { x: -3, z: 22, ry: Math.PI },
            ];

            benchPositions.forEach(function(bp) {
                var sitter = createNPCMesh(0x6a5acd, 0.9);
                if (!sitter) return;
                sitter.position.set(bp.x, 0.3, bp.z); // Raised to sit on bench
                sitter.rotation.y = bp.ry;
                // Bend legs forward for sitting
                sitter.children.forEach(function(child) {
                    if (child.userData && child.userData.isLeg) {
                        child.rotation.x = -Math.PI / 4;
                        child.position.y -= 0.1;
                    }
                });
                sitter.userData.isBenchSitter = true;
                scene.add(sitter);
                benchSitters.push(sitter);
            });
        } else if (!shouldSit && benchSitters.length > 0) {
            benchSitters.forEach(function(sitter) {
                if (sitter.parent) sitter.parent.remove(sitter);
                sitter.traverse(function(c) {
                    if (c.geometry) c.geometry.dispose();
                    if (c.material) c.material.dispose();
                });
            });
            benchSitters = [];
        }
    }

    // ── Main Update (called from animate loop) ──
    function update(deltaTime) {
        if (!initialized) return;

        var now = Date.now();

        // T1: Agent walking
        updateAgentWalking(deltaTime);

        // T2: Auto traffic
        updateTrafficLoop(now);

        // T3: NPC pedestrians
        updateNPCs(deltaTime);

        // T4: Phase-aware activities (check every second)
        var phase = getCurrentPhase();
        handlePhaseChange(phase);
    }

    // ── Initialization ──
    function init() {
        if (initialized) return;

        var retries = 0;
        function tryInit() {
            if (!window.cityApp || !window.cityApp.scene || !window.cityApp.agents || window.cityApp.agents.size === 0) {
                if (++retries <= 60) setTimeout(tryInit, 500);
                else console.warn('[CityLife] Scene never ready');
                return;
            }

            // T1: Init agent walking
            initAgentWalking();

            // T3: Spawn initial NPCs
            lastPhase = getCurrentPhase();
            spawnNPCs();
            spawnBenchSitters();

            // T5: Check initial headlight state
            var phase = getCurrentPhase();
            if (phase === 'night' || phase === 'evening') {
                toggleHeadlights(true);
                headlightsEnabled = true;
            }

            initialized = true;
            lastTrafficTime = Date.now();
            console.log('[CityLife] Initialized — phase:', lastPhase, '| NPCs:', npcEntities.length);
        }

        tryInit();
    }

    // ── Hook into animate loop ──
    // Patch cityApp.animate to include our update
    function hookIntoAnimateLoop() {
        var retries = 0;
        function tryHook() {
            if (!window.cityApp) {
                if (++retries <= 60) setTimeout(tryHook, 500);
                return;
            }

            // Store reference to be called from the animate loop
            // city-scene.js calls CityVehicles.update(deltaTime) — we piggyback similarly
            var origAnimate = window.cityApp.animate;
            if (origAnimate && !window.cityApp._lifePatched) {
                window.cityApp._lifePatched = true;

                // We can't easily patch ES module method. Instead, use a requestAnimationFrame loop.
                var clock = new THREE.Clock();
                function lifeLoop() {
                    requestAnimationFrame(lifeLoop);
                    var dt = clock.getDelta();
                    if (dt > 0.1) dt = 0.1; // Cap to avoid huge jumps
                    update(dt);
                }
                lifeLoop();
                console.log('[CityLife] Animation loop hooked');
            }
        }
        tryHook();
    }

    // ── Auto-start ──
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() { init(); hookIntoAnimateLoop(); });
    } else {
        init();
        hookIntoAnimateLoop();
    }

    // ── Public API ──
    window.CityLife = {
        init: init,
        update: update,
        getCurrentPhase: getCurrentPhase,
        getNPCCount: function() { return npcEntities.length; },
        getAgentStates: function() { return agentStates; }
    };

})();
