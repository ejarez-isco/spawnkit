import * as THREE from 'three';
window.THREE = THREE;
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/**
 * CityScene3D - Office City Theme
 * A low-poly 3D city where AI agents are urban professionals
 */
export class CityScene3D {
    constructor() {
        // Core Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.composer = null;
        
        // Time and interaction
        this.clock = new THREE.Clock();
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        
        // Game state
        this.agents = new Map();
        this.buildings = new Map();
        this.vehicles = new Map();
        this.animationMixers = [];
        
        // Lighting references
        this.sunLight = null;
        this.ambientLight = null;
        this.hemiLight = null;
        
        // Settings
        this.soundEnabled = true;
        
        // Initialize the scene
        this.init();
    }
    
    async init() {
        try {
            this.setupThreeJS();
            this.setupLighting();
            this.setupGround();
            this.setupFog();
            this.setupSky();
            this.setupEventListeners();
            
            // Start the render loop
            this.animate();
            
            // Expose globally for game engine access
            window.cityApp = this;
            
            console.log('🏙️ Office City Scene initialized');
        } catch (error) {
            console.error('Failed to initialize Office City scene:', error);
            this.showToast('Failed to load 3D scene', 'error');
        }
    }
    
    setupThreeJS() {
        // Scene
        this.scene = new THREE.Scene();
        
        // Camera - Perspective with elevated view
        this.camera = new THREE.PerspectiveCamera(
            60, // FOV
            window.innerWidth / window.innerHeight,
            1, // near
            1000 // far
        );
        this.camera.position.set(40, 35, 40);
        this.camera.lookAt(0, 0, 0);
        
        // Renderer with shadows
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: false
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.3;
        
        // Add renderer to DOM
        const container = document.getElementById('scene-container') || document.body;
        container.appendChild(this.renderer.domElement);
        
        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 20;
        this.controls.maxDistance = 100;
        this.controls.maxPolarAngle = Math.PI / 2.2;
        this.controls.target.set(0, 0, 0);
        
        // Post-processing
        this.composer = new EffectComposer(this.renderer);
        
        // Render pass
        const renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);
        
