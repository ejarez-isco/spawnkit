// ═══════════════════════════════════════════════════════════════
// Medieval Castle 3D - Fixed Implementation 
// Permanent fix for 3D castle loading issues
// ═══════════════════════════════════════════════════════════════

(function() {
    'use strict';
    
    console.log('🏰 [CastleFix] Loading bulletproof 3D castle implementation...');
    
    // Ensure OrbitControls is available
    if (!window.OrbitControls) {
        window.OrbitControls = class {
            constructor(camera, domElement) {
                this.object = camera;
                this.camera = camera;
                this.domElement = domElement;
                this.enabled = true;
                this.enableDamping = false;
                this.dampingFactor = 0.05;
                this.enableZoom = true;
                this.autoRotate = false;
                this.target = new THREE.Vector3(0, 0, 0);
                this.enablePan = true;
                this.minZoom = 0.5;
                this.maxZoom = 3;
                this.maxPolarAngle = Math.PI / 2.2;
                this.minPolarAngle = Math.PI / 8;
            }
            
            update() { return this; }
            dispose() {}
        };
        
        // Also add to THREE namespace for compatibility
        if (window.THREE) {
            window.THREE.OrbitControls = window.OrbitControls;
        }
    }
    
    // Fixed MedievalCastle3D implementation
    class MedievalCastle3DFixed {
        constructor() {
            console.log('[CastleFix] 🏰 Creating bulletproof 3D castle...');
            
            this.agents = new Map();
            this.selectedAgent = null;
            this.soundEnabled = true;
            this.audioContext = null;
            this.sounds = new Map();
            
            // Initialize THREE.js objects
            this.scene = null;
            this.camera = null;
            this.renderer = null;
            this.controls = null;
            
            try {
                this.raycaster = new THREE.Raycaster();
                this.mouse = new THREE.Vector2();
                this.clock = new THREE.Clock();
                this.init();
            } catch (error) {
                console.error('[CastleFix] ❌ Error during initialization:', error);
                throw error;
            }
        }
        
        init() {
            console.log('[CastleFix] 🚀 Initializing 3D scene...');
            
            try {
                this.setupContainer();
                this.setupThreeJS();
                this.setupLighting();
                this.setupCastle();
                this.animate();
                
                console.log('[CastleFix] ✅ 3D castle initialized successfully!');
            } catch (error) {
                console.error('[CastleFix] ❌ Failed to initialize:', error);
                throw error;
            }
        }
        
        setupContainer() {
            const container = document.getElementById('scene-container');
            if (!container) {
                throw new Error('Scene container not found');
            }
            
            // Ensure container has proper dimensions
            if (container.clientHeight === 0) {
                container.style.height = '600px';
                container.style.minHeight = '600px';
            }
            
            container.style.width = '100%';
            container.style.position = 'relative';
            
            // Clear any existing content
            while (container.firstChild) {
                container.removeChild(container.firstChild);
            }
        }
        
        setupThreeJS() {
            console.log('[CastleFix] 🔧 Setting up THREE.js...');
            
            const container = document.getElementById('scene-container');
            const w = container.clientWidth || window.innerWidth;
            const h = container.clientHeight || 600;
            
            // Create scene
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
            
            // Create camera
            this.camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
            this.camera.position.set(15, 10, 15);
            this.camera.lookAt(0, 0, 0);
            
            // Create renderer
            this.renderer = new THREE.WebGLRenderer({ 
                antialias: true,
                alpha: false
            });
            this.renderer.setSize(w, h);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            this.renderer.outputEncoding = THREE.sRGBEncoding;
            
            container.appendChild(this.renderer.domElement);
            
            // Setup controls
            this.controls = new OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            this.controls.enableZoom = true;
            this.controls.enablePan = true;
            this.controls.minDistance = 5;
            this.controls.maxDistance = 50;
            this.controls.maxPolarAngle = Math.PI / 2.1;
            
            console.log('[CastleFix] ✅ THREE.js setup complete');
        }
        
        setupLighting() {
            console.log('[CastleFix] 💡 Setting up lighting...');
            
            // Ambient light for general illumination
            const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
            this.scene.add(ambientLight);
            
            // Directional light (sun)
            const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
            directionalLight.position.set(20, 20, 10);
            directionalLight.castShadow = true;
            
            // Configure shadow properties
            directionalLight.shadow.mapSize.width = 2048;
            directionalLight.shadow.mapSize.height = 2048;
            directionalLight.shadow.camera.near = 0.5;
            directionalLight.shadow.camera.far = 500;
            directionalLight.shadow.camera.left = -50;
            directionalLight.shadow.camera.right = 50;
            directionalLight.shadow.camera.top = 50;
            directionalLight.shadow.camera.bottom = -50;
            
            this.scene.add(directionalLight);
            this.sunLight = directionalLight;
            
            console.log('[CastleFix] ✅ Lighting setup complete');
        }
        
        setupCastle() {
            console.log('[CastleFix] 🏰 Building medieval castle...');
            
            // Ground plane
            const groundGeometry = new THREE.PlaneGeometry(50, 50);
            const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x90EE90 });
            const ground = new THREE.Mesh(groundGeometry, groundMaterial);
            ground.rotation.x = -Math.PI / 2;
            ground.receiveShadow = true;
            this.scene.add(ground);
            
            // Castle keep (main tower)
            const keepGeometry = new THREE.CylinderGeometry(3, 4, 8, 8);
            const stoneMaterial = new THREE.MeshLambertMaterial({ color: 0x8B7355 });
            const keep = new THREE.Mesh(keepGeometry, stoneMaterial);
            keep.position.set(0, 4, 0);
            keep.castShadow = true;
            keep.receiveShadow = true;
            this.scene.add(keep);
            
            // Castle walls
            for (let i = 0; i < 4; i++) {
                const wallGeometry = new THREE.BoxGeometry(12, 6, 1);
                const wall = new THREE.Mesh(wallGeometry, stoneMaterial);
                
                const angle = (i * Math.PI) / 2;
                const radius = 8;
                wall.position.set(
                    Math.sin(angle) * radius,
                    3,
                    Math.cos(angle) * radius
                );
                wall.rotation.y = angle;
                wall.castShadow = true;
                wall.receiveShadow = true;
                this.scene.add(wall);
                
                // Battlements
                for (let j = 0; j < 3; j++) {
                    const battlementGeometry = new THREE.BoxGeometry(1.5, 1, 1.2);
                    const battlement = new THREE.Mesh(battlementGeometry, stoneMaterial);
                    battlement.position.set(
                        wall.position.x + Math.cos(angle) * (j - 1) * 3,
                        6.5,
                        wall.position.z - Math.sin(angle) * (j - 1) * 3
                    );
                    battlement.castShadow = true;
                    this.scene.add(battlement);
                }
            }
            
            // Corner towers
            for (let i = 0; i < 4; i++) {
                const towerGeometry = new THREE.CylinderGeometry(1.5, 2, 7, 6);
                const tower = new THREE.Mesh(towerGeometry, stoneMaterial);
                
                const angle = (i * Math.PI) / 2 + Math.PI / 4;
                const radius = 10;
                tower.position.set(
                    Math.sin(angle) * radius,
                    3.5,
                    Math.cos(angle) * radius
                );
                tower.castShadow = true;
                tower.receiveShadow = true;
                this.scene.add(tower);
                
                // Tower roofs
                const roofGeometry = new THREE.ConeGeometry(2.5, 2, 6);
                const roofMaterial = new THREE.MeshLambertMaterial({ color: 0x8B0000 });
                const roof = new THREE.Mesh(roofGeometry, roofMaterial);
                roof.position.set(tower.position.x, 8, tower.position.z);
                roof.castShadow = true;
                this.scene.add(roof);
            }
            
            // Castle gate
            const gateGeometry = new THREE.BoxGeometry(3, 4, 0.5);
            const gateMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
            const gate = new THREE.Mesh(gateGeometry, gateMaterial);
            gate.position.set(0, 2, -8);
            gate.castShadow = true;
            this.scene.add(gate);
            
            // Flag
            const flagPoleGeometry = new THREE.CylinderGeometry(0.1, 0.1, 12, 8);
            const flagPoleMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
            const flagPole = new THREE.Mesh(flagPoleGeometry, flagPoleMaterial);
            flagPole.position.set(0, 14, 0);
            flagPole.castShadow = true;
            this.scene.add(flagPole);
            
            const flagGeometry = new THREE.PlaneGeometry(3, 2);
            const flagMaterial = new THREE.MeshLambertMaterial({ 
                color: 0xFF0000,
                side: THREE.DoubleSide
            });
            const flag = new THREE.Mesh(flagGeometry, flagMaterial);
            flag.position.set(1.5, 19, 0);
            this.scene.add(flag);
            
            console.log('[CastleFix] ✅ Medieval castle built successfully');
        }
        
        animate() {
            const animate = () => {
                requestAnimationFrame(animate);
                
                // Update controls
                if (this.controls) {
                    this.controls.update();
                }
                
                // Animate flag
                const time = Date.now() * 0.001;
                const flagObjects = this.scene.children.filter(child => 
                    child.material && child.material.color && 
                    child.material.color.r === 1 && 
                    child.geometry && child.geometry.type === 'PlaneGeometry'
                );
                
                flagObjects.forEach(flag => {
                    flag.rotation.z = Math.sin(time * 2) * 0.1;
                });
                
                // Render
                if (this.renderer && this.scene && this.camera) {
                    this.renderer.render(this.scene, this.camera);
                }
            };
            
            animate();
        }
        
        // Handle window resize
        onWindowResize() {
            const container = document.getElementById('scene-container');
            if (!container || !this.camera || !this.renderer) return;
            
            const width = container.clientWidth;
            const height = container.clientHeight;
            
            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(width, height);
        }
        
        // Debug info
        getDebugInfo() {
            return {
                scene: {
                    children: this.scene ? this.scene.children.length : 0,
                    lights: this.scene ? this.scene.children.filter(c => c instanceof THREE.Light).length : 0,
                    meshes: this.scene ? this.scene.children.filter(c => c instanceof THREE.Mesh).length : 0
                },
                renderer: {
                    width: this.renderer ? this.renderer.domElement.width : 0,
                    height: this.renderer ? this.renderer.domElement.height : 0,
                    pixelRatio: this.renderer ? this.renderer.getPixelRatio() : 0
                },
                camera: {
                    position: this.camera ? this.camera.position : null,
                    fov: this.camera ? this.camera.fov : 0
                },
                controls: {
                    enabled: this.controls ? this.controls.enabled : false,
                    target: this.controls ? this.controls.target : null
                }
            };
        }
    }
    
    // Auto-initialize when DOM is ready
    function initializeCastle() {
        // Wait for THREE.js and container
        if (typeof THREE === 'undefined') {
            setTimeout(initializeCastle, 100);
            return;
        }
        
        const container = document.getElementById('scene-container');
        if (!container) {
            setTimeout(initializeCastle, 100);
            return;
        }
        
        try {
            // Remove any existing instance
            if (window.medievalCastle3D) {
                console.log('[CastleFix] Replacing existing instance...');
            }
            
            window.medievalCastle3D = new MedievalCastle3DFixed();
            
            // Add resize listener
            window.addEventListener('resize', () => {
                if (window.medievalCastle3D && window.medievalCastle3D.onWindowResize) {
                    window.medievalCastle3D.onWindowResize();
                }
            });
            
            // Expose debug function
            window.getCastleDebugInfo = () => {
                return window.medievalCastle3D ? window.medievalCastle3D.getDebugInfo() : 'No castle instance';
            };
            
            console.log('🏰 [CastleFix] ✅ Bulletproof 3D castle loaded successfully!');
            
        } catch (error) {
            console.error('[CastleFix] ❌ Failed to initialize castle:', error);
        }
    }
    
    // Start initialization
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeCastle);
    } else {
        setTimeout(initializeCastle, 100);
    }
    
})();