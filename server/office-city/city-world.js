/**
 * Office City World Generator
 * Creates a complete low-poly 3D city for AI agent workspace
 * IIFE - accessed via window.CityWorld
 */
(function() {
  'use strict';

  // Zone position constants
  var ZONE_POSITIONS = {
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

  /**
   * Create procedural window texture for buildings
   */
  function createWindowTexture(width, height, rows, cols, windowColor, wallColor, litRatio) {
    var canvas = document.createElement('canvas');
    canvas.width = width || 256;
    canvas.height = height || 512;
    var ctx = canvas.getContext('2d');
    
    // Wall base
    ctx.fillStyle = wallColor || '#1a3a5e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    var windowW = canvas.width / (cols * 1.5);
    var windowH = canvas.height / (rows * 1.5);
    var padX = (canvas.width - cols * windowW) / (cols + 1);
    var padY = (canvas.height - rows * windowH) / (rows + 1);
    
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = padX + c * (windowW + padX);
        var y = padY + r * (windowH + padY);
        var lit = Math.random() < (litRatio || 0.7);
        ctx.fillStyle = lit ? (windowColor || '#88ccff') : '#2a4a6e';
        ctx.fillRect(x, y, windowW, windowH);
        // Window frame
        ctx.strokeStyle = '#0a1a2e';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, windowW, windowH);
      }
    }
    
    return new window.THREE.CanvasTexture(canvas);
  }

  /**
   * Main city world creation function
   * Called when window.cityApp is ready
   */
  function createCityWorld() {
    if (!window.cityApp || !window.cityApp.scene) {
      console.error('CityWorld: cityApp.scene not ready');
      return;
    }

    var scene = window.cityApp.scene;
    var THREE = window.THREE;

    // Initialize buildings registry if not exists
    if (!window.cityApp.buildings) {
      window.cityApp.buildings = new Map();
    }

    console.log('🏙️ Building Office City...');

    // Create all city elements
    createStreetGrid(scene, THREE);
    createBuildings(scene, THREE);
    createStreetFurniture(scene, THREE);
    createCityPark(scene, THREE);
    createZoneMarkers(scene, THREE);

    console.log('✅ Office City complete');
  }

  /**
   * Create the street grid system
   */
  function createStreetGrid(scene, THREE) {
    var roadMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x333333,
      roughness: 0.8,
      metalness: 0.1
    });

    var sidewalkMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x555555,
      roughness: 0.6
    });

    var lineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var yellowLineMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });

    // Main road (X axis)
    var mainRoad = new THREE.Mesh(
      new THREE.BoxGeometry(50, 0.1, 4),
      roadMaterial
    );
    mainRoad.position.set(0, 0.02, 0);
    mainRoad.receiveShadow = true;
    scene.add(mainRoad);

    // Cross road (Z axis)
    var crossRoad = new THREE.Mesh(
      new THREE.BoxGeometry(4, 0.1, 50),
      roadMaterial
    );
    crossRoad.position.set(0, 0.02, 0);
    crossRoad.receiveShadow = true;
    scene.add(crossRoad);

    // Secondary roads
    var roads = [
      { x: 15, z: 0, width: 3, length: 50, rotation: 0 },
      { x: -15, z: 0, width: 3, length: 50, rotation: 0 },
      { x: 0, z: 15, width: 50, length: 3, rotation: Math.PI/2 },
      { x: 0, z: -15, width: 50, length: 3, rotation: Math.PI/2 }
    ];

    roads.forEach(function(road) {
      var mesh = new THREE.Mesh(
        new THREE.BoxGeometry(road.length, 0.1, road.width),
        roadMaterial
      );
      mesh.position.set(road.x, 0.02, road.z);
      mesh.rotation.y = road.rotation;
      mesh.receiveShadow = true;
      scene.add(mesh);
    });

    // Road markings - dashed white lines
    createRoadMarkings(scene, THREE, lineMaterial, yellowLineMaterial);

    // Sidewalks along main roads
    createSidewalks(scene, THREE, sidewalkMaterial);
  }

  /**
   * Create road markings and center lines
   */
  function createRoadMarkings(scene, THREE, lineMaterial, yellowLineMaterial) {
    // Main road center line (yellow dashes)
    for (var i = -20; i <= 20; i += 4) {
      var dash = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.01, 0.2),
        yellowLineMaterial
      );
      dash.position.set(i, 0.03, 0);
      scene.add(dash);
    }

    // Cross road center line (yellow dashes)
    for (var j = -20; j <= 20; j += 4) {
      var dash = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.01, 2),
        yellowLineMaterial
      );
      dash.position.set(0, 0.03, j);
      scene.add(dash);
    }

    // White lane markings on main roads
    var lanePositions = [-1.5, 1.5];
    lanePositions.forEach(function(offset) {
      for (var k = -20; k <= 20; k += 3) {
        var marking = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.01, 0.15),
          lineMaterial
        );
        marking.position.set(k, 0.03, offset);
        scene.add(marking);
      }
    });
  }

  /**
   * Create sidewalks along roads
   */
  function createSidewalks(scene, THREE, sidewalkMaterial) {
    var sidewalks = [
      // Main road sidewalks
      { x: 0, z: 3, width: 50, depth: 2 },
      { x: 0, z: -3, width: 50, depth: 2 },
      // Cross road sidewalks
      { x: 3, z: 0, width: 2, depth: 50 },
      { x: -3, z: 0, width: 2, depth: 50 }
    ];

    sidewalks.forEach(function(walk) {
      var mesh = new THREE.Mesh(
        new THREE.BoxGeometry(walk.width, 0.1, walk.depth),
        sidewalkMaterial
      );
      mesh.position.set(walk.x, 0.05, walk.z);
      mesh.receiveShadow = true;
      scene.add(mesh);
    });
  }

  /**
   * Create all buildings in their designated zones
   */
  function createBuildings(scene, THREE) {
    // HQ Tower
    var hqGroup = createHQTower(scene, THREE);
    hqGroup.userData.buildingName = 'HQ Tower';
    hqGroup.userData.zone = 'hq';
    window.cityApp.buildings.set('hq', { 
      group: hqGroup, zone: 'hq', name: 'HQ Tower', icon: '🏢' 
    });

    // Dev Studio
    var studioGroup = createDevStudio(scene, THREE);
    studioGroup.userData.buildingName = 'Dev Studio';
    studioGroup.userData.zone = 'studio';
    window.cityApp.buildings.set('studio', { 
      group: studioGroup, zone: 'studio', name: 'Dev Studio', icon: '💻' 
    });

    // Analytics Lab
    var labGroup = createAnalyticsLab(scene, THREE);
    labGroup.userData.buildingName = 'Analytics Lab';
    labGroup.userData.zone = 'lab';
    window.cityApp.buildings.set('lab', { 
      group: labGroup, zone: 'lab', name: 'Analytics Lab', icon: '📊' 
    });

    // Comms Tower
    var commsGroup = createCommsTower(scene, THREE);
    commsGroup.userData.buildingName = 'Comms Tower';
    commsGroup.userData.zone = 'comms';
    window.cityApp.buildings.set('comms', { 
      group: commsGroup, zone: 'comms', name: 'Comms Tower', icon: '📡' 
    });

    // Security Office
    var securityGroup = createSecurityOffice(scene, THREE);
    securityGroup.userData.buildingName = 'Security Office';
    securityGroup.userData.zone = 'security';
    window.cityApp.buildings.set('security', { 
      group: securityGroup, zone: 'security', name: 'Security Office', icon: '🔐' 
    });

    // Break Room / Lounge
    var loungeGroup = createLounge(scene, THREE);
    loungeGroup.userData.buildingName = 'Break Room';
    loungeGroup.userData.zone = 'lounge';
    window.cityApp.buildings.set('lounge', { 
      group: loungeGroup, zone: 'lounge', name: 'Break Room', icon: '☕' 
    });

    // Innovation Hub
    var hubGroup = createInnovationHub(scene, THREE);
    hubGroup.userData.buildingName = 'Innovation Hub';
    hubGroup.userData.zone = 'hub';
    window.cityApp.buildings.set('hub', { 
      group: hubGroup, zone: 'hub', name: 'Innovation Hub', icon: '💡' 
    });

    // Parking Lot
    var parkingGroup = createParkingLot(scene, THREE);
    parkingGroup.userData.buildingName = 'Parking Lot';
    parkingGroup.userData.zone = 'parking';
    window.cityApp.buildings.set('parking', { 
      group: parkingGroup, zone: 'parking', name: 'Parking Lot', icon: '🚗' 
    });
  }

  /**
   * Create HQ Tower - tall blue glass building
   */
  function createHQTower(scene, THREE) {
    var group = new THREE.Group();
    var pos = ZONE_POSITIONS.hq;

    // Window textures for front/back
    var winTex = createWindowTexture(256, 512, 8, 3, '#88ccff', '#1a3a5e', 0.75);
    var sideMat = new THREE.MeshStandardMaterial({ color: 0x1a3a5e, metalness: 0.8, roughness: 0.2 });
    var windowMat = new THREE.MeshStandardMaterial({ map: winTex, metalness: 0.6, roughness: 0.3 });
    var topMat = new THREE.MeshStandardMaterial({ color: 0x0f2540, metalness: 0.9, roughness: 0.1 });

    // Main tower with per-face materials [+x, -x, +y, -y, +z, -z]
    var tower = new THREE.Mesh(
      new THREE.BoxGeometry(5, 14, 5),
      [sideMat, sideMat, topMat, topMat, windowMat, windowMat]
    );
    tower.position.set(0, 7, 0);
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);

    // Penthouse floor (setback)
    var penthouse = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 2, 3.5),
      [sideMat, sideMat, topMat, topMat, windowMat, windowMat]
    );
    penthouse.position.set(0, 15, 0);
    penthouse.castShadow = true;
    group.add(penthouse);

    // Entrance canopy
    var canopyMat = new THREE.MeshStandardMaterial({ color: 0x2a4a6e, metalness: 0.5 });
    var canopy = new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 2), canopyMat);
    canopy.position.set(0, 3, 3.5);
    canopy.castShadow = true;
    group.add(canopy);
    // Canopy supports
    var supportMat = new THREE.MeshStandardMaterial({ color: 0x555555 });
    [[-2.5, 1.5, 4.2], [2.5, 1.5, 4.2]].forEach(function(sp) {
      var s = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3), supportMat);
      s.position.set(sp[0], sp[1], sp[2]);
      group.add(s);
    });

    // Antenna array
    var antennaMat = new THREE.MeshStandardMaterial({ color: 0x666666 });
    [[0, 17, 0, 3], [-0.8, 16.5, 0.5, 2], [0.8, 16.5, -0.5, 1.5]].forEach(function(a) {
      var ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, a[3]), antennaMat);
      ant.position.set(a[0], a[1], a[2]);
      ant.castShadow = true;
      group.add(ant);
    });

    // Rooftop blinking light
    var lightBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.15),
      new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.8 })
    );
    lightBulb.position.set(0, 18.5, 0);
    group.add(lightBulb);

    group.position.set(pos.x, 0, pos.z);
    scene.add(group);
    return group;
  }

  /**
   * Create Dev Studio - modern green glass building
   */
  function createDevStudio(scene, THREE) {
    var group = new THREE.Group();
    var pos = ZONE_POSITIONS.studio;

    var winTex = createWindowTexture(256, 256, 3, 4, '#66ff88', '#1a4a2e', 0.8);
    var sideMat = new THREE.MeshStandardMaterial({ color: 0x1a4a2e, metalness: 0.6, roughness: 0.3 });
    var windowMat = new THREE.MeshStandardMaterial({ map: winTex, metalness: 0.5, roughness: 0.3 });
    var topMat = new THREE.MeshStandardMaterial({ color: 0x0f3a1e, metalness: 0.5 });

    // Main building
    var building = new THREE.Mesh(
      new THREE.BoxGeometry(7, 5, 6),
      [windowMat, windowMat, topMat, topMat, windowMat, windowMat]
    );
    building.position.set(0, 2.5, 0);
    building.castShadow = true;
    building.receiveShadow = true;
    group.add(building);

    // Sloped roof (rotated box)
    var roofMat = new THREE.MeshStandardMaterial({ color: 0x2a5a3e, metalness: 0.3 });
    var roof = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.3, 7), roofMat);
    roof.position.set(0, 5.3, 0);
    roof.rotation.x = -0.15;
    roof.castShadow = true;
    group.add(roof);

    // AC units on roof
    var acMat = new THREE.MeshStandardMaterial({ color: 0x888888 });
    [[-2, 5.6, -1.5], [2, 5.6, 1.5], [0, 5.6, -2]].forEach(function(p) {
      var ac = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1), acMat);
      ac.position.set(p[0], p[1], p[2]);
      ac.castShadow = true;
      group.add(ac);
    });

    // Code screen panels (holographic green)
    var screenMat = new THREE.MeshStandardMaterial({
      color: 0x00ff00, emissive: 0x00ff00, emissiveIntensity: 0.3
    });
    var screen = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 0.1), screenMat);
    screen.position.set(0, 3, 3.05);
    group.add(screen);

    // Side entrance
    var doorMat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8 });
    var door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.1), doorMat);
    door.position.set(-3.55, 1.1, 0);
    door.rotation.y = Math.PI / 2;
    group.add(door);

    group.position.set(pos.x, 0, pos.z);
    scene.add(group);
    return group;
  }

  /**
   * Create Analytics Lab - cylindrical steel tower
   */
  function createAnalyticsLab(scene, THREE) {
    var group = new THREE.Group();
    var pos = ZONE_POSITIONS.lab;

    var labMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a5568,
      metalness: 0.7,
      roughness: 0.4
    });

    var tower = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 3, 7, 8),
      labMaterial
    );
    tower.position.set(0, 3.5, 0);
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);

    // Satellite dish
    var dishMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc });
    var dishBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 1),
      dishMaterial
    );
    dishBase.position.set(0, 8, 0);
    dishBase.castShadow = true;
    group.add(dishBase);

    var dish = new THREE.Mesh(
      new THREE.ConeGeometry(1.5, 0.3, 8),
      dishMaterial
    );
    dish.position.set(0, 8.5, 0);
    dish.rotation.x = Math.PI;
    dish.castShadow = true;
    group.add(dish);

    // Data screens
    var dataMaterial = new THREE.MeshStandardMaterial({
      color: 0x0088ff,
      emissive: 0x0088ff,
      emissiveIntensity: 0.3
    });

    for (var i = 0; i < 4; i++) {
      var angle = (i / 4) * Math.PI * 2;
      var screen = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1, 0.1),
        dataMaterial
      );
      screen.position.set(
        Math.cos(angle) * 3.1,
        2 + i * 1.2,
        Math.sin(angle) * 3.1
      );
      screen.rotation.y = angle;
      group.add(screen);
    }

    group.position.set(pos.x, 0, pos.z);
    scene.add(group);
    return group;
  }

  /**
   * Create Comms Tower - red brick with antenna
   */
  function createCommsTower(scene, THREE) {
    var group = new THREE.Group();
    var pos = ZONE_POSITIONS.comms;

    var brickMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      roughness: 0.8,
      metalness: 0.1
    });

    var tower = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 8, 2.5),
      brickMaterial
    );
    tower.position.set(0, 4, 0);
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);

    // Radio antenna
    var antennaMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    var antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 6),
      antennaMaterial
    );
    antenna.position.set(0, 11, 0);
    antenna.castShadow = true;
    group.add(antenna);

    // Blinking red light
    var redLight = new THREE.PointLight(0xff0000, 1, 20);
    redLight.position.set(0, 14, 0);
    group.add(redLight);

    // Small red sphere for the light
    var lightBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.2),
      new THREE.MeshStandardMaterial({ 
        color: 0xff0000,
        emissive: 0xff0000,
        emissiveIntensity: 0.5 
      })
    );
    lightBulb.position.set(0, 14, 0);
    group.add(lightBulb);

    // Broadcasting dish
    var dishMaterial = new THREE.MeshStandardMaterial({ color: 0xdddddd });
    var broadcastDish = new THREE.Mesh(
      new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2),
      dishMaterial
    );
    broadcastDish.position.set(1.5, 6, 0);
    broadcastDish.rotation.z = -Math.PI / 4;
    broadcastDish.castShadow = true;
    group.add(broadcastDish);

    group.position.set(pos.x, 0, pos.z);
    scene.add(group);
    return group;
  }

  /**
   * Create Security Office - bunker style with watchtower
   */
  function createSecurityOffice(scene, THREE) {
    var group = new THREE.Group();
    var pos = ZONE_POSITIONS.security;

    var concreteMaterial = new THREE.MeshStandardMaterial({
      color: 0x374151,
      roughness: 0.9,
      metalness: 0.1
    });

    // Main bunker
    var bunker = new THREE.Mesh(
      new THREE.BoxGeometry(5, 3, 5),
      concreteMaterial
    );
    bunker.position.set(0, 1.5, 0);
    bunker.castShadow = true;
    bunker.receiveShadow = true;
    group.add(bunker);

    // Watchtower
    var tower = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 5),
      concreteMaterial
    );
    tower.position.set(2, 4, 2);
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);

    // Security cameras
    var cameraMaterial = new THREE.MeshStandardMaterial({ color: 0x222222 });
    var cameraPositions = [
      [2.6, 3, 0], [-2.6, 3, 0], [0, 3, 2.6], [0, 3, -2.6]
    ];
    
    cameraPositions.forEach(function(cameraPos) {
      var camera = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 0.5),
        cameraMaterial
      );
      camera.position.set(cameraPos[0], cameraPos[1], cameraPos[2]);
      camera.rotation.z = Math.PI / 2;
      camera.castShadow = true;
      group.add(camera);
    });

    // Fence barricade
    var fenceMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
    for (var i = 0; i < 8; i++) {
      var angle = (i / 8) * Math.PI * 2;
      var fence = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 2, 1.5),
        fenceMaterial
      );
      fence.position.set(
        Math.cos(angle) * 4,
        1,
        Math.sin(angle) * 4
      );
      fence.rotation.y = angle;
      fence.castShadow = true;
      group.add(fence);
    }

    group.position.set(pos.x, 0, pos.z);
    scene.add(group);
    return group;
  }

  /**
   * Create Break Room / Lounge - casual building with seating
   */
  function createLounge(scene, THREE) {
    var group = new THREE.Group();
    var pos = ZONE_POSITIONS.lounge;

    var brownMaterial = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.6,
      metalness: 0.1
    });

    // Main building
    var building = new THREE.Mesh(
      new THREE.BoxGeometry(5, 2.5, 4),
      brownMaterial
    );
    building.position.set(0, 1.25, 0);
    building.castShadow = true;
    building.receiveShadow = true;
    group.add(building);

    // Awning
    var awningMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
    var awning = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.2, 2),
      awningMaterial
    );
    awning.position.set(0, 3, 3);
    awning.rotation.x = -Math.PI / 8;
    awning.castShadow = true;
    group.add(awning);

    // Outdoor benches
    var benchMaterial = new THREE.MeshStandardMaterial({ color: 0x654321 });
    var benchPositions = [[-3, 0.3, 4], [3, 0.3, 4], [0, 0.3, 5]];
    
    benchPositions.forEach(function(benchPos) {
      var bench = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.3, 0.6),
        benchMaterial
      );
      bench.position.set(benchPos[0], benchPos[1], benchPos[2]);
      bench.castShadow = true;
      bench.receiveShadow = true;
      group.add(bench);
    });

    // Coffee cup sign
    var signMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x443311,
      emissiveIntensity: 0.2
    });
    var sign = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 0.1),
      signMaterial
    );
    sign.position.set(0, 4, 0);
    sign.rotation.x = Math.PI / 2;
    group.add(sign);

    group.position.set(pos.x, 0, pos.z);
    scene.add(group);
    return group;
  }

  /**
   * Create Innovation Hub - greenhouse style with geodesic dome
   */
  function createInnovationHub(scene, THREE) {
    var group = new THREE.Group();
    var pos = ZONE_POSITIONS.hub;

    var glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.3,
      metalness: 0.5,
      roughness: 0.1
    });

    // Main greenhouse building
    var building = new THREE.Mesh(
      new THREE.BoxGeometry(6, 4, 5),
      glassMaterial
    );
    building.position.set(0, 2, 0);
    building.castShadow = true;
    building.receiveShadow = true;
    group.add(building);

    // Geodesic dome roof
    var domeMaterial = new THREE.MeshStandardMaterial({
      color: 0x44aa66,
      wireframe: true,
      transparent: true,
      opacity: 0.8
    });
    var dome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2, 1),
      domeMaterial
    );
    dome.position.set(0, 5.5, 0);
    group.add(dome);

    // Support structure
    var supportMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
    var supports = [
      [-2.5, 2, -2], [2.5, 2, -2], [-2.5, 2, 2], [2.5, 2, 2]
    ];
    
    supports.forEach(function(supportPos) {
      var support = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 4),
        supportMaterial
      );
      support.position.set(supportPos[0], supportPos[1], supportPos[2]);
      support.castShadow = true;
      group.add(support);
    });

    group.position.set(pos.x, 0, pos.z);
    scene.add(group);
    return group;
  }

  /**
   * Create Parking Lot with marked spaces and vehicles
   */
  function createParkingLot(scene, THREE) {
    var group = new THREE.Group();
    var pos = ZONE_POSITIONS.parking;

    var asphaltMaterial = new THREE.MeshStandardMaterial({
      color: 0x444444,
      roughness: 0.8
    });

    // Parking surface
    var lot = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.1, 8),
      asphaltMaterial
    );
    lot.position.set(0, 0.05, 0);
    lot.receiveShadow = true;
    group.add(lot);

    // Parking space lines
    var lineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (var i = -3; i <= 3; i += 3) {
      for (var j = -2; j <= 2; j += 4) {
        // Horizontal lines
        var hLine = new THREE.Mesh(
          new THREE.BoxGeometry(2.5, 0.01, 0.1),
          lineMaterial
        );
        hLine.position.set(i, 0.06, j);
        group.add(hLine);
        
        // Vertical lines
        var vLine = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 0.01, 3),
          lineMaterial
        );
        vLine.position.set(i + 1.25, 0.06, j);
        group.add(vLine);
      }
    }

    // Placeholder vehicles
    var carColors = [0xff0000, 0x0000ff, 0x00aa00, 0xffff00];
    var carPositions = [[-3, 0.5, -1], [0, 0.5, 1], [3, 0.5, -1]];
    
    carPositions.forEach(function(carPos, index) {
      var carMaterial = new THREE.MeshStandardMaterial({
        color: carColors[index % carColors.length]
      });
      
      var car = new THREE.Mesh(
        new THREE.BoxGeometry(2, 1, 1.5),
        carMaterial
      );
      car.position.set(carPos[0], carPos[1], carPos[2]);
      car.castShadow = true;
      car.receiveShadow = true;
      group.add(car);
    });

    group.position.set(pos.x, 0, pos.z);
    scene.add(group);
    return group;
  }

  /**
   * Create street furniture and decorative elements
   */
  function createStreetFurniture(scene, THREE) {
    createTrafficLights(scene, THREE);
    createStreetLamps(scene, THREE);
    createTrees(scene, THREE);
    createMiscFurniture(scene, THREE);
  }

  /**
   * Create traffic lights at intersections
   */
  function createTrafficLights(scene, THREE) {
    var poleMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
    var intersections = [[0, 0], [15, 0], [-15, 0], [0, 15], [0, -15]];
    
    intersections.forEach(function(intersection) {
      var pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 4),
        poleMaterial
      );
      pole.position.set(intersection[0] + 2.5, 2, intersection[1] + 2.5);
      pole.castShadow = true;
      scene.add(pole);

      // Traffic light housing
      var housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 1.2, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x333333 })
      );
      housing.position.set(intersection[0] + 2.5, 4.5, intersection[1] + 2.5);
      housing.castShadow = true;
      scene.add(housing);

      // Light spheres
      var lights = [
        { color: 0xff0000, y: 4.9 },  // Red
        { color: 0xffff00, y: 4.5 },  // Yellow
        { color: 0x00ff00, y: 4.1 }   // Green
      ];
      
      lights.forEach(function(light) {
        var sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.1),
          new THREE.MeshStandardMaterial({
            color: light.color,
            emissive: light.color,
            emissiveIntensity: 0.3
          })
        );
        sphere.position.set(intersection[0] + 2.5, light.y, intersection[1] + 2.2);
        scene.add(sphere);
      });
    });
  }

  /**
   * Create street lamps along roads
   */
  function createStreetLamps(scene, THREE) {
    var poleMaterial = new THREE.MeshStandardMaterial({ color: 0x444444 });
    var lampMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffaa,
      emissive: 0xffffaa,
      emissiveIntensity: 0.2
    });

    var lampPositions = [
      [-20, 0, 3], [-10, 0, 3], [10, 0, 3], [20, 0, 3],
      [3, 0, -20], [3, 0, -10], [3, 0, 10], [3, 0, 20]
    ];

    lampPositions.forEach(function(lampPos) {
      // Pole
      var pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.15, 5),
        poleMaterial
      );
      pole.position.set(lampPos[0], 2.5, lampPos[2]);
      pole.castShadow = true;
      scene.add(pole);

      // Lamp
      var lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.3),
        lampMaterial
      );
      lamp.position.set(lampPos[0], 5.2, lampPos[2]);
      scene.add(lamp);

      // Point light
      var light = new THREE.PointLight(0xffffaa, 0.5, 15);
      light.position.set(lampPos[0], 5.2, lampPos[2]);
      scene.add(light);
    });
  }

  /**
   * Create trees along streets
   */
  function createTrees(scene, THREE) {
    var trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
    var leafColors = [0x228B22, 0x2E8B57, 0x3CB371];

    var treePositions = [
      [-18, 0, 5], [-8, 0, 5], [8, 0, 5], [18, 0, 5],
      [5, 0, -18], [5, 0, -8], [5, 0, 8], [5, 0, 18],
      [-12, 0, 12], [12, 0, 12], [-20, 0, -8], [20, 0, 8],
      [-15, 0, -18], [15, 0, 18], [0, 0, -22], [0, 0, 25]
    ];

    treePositions.forEach(function(treePos, idx) {
      var scale = 0.8 + Math.random() * 0.5;
      var treeGroup = new THREE.Group();

      // Trunk
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2 * scale, 0.35 * scale, 3 * scale, 6),
        trunkMaterial
      );
      trunk.position.set(0, 1.5 * scale, 0);
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      treeGroup.add(trunk);

      // Multiple foliage clusters (icosahedron for organic look)
      var leafMat = new THREE.MeshStandardMaterial({ color: leafColors[idx % leafColors.length] });
      var clusterOffsets = [[0, 3.5, 0], [-0.4, 3, 0.4], [0.4, 3.2, -0.3]];
      clusterOffsets.forEach(function(offset, ci) {
        var radius = (1.2 - ci * 0.2) * scale;
        var foliage = new THREE.Mesh(
          new THREE.IcosahedronGeometry(radius, 1),
          leafMat
        );
        foliage.position.set(offset[0] * scale, offset[1] * scale, offset[2] * scale);
        foliage.castShadow = true;
        foliage.receiveShadow = true;
        treeGroup.add(foliage);
      });

      treeGroup.position.set(treePos[0], 0, treePos[2]);
      treeGroup.rotation.y = Math.random() * Math.PI * 2;
      scene.add(treeGroup);
    });
  }

  /**
   * Create miscellaneous street furniture
   */
  function createMiscFurniture(scene, THREE) {
    // Bus stop near lounge
    var busStopMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
    var busStopPole1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 3),
      busStopMaterial
    );
    busStopPole1.position.set(-2, 1.5, 18);
    busStopPole1.castShadow = true;
    scene.add(busStopPole1);

    var busStopPole2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 3),
      busStopMaterial
    );
    busStopPole2.position.set(2, 1.5, 18);
    busStopPole2.castShadow = true;
    scene.add(busStopPole2);

    var busStopRoof = new THREE.Mesh(
      new THREE.BoxGeometry(5, 0.2, 2),
      busStopMaterial
    );
    busStopRoof.position.set(0, 3.2, 18);
    busStopRoof.castShadow = true;
    scene.add(busStopRoof);

    // Billboard near HQ
    var billboardPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x666666 })
    );
    billboardPole.position.set(4, 3, 4);
    billboardPole.castShadow = true;
    scene.add(billboardPole);

    var billboard = new THREE.Mesh(
      new THREE.BoxGeometry(6, 3, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    billboard.position.set(4, 6, 4);
    billboard.castShadow = true;
    billboard.receiveShadow = true;
    scene.add(billboard);

    // Trash cans
    var trashMaterial = new THREE.MeshStandardMaterial({ color: 0x444444 });
    var trashPositions = [
      [6, 0.5, 2], [-6, 0.5, 2], [2, 0.5, 6], [2, 0.5, -6]
    ];

    trashPositions.forEach(function(trashPos) {
      var trash = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 1),
        trashMaterial
      );
      trash.position.set(trashPos[0], trashPos[1], trashPos[2]);
      trash.castShadow = true;
      trash.receiveShadow = true;
      scene.add(trash);
    });

    // Fire hydrant near security
    var hydrantMaterial = new THREE.MeshStandardMaterial({ color: 0xff4444 });
    var hydrant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.4, 1.2),
      hydrantMaterial
    );
    hydrant.position.set(-8, 0.6, -13);
    hydrant.castShadow = true;
    hydrant.receiveShadow = true;
    scene.add(hydrant);

    var hydrantTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.35),
      hydrantMaterial
    );
    hydrantTop.position.set(-8, 1.3, -13);
    hydrantTop.castShadow = true;
    scene.add(hydrantTop);
  }

  /**
   * Create city park near the lounge
   */
  function createCityPark(scene, THREE) {
    var grassMaterial = new THREE.MeshStandardMaterial({ color: 0x90EE90 });
    
    // Park ground
    var parkGround = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.1, 6),
      grassMaterial
    );
    parkGround.position.set(-5, 0.05, 22);
    parkGround.receiveShadow = true;
    scene.add(parkGround);

    // Circular bench arrangement
    var benchMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
    for (var i = 0; i < 6; i++) {
      var angle = (i / 6) * Math.PI * 2;
      var bench = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.4, 0.5),
        benchMaterial
      );
      bench.position.set(
        -5 + Math.cos(angle) * 2.5,
        0.3,
        22 + Math.sin(angle) * 2.5
      );
      bench.rotation.y = angle + Math.PI / 2;
      bench.castShadow = true;
      bench.receiveShadow = true;
      scene.add(bench);
    }

    // Additional trees in park
    var trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
    var leafMaterial = new THREE.MeshStandardMaterial({ color: 0x228B22 });
    
    var parkTreePositions = [[-2, 0, 24], [-8, 0, 20], [-7, 0, 25]];
    parkTreePositions.forEach(function(treePos) {
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.35, 2.5),
        trunkMaterial
      );
      trunk.position.set(treePos[0], 1.25, treePos[2]);
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      scene.add(trunk);

      var crown = new THREE.Mesh(
        new THREE.SphereGeometry(1.2),
        leafMaterial
      );
      crown.position.set(treePos[0], 3, treePos[2]);
      crown.castShadow = true;
      crown.receiveShadow = true;
      scene.add(crown);
    });
  }

  /**
   * Create invisible zone markers for raycasting
   */
  function createZoneMarkers(scene, THREE) {
    Object.keys(ZONE_POSITIONS).forEach(function(zoneId) {
      var pos = ZONE_POSITIONS[zoneId];
      var zoneName = getZoneName(zoneId);
      
      var marker = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.1, 2),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      marker.position.set(pos.x, 0, pos.z);
      marker.userData = { 
        type: 'zone', 
        zone: zoneId, 
        name: zoneName 
      };
      scene.add(marker);
    });
  }

  /**
   * Get human-readable zone name
   */
  function getZoneName(zoneId) {
    var names = {
      hq: 'HQ Tower',
      studio: 'Dev Studio',
      lab: 'Analytics Lab',
      comms: 'Comms Tower',
      security: 'Security Office',
      lounge: 'Break Room',
      hub: 'Innovation Hub',
      street: 'Street',
      parking: 'Parking Lot'
    };
    return names[zoneId] || zoneId;
  }

  /**
   * Get zone position by ID
   */
  function getZonePosition(zone) {
    return ZONE_POSITIONS[zone] || { x: 0, z: 0 };
  }

  // Export the public API
  window.CityWorld = {
    create: createCityWorld,
    getZonePosition: getZonePosition,
    ZONE_POSITIONS: ZONE_POSITIONS
  };

})();