        // Bloom pass - subtle glow
        const bloomPass = new UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            0.15, // strength
            0.4,  // radius
            0.85  // threshold
        );
        this.composer.addPass(bloomPass);
    }
    
    setupLighting() {
        // Directional sunlight
        this.sunLight = new THREE.DirectionalLight(0xffe8cc, 2.0);
        this.sunLight.position.set(30, 40, 20);
        this.sunLight.castShadow = true;
        
        // Shadow camera setup
        this.sunLight.shadow.mapSize.width = 2048;
        this.sunLight.shadow.mapSize.height = 2048;
        this.sunLight.shadow.camera.near = 0.5;
        this.sunLight.shadow.camera.far = 500;
        this.sunLight.shadow.camera.left = -50;
        this.sunLight.shadow.camera.right = 50;
        this.sunLight.shadow.camera.top = 50;
        this.sunLight.shadow.camera.bottom = -50;
        
        this.scene.add(this.sunLight);
        
        // Ambient light
        this.ambientLight = new THREE.AmbientLight(0xfff5e0, 0.5);
        this.scene.add(this.ambientLight);
        
        // Hemisphere light
        this.hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x4a6a4a, 0.3);
        this.scene.add(this.hemiLight);
    }
    
    setupGround() {
        // Main ground plane
        const groundGeometry = new THREE.PlaneGeometry(80, 80);
        const groundMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a2a2a,
            roughness: 0.9,
            metalness: 0.0
        });
        
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        ground.name = 'ground';
        this.scene.add(ground);
        
        // Create road grid texture
        this.createRoadTexture(ground);
        
        // Add grid lines for city blocks
        this.createCityGrid();
    }
    
    createRoadTexture(ground) {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 1024;
        const ctx = canvas.getContext('2d');
        const S = 1024;
        
        // Base: dark green-gray (city ground)
        ctx.fillStyle = '#3a4a3a';
        ctx.fillRect(0, 0, S, S);
        
        // Sidewalk blocks (lighter concrete)
        ctx.fillStyle = '#5a5a5a';
        // Sidewalk strips along roads
        const roadW = 80; // road width in texture pixels
        const roadCenter = S / 2;
        // Horizontal sidewalks
        ctx.fillRect(0, roadCenter - roadW / 2 - 30, S, 25);
        ctx.fillRect(0, roadCenter + roadW / 2 + 5, S, 25);
        // Vertical sidewalks
        ctx.fillRect(roadCenter - roadW / 2 - 30, 0, 25, S);
        ctx.fillRect(roadCenter + roadW / 2 + 5, 0, 25, S);
        
        // Sidewalk tile lines
        ctx.strokeStyle = '#4a4a4a';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < S; i += 20) {
            // Horizontal sidewalk tiles
            ctx.beginPath();
            ctx.moveTo(i, roadCenter - roadW / 2 - 30);
            ctx.lineTo(i, roadCenter - roadW / 2 - 5);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(i, roadCenter + roadW / 2 + 5);
            ctx.lineTo(i, roadCenter + roadW / 2 + 30);
            ctx.stroke();
        }
        
        // Roads (dark asphalt)
        ctx.fillStyle = '#2a2a2a';
        // Horizontal road
        ctx.fillRect(0, roadCenter - roadW / 2, S, roadW);
        // Vertical road
        ctx.fillRect(roadCenter - roadW / 2, 0, roadW, S);
        
        // Road edge lines (white)
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        [roadCenter - roadW / 2, roadCenter + roadW / 2].forEach(y => {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
        });
        [roadCenter - roadW / 2, roadCenter + roadW / 2].forEach(x => {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke();
        });
        
        // Center lane dashes (yellow)
        ctx.strokeStyle = '#ffcc00';
        ctx.lineWidth = 2;
        ctx.setLineDash([15, 10]);
        // Horizontal center
        ctx.beginPath(); ctx.moveTo(0, roadCenter); ctx.lineTo(S, roadCenter); ctx.stroke();
        // Vertical center
        ctx.beginPath(); ctx.moveTo(roadCenter, 0); ctx.lineTo(roadCenter, S); ctx.stroke();
        ctx.setLineDash([]);
        
        // Crosswalk zebra stripes at intersection
        ctx.fillStyle = '#ffffff';
        const crossW = roadW - 10;
        const stripeW = 6;
        const stripeGap = 8;
        // Top crosswalk
        for (let i = 0; i < crossW; i += stripeW + stripeGap) {
            ctx.fillRect(roadCenter - crossW / 2 + i, roadCenter - roadW / 2 - 2, stripeW, -15);
        }
        // Bottom crosswalk
        for (let i = 0; i < crossW; i += stripeW + stripeGap) {
            ctx.fillRect(roadCenter - crossW / 2 + i, roadCenter + roadW / 2 + 2, stripeW, 15);
        }
        // Left crosswalk
        for (let i = 0; i < crossW; i += stripeW + stripeGap) {
            ctx.fillRect(roadCenter - roadW / 2 - 2, roadCenter - crossW / 2 + i, -15, stripeW);
        }
        // Right crosswalk
        for (let i = 0; i < crossW; i += stripeW + stripeGap) {
            ctx.fillRect(roadCenter + roadW / 2 + 2, roadCenter - crossW / 2 + i, 15, stripeW);
        }
        
        // Green patches (grass areas in corners)
        ctx.fillStyle = '#4a6a3a';
        const grassInset = roadCenter + roadW / 2 + 35;
        // Four corner grass areas
        ctx.fillRect(grassInset, grassInset, S - grassInset - 10, S - grassInset - 10);
        ctx.fillRect(10, grassInset, roadCenter - roadW / 2 - 40, S - grassInset - 10);
        ctx.fillRect(grassInset, 10, S - grassInset - 10, roadCenter - roadW / 2 - 40);
        ctx.fillRect(10, 10, roadCenter - roadW / 2 - 40, roadCenter - roadW / 2 - 40);
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(2, 2);
        
        ground.material.map = texture;
        ground.material.needsUpdate = true;
    }
    
    createCityGrid() {
        const gridMaterial = new THREE.LineBasicMaterial({
            color: 0x3a3a3a,
            opacity: 0.6,
            transparent: true
        });
        
        const points = [];
        const gridSize = 80;
        const divisions = 16;
        const step = gridSize / divisions;
        
        // Create grid lines
        for (let i = 0; i <= divisions; i++) {
            const pos = (i * step) - (gridSize / 2);
            
            // Vertical lines
            points.push(new THREE.Vector3(pos, 0.1, -gridSize / 2));
            points.push(new THREE.Vector3(pos, 0.1, gridSize / 2));
            
            // Horizontal lines
            points.push(new THREE.Vector3(-gridSize / 2, 0.1, pos));
            points.push(new THREE.Vector3(gridSize / 2, 0.1, pos));
        }
        
        const gridGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const gridLines = new THREE.LineSegments(gridGeometry, gridMaterial);
        gridLines.name = 'cityGrid';
        this.scene.add(gridLines);
    }
    
    setupFog() {
        this.scene.fog = new THREE.FogExp2(0x1a1a2e, 0.008);
    }
    
    setupSky() {
        // Create sky gradient
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        
        // Create gradient - dark blue to lighter blue
        const gradient = ctx.createLinearGradient(0, 0, 0, 512);
        gradient.addColorStop(0, '#1a1a3e'); // Top - dark blue
        gradient.addColorStop(0.7, '#2a2a5e'); // Mid
        gradient.addColorStop(1, '#3a4a7e'); // Horizon - lighter blue
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 512, 512);
        
        // Create sky sphere
        const skyTexture = new THREE.CanvasTexture(canvas);
        const skyGeometry = new THREE.SphereGeometry(400, 32, 16);
        const skyMaterial = new THREE.MeshBasicMaterial({
            map: skyTexture,
            side: THREE.BackSide
        });
        
        const sky = new THREE.Mesh(skyGeometry, skyMaterial);
        sky.name = 'sky';
        this.scene.add(sky);
    }
    
    setupEventListeners() {
        // Window resize
        window.addEventListener('resize', () => this.onWindowResize(), false);
        
        // Mouse events for building clicks
        this.renderer.domElement.addEventListener('click', (event) => {
            this.onMouseClick(event);
        });
        
        this.renderer.domElement.addEventListener('mousemove', (event) => {
            this.onMouseMove(event);
        });
        
        // Create tooltip for building hover
        this.tooltip = document.createElement('div');
        this.tooltip.id = 'building-tooltip';
        this.tooltip.style.cssText = `
            position: fixed;
            background: rgba(15, 23, 42, 0.95);
            color: #f8fafc;
            padding: 8px 12px;
            border-radius: 8px;
            font-family: Inter, sans-serif;
            font-size: 14px;
            font-weight: 500;
            pointer-events: none;
            z-index: 1000;
            display: none;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(59, 130, 246, 0.3);
        `;
        document.body.appendChild(this.tooltip);
    }
    
    onMouseClick(event) {
        // Calculate mouse position in normalized device coordinates
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        // Update the raycaster
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        // Check for intersections with buildings
        const buildingObjects = [];
        this.buildings.forEach(buildingEntry => {
            var group = buildingEntry.group || buildingEntry;
            if (group && group.traverse) {
                group.traverse(child => {
                    if (child.isMesh) buildingObjects.push(child);
                });
            }
        });
        
        const intersects = this.raycaster.intersectObjects(buildingObjects);
        
        if (intersects.length > 0) {
            const clickedObject = intersects[0].object;
            this.onBuildingClick(clickedObject);
        }
    }
    
    onMouseMove(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        // Update the raycaster for hover detection
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        // Check for intersections with buildings
        const buildingObjects = [];
        if (window.cityApp && window.cityApp.buildings) {
            window.cityApp.buildings.forEach(buildingEntry => {
                if (buildingEntry && buildingEntry.group) {
                    buildingEntry.group.traverse((child) => {
                        if (child.isMesh) buildingObjects.push(child);
                    });
                }
            });
        }
        
        const intersects = this.raycaster.intersectObjects(buildingObjects);
        
        if (intersects.length > 0) {
            // Find building from intersected object
            let building = intersects[0].object;
            while (building && !building.userData.buildingName) {
                building = building.parent;
            }
            
            if (building && building.userData.buildingName) {
                // Get building info
                const buildingData = window.cityApp.buildings.get(building.userData.zone);
                const icon = buildingData ? buildingData.icon : '🏢';
                const name = building.userData.buildingName;
                
                // Show tooltip
                this.tooltip.textContent = `${icon} ${name}`;
                this.tooltip.style.display = 'block';
                this.tooltip.style.left = `${event.clientX + 10}px`;
                this.tooltip.style.top = `${event.clientY - 30}px`;
                
                // Change cursor
                this.renderer.domElement.style.cursor = 'pointer';
            } else {
                this.hideTooltip();
            }
        } else {
            this.hideTooltip();
        }
    }
    
    hideTooltip() {
        if (this.tooltip) {
            this.tooltip.style.display = 'none';
        }
        this.renderer.domElement.style.cursor = 'default';
    }
    
    onBuildingClick(object) {
        // Find building name from object userData or parent
        let building = object;
        while (building && !building.userData.buildingName) {
            building = building.parent;
        }
        
        if (building && building.userData.buildingName) {
            const buildingName = building.userData.buildingName;
            const zone = building.userData.zone;
            
            // Zone to panel mapping
            const zonePanelMap = {
                'hq': 'missions',
                'studio': 'chat',
                'lab': 'dashboard',
                'comms': 'chat',
                'security': 'dashboard',
                'lounge': 'skills',
                'hub': 'arena',
                'parking': 'districts'
            };
            
            this.showToast(`Clicked: ${buildingName}`, 'info');
            
            // Open the relevant panel
            const panelId = zonePanelMap[zone];
            if (panelId && typeof window.openCityPanel === 'function') {
                window.openCityPanel(panelId);
            }
            
            // Emit custom event for building interaction
            window.dispatchEvent(new CustomEvent('buildingClick', {
                detail: { buildingName, object, zone }
            }));
        }
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        const deltaTime = this.clock.getDelta();
        
        // Update controls
        this.controls.update();
        
        // Update animation mixers
        this.animationMixers.forEach(mixer => {
            mixer.update(deltaTime);
        });
        
        // Update character labels
        if (window.CityCharacters && window.CityCharacters.updateLabels) {
            window.CityCharacters.updateLabels();
        }
        
        // Update idle animations
        if (this.agents) {
            this.agents.forEach(function(agent) {
                if (agent.group && agent.group.userData && agent.group.userData.idleAnimation) {
                    agent.group.userData.idleAnimation();
                }
            });
        }
        
        // Update vehicles
        if (window.CityVehicles && window.CityVehicles.update) {
            window.CityVehicles.update(deltaTime);
        }
        
        // Update weather particles
        if (window.CityWeather && window.CityWeather.update) {
            window.CityWeather.update(deltaTime);
        }
        
        // Render
        this.composer.render();
    }
    
    resetCamera() {
        const targetPosition = new THREE.Vector3(40, 35, 40);
        const targetLookAt = new THREE.Vector3(0, 0, 0);
        
        // Smooth camera transition
        const startPosition = this.camera.position.clone();
        const startLookAt = this.controls.target.clone();
        
        let progress = 0;
        const duration = 2; // seconds
        
        const animateCamera = () => {
            progress += this.clock.getDelta() / duration;
            progress = Math.min(progress, 1);
            
            // Smooth easing
            const eased = 1 - Math.pow(1 - progress, 3);
            
            // Interpolate position
            this.camera.position.lerpVectors(startPosition, targetPosition, eased);
            this.controls.target.lerpVectors(startLookAt, targetLookAt, eased);
            
            this.controls.update();
            
            if (progress < 1) {
                requestAnimationFrame(animateCamera);
            } else {
                this.showToast('Camera reset', 'info');
            }
        };
        
        animateCamera();
    }
    
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.composer.setSize(window.innerWidth, window.innerHeight);
        
        // Update bloom pass
        const bloomPass = this.composer.passes.find(pass => pass.constructor.name === 'UnrealBloomPass');
        if (bloomPass) {
            bloomPass.resolution.set(window.innerWidth, window.innerHeight);
        }
    }
    
    showToast(message, type = 'info') {
        // Remove existing toast
        const existingToast = document.querySelector('.city-toast');
        if (existingToast) {
            existingToast.remove();
        }
        
        // Create toast element
        const toast = document.createElement('div');
        toast.className = `city-toast city-toast-${type}`;
        toast.textContent = message;
        
        // Apply styles
        Object.assign(toast.style, {
            position: 'fixed',
            bottom: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: this.getToastColor(type),
            color: 'var(--city-text, #f1f5f9)',
            padding: '12px 20px',
            borderRadius: '8px',
            fontSize: '14px',
            fontFamily: 'var(--font-display, Inter, sans-serif)',
            fontWeight: '500',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            zIndex: '10000',
            opacity: '0',
            transition: 'opacity 0.3s ease'
        });
        
        // Add to DOM
        document.body.appendChild(toast);
        
        // Animate in
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
        });
        
        // Auto-remove after 3 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
    
    getToastColor(type) {
        switch (type) {
            case 'success': return 'var(--city-success, #22c55e)';
            case 'warning': return 'var(--city-warning, #f59e0b)';
            case 'error': return 'var(--city-error, #ef4444)';
            default: return 'var(--city-accent, #3b82f6)';
        }
    }
    
    // Utility methods for building management
    addBuilding(name, group) {
        group.userData.buildingName = name;
        this.buildings.set(name, group);
        this.scene.add(group);
    }
    
    removeBuilding(name) {
        const building = this.buildings.get(name);
        if (building) {
            this.scene.remove(building);
            this.buildings.delete(name);
        }
    }
    
    // Agent management utilities
    addAgent(id, agentData) {
        this.agents.set(id, agentData);
    }
    
    removeAgent(id) {
        const agent = this.agents.get(id);
        if (agent && agent.group) {
            this.scene.remove(agent.group);
        }
        this.agents.delete(id);
    }
    
    // Vehicle management utilities
    addVehicle(id, vehicleGroup) {
        this.vehicles.set(id, vehicleGroup);
        this.scene.add(vehicleGroup);
    }
    
    removeVehicle(id) {
        const vehicle = this.vehicles.get(id);
        if (vehicle) {
            this.scene.remove(vehicle);
            this.vehicles.delete(id);
        }
    }
    
    // Cleanup method
    dispose() {
        // Dispose of geometries and materials
        this.scene.traverse((object) => {
            if (object.geometry) {
                object.geometry.dispose();
            }
            if (object.material) {
                if (Array.isArray(object.material)) {
                    object.material.forEach(material => material.dispose());
                } else {
                    object.material.dispose();
                }
            }
        });
        
        // Remove event listeners
        window.removeEventListener('resize', this.onWindowResize);
        
        // Dispose renderer
        if (this.renderer) {
            this.renderer.dispose();
        }
        
        console.log('🏙️ Office City Scene disposed');
    }
}

// Auto-instantiate when script loads
const _cityInstance = new CityScene3D();

export default CityScene3D;