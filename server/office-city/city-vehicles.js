/**
 * Office City Vehicles System
 * Creates procedural low-poly vehicles and manages traffic/parking
 * IIFE - accessed via window.CityVehicles
 */
(function() {
  'use strict';

  var THREE = window.THREE;
  var vehicles = new Map(); // vehicleId -> vehicleObject
  var vehicleAssignments = new Map(); // agentId -> vehicleId
  var activeMovements = []; // array of movement objects
  var roadSpeed = 0.1; // units per frame

  // Vehicle type definitions
  var VEHICLE_TYPES = {
    sports: {
      name: 'Sports Car',
      color: 0xef4444,
      bodySize: [2, 0.5, 1],
      roofSize: [1, 0.4, 0.9],
      wheelRadius: 0.2,
      groundClearance: 0.2
    },
    pickup: {
      name: 'Pickup Truck',
      color: 0x3b82f6,
      bodySize: [2.5, 0.6, 1.1],
      cabSize: [1, 0.5, 1],
      wheelRadius: 0.25,
      groundClearance: 0.25
    },
    suv: {
      name: 'SUV',
      color: 0x06b6d4,
      bodySize: [2.2, 0.7, 1.2],
      wheelRadius: 0.23,
      groundClearance: 0.3
    },
    police: {
      name: 'Police Car',
      color: 0x000000,
      accentColor: 0xffffff,
      bodySize: [2, 0.5, 1],
      wheelRadius: 0.2,
      groundClearance: 0.2
    },
    bicycle: {
      name: 'Bicycle',
      color: 0xec4899,
      wheelRadius: 0.3,
      frameThickness: 0.03
    },
    bus: {
      name: 'Bus',
      color: 0xfbbf24,
      bodySize: [4, 1.2, 1.3],
      wheelRadius: 0.3,
      groundClearance: 0.3
    }
  };

  /**
   * Creates a procedural vehicle of the specified type
   * @param {string} type - Vehicle type key from VEHICLE_TYPES
   * @returns {THREE.Group} Vehicle group ready to add to scene
   */
  function createVehicle(type) {
    if (!THREE) {
      console.error('CityVehicles: THREE.js not available');
      return null;
    }

    var config = VEHICLE_TYPES[type];
    if (!config) {
      console.error('CityVehicles: Unknown vehicle type:', type);
      return null;
    }

    var group = new THREE.Group();
    group.userData.vehicleType = type;
    group.userData.wheels = [];

    try {
      switch (type) {
        case 'sports':
          createSportsCar(group, config);
          break;
        case 'pickup':
          createPickupTruck(group, config);
          break;
        case 'suv':
          createSUV(group, config);
          break;
        case 'police':
          createPoliceCar(group, config);
          break;
        case 'bicycle':
          createBicycle(group, config);
          break;
        case 'bus':
          createBus(group, config);
          break;
        default:
          console.error('CityVehicles: Unhandled vehicle type:', type);
          return null;
      }
    } catch (error) {
      console.error('CityVehicles: Error creating vehicle:', error);
      return null;
    }

    return group;
  }

  /**
   * Creates a sports car (Hunter's ride)
   */
  function createSportsCar(group, config) {
    // Main body
    var bodyGeometry = new THREE.BoxGeometry(config.bodySize[0], config.bodySize[1], config.bodySize[2]);
    var bodyMaterial = new THREE.MeshStandardMaterial({ color: config.color });
    var body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = config.groundClearance + config.bodySize[1] / 2;
    body.castShadow = true;
    group.add(body);

    // Roof/windshield
    var roofGeometry = new THREE.BoxGeometry(config.roofSize[0], config.roofSize[1], config.roofSize[2]);
    var roofMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x222222, 
      transparent: true, 
      opacity: 0.8 
    });
    var roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.y = config.groundClearance + config.bodySize[1] + config.roofSize[1] / 2;
    roof.castShadow = true;
    group.add(roof);

    // Wheels
    addWheels(group, config, config.bodySize);

    // Headlights
    addHeadlights(group, config.bodySize);
  }

  /**
   * Creates a pickup truck (Forge's rig)
   */
  function createPickupTruck(group, config) {
    // Main body/bed
    var bodyGeometry = new THREE.BoxGeometry(config.bodySize[0], config.bodySize[1], config.bodySize[2]);
    var bodyMaterial = new THREE.MeshStandardMaterial({ color: config.color });
    var body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = config.groundClearance + config.bodySize[1] / 2;
    body.castShadow = true;
    group.add(body);

    // Cab (positioned forward)
    var cabGeometry = new THREE.BoxGeometry(config.cabSize[0], config.cabSize[1], config.cabSize[2]);
    var cabMaterial = new THREE.MeshStandardMaterial({ color: config.color });
    var cab = new THREE.Mesh(cabGeometry, cabMaterial);
    cab.position.set(config.bodySize[0] / 2 - config.cabSize[0] / 2, 
                     config.groundClearance + config.cabSize[1] / 2, 0);
    cab.castShadow = true;
    group.add(cab);

    // Bed side walls
    var wallThickness = 0.1;
    var wallHeight = 0.3;
    var leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(config.bodySize[0] * 0.6, wallHeight, wallThickness),
      bodyMaterial
    );
    leftWall.position.set(-config.bodySize[0] * 0.15, 
                         config.groundClearance + config.bodySize[1] + wallHeight / 2,
                         config.bodySize[2] / 2);
    leftWall.castShadow = true;
    group.add(leftWall);

    var rightWall = leftWall.clone();
    rightWall.position.z = -config.bodySize[2] / 2;
    group.add(rightWall);

    // Wheels
    addWheels(group, config, config.bodySize);
    addHeadlights(group, config.bodySize);
  }

  /**
   * Creates an SUV (Atlas)
   */
  function createSUV(group, config) {
    // Main body
    var bodyGeometry = new THREE.BoxGeometry(config.bodySize[0], config.bodySize[1], config.bodySize[2]);
    var bodyMaterial = new THREE.MeshStandardMaterial({ color: config.color });
    var body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = config.groundClearance + config.bodySize[1] / 2;
    body.castShadow = true;
    group.add(body);

    // Roof rack
    var rackGeometry = new THREE.BoxGeometry(config.bodySize[0] * 0.8, 0.05, config.bodySize[2] * 0.6);
    var rackMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
    var rack = new THREE.Mesh(rackGeometry, rackMaterial);
    rack.position.y = config.groundClearance + config.bodySize[1] + 0.1;
    rack.castShadow = true;
    group.add(rack);

    // Wheels (higher clearance)
    addWheels(group, config, config.bodySize);
    addHeadlights(group, config.bodySize);
  }

  /**
   * Creates a police car (Sentinel)
   */
  function createPoliceCar(group, config) {
    // Main body (black)
    var bodyGeometry = new THREE.BoxGeometry(config.bodySize[0], config.bodySize[1], config.bodySize[2]);
    var bodyMaterial = new THREE.MeshStandardMaterial({ color: config.color });
    var body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = config.groundClearance + config.bodySize[1] / 2;
    body.castShadow = true;
    group.add(body);

    // White stripe
    var stripeGeometry = new THREE.BoxGeometry(config.bodySize[0], config.bodySize[1] * 0.3, config.bodySize[2] + 0.01);
    var stripeMaterial = new THREE.MeshStandardMaterial({ color: config.accentColor });
    var stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
    stripe.position.y = config.groundClearance + config.bodySize[1] * 0.3;
    group.add(stripe);

    // Light bar on roof
    var lightBarGeometry = new THREE.BoxGeometry(0.8, 0.15, 0.3);
    var lightBarMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    var lightBar = new THREE.Mesh(lightBarGeometry, lightBarMaterial);
    lightBar.position.y = config.groundClearance + config.bodySize[1] + 0.1;
    lightBar.castShadow = true;
    group.add(lightBar);

    // Red and blue lights
    var redLight = new THREE.PointLight(0xff0000, 1, 10);
    redLight.position.set(-0.2, config.groundClearance + config.bodySize[1] + 0.2, 0);
    group.add(redLight);

    var blueLight = new THREE.PointLight(0x0000ff, 1, 10);
    blueLight.position.set(0.2, config.groundClearance + config.bodySize[1] + 0.2, 0);
    group.add(blueLight);

    // Wheels
    addWheels(group, config, config.bodySize);
    addHeadlights(group, config.bodySize);
  }

  /**
   * Creates a bicycle (Echo)
   */
  function createBicycle(group, config) {
    var frameMaterial = new THREE.MeshStandardMaterial({ color: config.color });

    // Main frame triangle
    var frameGeometry = new THREE.CylinderGeometry(config.frameThickness, config.frameThickness, 1.2);
    
    // Top tube
    var topTube = new THREE.Mesh(frameGeometry, frameMaterial);
    topTube.rotation.z = Math.PI / 6;
    topTube.position.set(0, 0.6, 0);
    topTube.castShadow = true;
    group.add(topTube);

    // Down tube
    var downTube = topTube.clone();
    downTube.rotation.z = -Math.PI / 6;
    downTube.position.y = 0.3;
    group.add(downTube);

    // Seat post
    var seatPost = new THREE.Mesh(
      new THREE.CylinderGeometry(config.frameThickness, config.frameThickness, 0.5),
      frameMaterial
    );
    seatPost.position.set(-0.5, 0.8, 0);
    seatPost.castShadow = true;
    group.add(seatPost);

    // Handlebars
    var handlebars = new THREE.Mesh(
      new THREE.CylinderGeometry(config.frameThickness * 0.7, config.frameThickness * 0.7, 0.6),
      frameMaterial
    );
    handlebars.rotation.z = Math.PI / 2;
    handlebars.position.set(0.6, 0.7, 0);
    handlebars.castShadow = true;
    group.add(handlebars);

    // Wheels (using TorusGeometry for thin rings)
    var wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    
    var frontWheel = new THREE.Mesh(
      new THREE.TorusGeometry(config.wheelRadius, 0.03, 8, 16),
      wheelMaterial
    );
    frontWheel.position.set(0.8, config.wheelRadius, 0);
    frontWheel.rotation.y = Math.PI / 2;
    frontWheel.castShadow = true;
    group.add(frontWheel);
    group.userData.wheels.push(frontWheel);

    var rearWheel = frontWheel.clone();
    rearWheel.position.x = -0.8;
    group.add(rearWheel);
    group.userData.wheels.push(rearWheel);
  }

  /**
   * Creates a bus (Deploy vehicle)
   */
  function createBus(group, config) {
    // Main body
    var bodyGeometry = new THREE.BoxGeometry(config.bodySize[0], config.bodySize[1], config.bodySize[2]);
    var bodyMaterial = new THREE.MeshStandardMaterial({ color: config.color });
    var body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = config.groundClearance + config.bodySize[1] / 2;
    body.castShadow = true;
    group.add(body);

    // Windows along sides (emissive panels)
    var windowMaterial = new THREE.MeshStandardMaterial({
      color: 0x87ceeb,
      emissive: 0x87ceeb,
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.7
    });

    // Side windows
    for (var i = 0; i < 6; i++) {
      var window = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.3, 0.02),
        windowMaterial
      );
      window.position.set(
        -config.bodySize[0] / 2 + 0.7 + i * 0.5,
        config.groundClearance + config.bodySize[1] * 0.7,
        config.bodySize[2] / 2 + 0.01
      );
      group.add(window);

      var windowOther = window.clone();
      windowOther.position.z = -config.bodySize[2] / 2 - 0.01;
      group.add(windowOther);
    }

    // "DEPLOY" sign on front
    var signGeometry = new THREE.BoxGeometry(1, 0.3, 0.05);
    var signMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x000000,
      emissive: 0x333333,
      emissiveIntensity: 0.1
    });
    var sign = new THREE.Mesh(signGeometry, signMaterial);
    sign.position.set(config.bodySize[0] / 2 + 0.03, 
                     config.groundClearance + config.bodySize[1] * 0.8, 0);
    group.add(sign);

    // Wheels (6 wheels for bus)
    addBusWheels(group, config);
    addHeadlights(group, config.bodySize);
  }

  /**
   * Adds 4 wheels to a vehicle
   */
  function addWheels(group, config, bodySize) {
    var wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    var wheelGeometry = new THREE.CylinderGeometry(config.wheelRadius, config.wheelRadius, 0.15, 8);

    var wheelPositions = [
      [bodySize[0] / 2 - 0.3, config.wheelRadius, bodySize[2] / 2 + 0.1],
      [bodySize[0] / 2 - 0.3, config.wheelRadius, -bodySize[2] / 2 - 0.1],
      [-bodySize[0] / 2 + 0.3, config.wheelRadius, bodySize[2] / 2 + 0.1],
      [-bodySize[0] / 2 + 0.3, config.wheelRadius, -bodySize[2] / 2 - 0.1]
    ];

    wheelPositions.forEach(function(pos) {
      var wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.position.set(pos[0], pos[1], pos[2]);
      wheel.rotation.z = Math.PI / 2;
      wheel.castShadow = true;
      group.add(wheel);
      group.userData.wheels.push(wheel);
    });
  }

  /**
   * Adds 6 wheels to a bus
   */
  function addBusWheels(group, config) {
    var wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    var wheelGeometry = new THREE.CylinderGeometry(config.wheelRadius, config.wheelRadius, 0.2, 8);

    var wheelPositions = [
      [config.bodySize[0] / 2 - 0.5, config.wheelRadius, config.bodySize[2] / 2 + 0.15],
      [config.bodySize[0] / 2 - 0.5, config.wheelRadius, -config.bodySize[2] / 2 - 0.15],
      [0, config.wheelRadius, config.bodySize[2] / 2 + 0.15],
      [0, config.wheelRadius, -config.bodySize[2] / 2 - 0.15],
      [-config.bodySize[0] / 2 + 0.5, config.wheelRadius, config.bodySize[2] / 2 + 0.15],
      [-config.bodySize[0] / 2 + 0.5, config.wheelRadius, -config.bodySize[2] / 2 - 0.15]
    ];

    wheelPositions.forEach(function(pos) {
      var wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.position.set(pos[0], pos[1], pos[2]);
      wheel.rotation.z = Math.PI / 2;
      wheel.castShadow = true;
      group.add(wheel);
      group.userData.wheels.push(wheel);
    });
  }

  /**
   * Adds headlights to a vehicle
   */
  function addHeadlights(group, bodySize) {
    var headlightMaterial = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfef08a,
      emissiveIntensity: 0.5
    });

    var leftHeadlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.08),
      headlightMaterial
    );
    leftHeadlight.position.set(bodySize[0] / 2 + 0.05, bodySize[1] * 0.7, bodySize[2] / 3);
    group.add(leftHeadlight);

    var rightHeadlight = leftHeadlight.clone();
    rightHeadlight.position.z = -bodySize[2] / 3;
    group.add(rightHeadlight);
  }

  /**
   * Spawns all vehicles and parks them at appropriate zones
   */
  function spawnVehicles() {
    if (!window.cityApp || !window.cityApp.scene) {
      console.error('CityVehicles: cityApp.scene not ready');
      return;
    }

    // Clear existing vehicles
    vehicles.forEach(function(vehicle) {
      if (vehicle.parent) {
        vehicle.parent.remove(vehicle);
      }
    });
    vehicles.clear();

    // Vehicle assignments from CITY_AGENTS
    var assignments = {
      forge: 'pickup',
      hunter: 'sports', 
      echo: 'bicycle',
      atlas: 'suv',
      sentinel: 'police'
    };

    // Create and spawn vehicles
    Object.keys(assignments).forEach(function(agentId) {
      var vehicleType = assignments[agentId];
      var vehicle = createVehicle(vehicleType);
      
      if (vehicle) {
        var vehicleId = agentId + '_' + vehicleType;
        vehicle.userData.vehicleId = vehicleId;
        vehicle.userData.assignedAgent = agentId;
        
        vehicles.set(vehicleId, vehicle);
        vehicleAssignments.set(agentId, vehicleId);
        
        // Park at parking zone initially
        parkVehicle(vehicleId, 'parking');
        
        window.cityApp.scene.add(vehicle);
      }
    });

    // Create deploy bus
    var bus = createVehicle('bus');
    if (bus) {
      bus.userData.vehicleId = 'deploy_bus';
      vehicles.set('deploy_bus', bus);
      parkVehicle('deploy_bus', 'street');
      window.cityApp.scene.add(bus);
    }

    console.log('🚗 City vehicles spawned:', vehicles.size);
  }

  /**
   * Assigns a vehicle to an agent
   */
  function assignVehicleToAgent(agentId) {
    var vehicleId = vehicleAssignments.get(agentId);
    if (!vehicleId) {
      console.warn('CityVehicles: No vehicle assigned to agent:', agentId);
      return null;
    }
    return vehicleId;
  }

  /**
   * Parks a vehicle at the specified zone
   */
  function parkVehicle(vehicleId, zone) {
    var vehicle = vehicles.get(vehicleId);
    if (!vehicle || !window.cityApp) {
      return;
    }

    // Zone positions from ZONE_POSITIONS in city-world.js
    var zonePositions = {
      hq: { x: 0, z: 0 },
      studio: { x: 15, z: 10 },
      lab: { x: -15, z: 10 },
      comms: { x: 10, z: -15 },
      security: { x: -10, z: -15 },
      lounge: { x: 0, z: 20 },
      hub: { x: -8, z: 18 },
      street: { x: 5, z: 15 },
      parking: { x: 12, z: -5 }
    };

    var targetPos = zonePositions[zone];
    if (!targetPos) {
      console.warn('CityVehicles: Unknown zone:', zone);
      return;
    }

    // Add some randomness to parking positions
    var offsetX = (Math.random() - 0.5) * 4;
    var offsetZ = (Math.random() - 0.5) * 4;
    
    vehicle.position.set(
      targetPos.x + offsetX,
      0,
      targetPos.z + offsetZ
    );

    // Random parking orientation
    vehicle.rotation.y = Math.random() * Math.PI * 2;
  }

  /**
   * Drives a vehicle to the target zone
   */
  function driveToZone(vehicleId, targetZone) {
    var vehicle = vehicles.get(vehicleId);
    if (!vehicle) {
      console.warn('CityVehicles: Vehicle not found:', vehicleId);
      return;
    }

    var zonePositions = {
      hq: { x: 0, z: 0 },
      studio: { x: 15, z: 10 },
      lab: { x: -15, z: 10 },
      comms: { x: 10, z: -15 },
      security: { x: -10, z: -15 },
      lounge: { x: 0, z: 20 },
      hub: { x: -8, z: 18 },
      street: { x: 5, z: 15 },
      parking: { x: 12, z: -5 }
    };

    var targetPos = zonePositions[targetZone];
    if (!targetPos) {
      console.warn('CityVehicles: Unknown target zone:', targetZone);
      return;
    }

    // Remove any existing movement for this vehicle
    activeMovements = activeMovements.filter(function(movement) {
      return movement.vehicleId !== vehicleId;
    });

    // Create new movement
    var startPos = {
      x: vehicle.position.x,
      y: vehicle.position.y,
      z: vehicle.position.z
    };

    // Add some offset to target position
    var offsetX = (Math.random() - 0.5) * 3;
    var offsetZ = (Math.random() - 0.5) * 3;
    var endPos = {
      x: targetPos.x + offsetX,
      y: 0,
      z: targetPos.z + offsetZ
    };

    var movement = {
      vehicleId: vehicleId,
      startPos: startPos,
      endPos: endPos,
      progress: 0,
      speed: roadSpeed
    };

    activeMovements.push(movement);
  }

  /**
   * Updates all vehicles - called each frame
   */
  function updateVehicles(deltaTime) {
    // Update active movements
    for (var i = activeMovements.length - 1; i >= 0; i--) {
      var movement = activeMovements[i];
      var vehicle = vehicles.get(movement.vehicleId);
      
      if (!vehicle) {
        activeMovements.splice(i, 1);
        continue;
      }

      // Update progress
      movement.progress += movement.speed * deltaTime * 60; // Normalize for 60fps
      movement.progress = Math.min(movement.progress, 1);

      // Lerp position (move X first, then Z - road grid)
      var currentPos = vehicle.position;
      if (movement.progress < 0.5) {
        // First half: move along X
        var xProgress = movement.progress * 2;
        currentPos.x = movement.startPos.x + (movement.endPos.x - movement.startPos.x) * xProgress;
        currentPos.z = movement.startPos.z;
      } else {
        // Second half: move along Z
        var zProgress = (movement.progress - 0.5) * 2;
        currentPos.x = movement.endPos.x;
        currentPos.z = movement.startPos.z + (movement.endPos.z - movement.startPos.z) * zProgress;
      }

      // Calculate direction for rotation
      var direction = new THREE.Vector3();
      if (movement.progress < 0.5) {
        direction.set(movement.endPos.x - movement.startPos.x, 0, 0);
      } else {
        direction.set(0, 0, movement.endPos.z - movement.startPos.z);
      }
      
      if (direction.length() > 0) {
        direction.normalize();
        vehicle.lookAt(vehicle.position.x + direction.x, vehicle.position.y, vehicle.position.z + direction.z);
      }

      // Rotate wheels
      if (vehicle.userData.wheels && vehicle.userData.wheels.length > 0) {
        addWheelRotation(vehicle, movement.speed);
      }

      // Remove completed movements
      if (movement.progress >= 1) {
        activeMovements.splice(i, 1);
      }
    }
  }

  /**
   * Rotates vehicle wheels based on movement speed
   */
  function addWheelRotation(vehicle, speed) {
    if (!vehicle.userData.wheels) return;

    var rotationAmount = speed * 2; // Adjust wheel rotation speed
    vehicle.userData.wheels.forEach(function(wheel) {
      if (vehicle.userData.vehicleType === 'bicycle') {
        wheel.rotation.y += rotationAmount;
      } else {
        wheel.rotation.x += rotationAmount;
      }
    });
  }

  // Expose public API
  window.CityVehicles = {
    create: createVehicle,
    spawn: spawnVehicles,
    driveToZone: driveToZone,
    update: updateVehicles,
    assignVehicleToAgent: assignVehicleToAgent,
    parkVehicle: parkVehicle,
    getVehicles: function() { return vehicles; },
    getActiveMovements: function() { return activeMovements; },
    VEHICLE_TYPES: VEHICLE_TYPES
  };

})();