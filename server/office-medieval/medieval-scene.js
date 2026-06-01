import * as THREE from 'three';
// Expose THREE globally for non-module scripts (mission-houses, integration, etc.)
window.THREE = THREE;
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// ═══════════════════════════════════════════════════════════════
// MedievalCastle3D — Three.js Scene
// ═══════════════════════════════════════════════════════════════

class MedievalCastle3D {
    constructor() {
        this.agents = new Map();
        this.selectedAgent = null;
        this.soundEnabled = true;
        this.audioContext = null;
        this.sounds = new Map();

        // Three.js
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.loader = new GLTFLoader();
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.clock = new THREE.Clock();

        // Characters
        this.characterModels = new Map(); // agentId → { group, mixer, waypoints, waypointIndex, speed, ... }
        this.animationMixers = [];
        this.hoveredAgent = null;
        this.labelElements = new Map();
        this.animals = [];

        // Loading
        this.totalModels = 0;
        this.loadedModels = 0;

        this.init();
    }

    async init() {
        this.setupThreeJS();
        this.setupAudio();
        this.setupAgents();
        this.setupEventListeners();
        this.setupUI();
        await this.loadAllModels();
        this.setupDataBridge();
        this.animate();
        // Horn plays on first user click (see setupAudio)
    }

    // ── Three.js Setup ──────────────────────────────────────

    setupThreeJS() {
        const container = document.getElementById('scene-container');
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;

        // Scene
        this.scene = new THREE.Scene();

        // U1v4: Sky gradient — flat 2D background (reverted from sky dome)
        // The sky is behind the scene, always visible above the ground.
        // Bottom colors match ground/fog so the horizon blends naturally.
        const skyCanvas = document.createElement('canvas');
        skyCanvas.width = 2;
        skyCanvas.height = 512;
        const ctx = skyCanvas.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0.0, '#0a1025');     // Zenith — deep night
        grad.addColorStop(0.2, '#1a2545');     // Upper sky
        grad.addColorStop(0.4, '#2a4a7a');     // Mid sky
        grad.addColorStop(0.6, '#5a8ab0');     // Lower sky
        grad.addColorStop(0.75, '#4a7a6a');    // Horizon haze — muted green
        grad.addColorStop(0.88, '#3a5a3e');    // Below horizon — earth green
        grad.addColorStop(1.0, '#2a4a2e');     // Bottom — matches ground
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 2, 512);
        const skyTex = new THREE.CanvasTexture(skyCanvas);
        skyTex.needsUpdate = true;
        this.scene.background = skyTex;

        // Fog — blends distant objects into horizon
        this.scene.fog = new THREE.FogExp2(0x4a6a5a, 0.007);

        // U1v4: Orthographic camera with LARGER frustum (28 instead of 18)
        // This ensures the full ground + buildings are always visible,
        // even when focusPosition zooms the camera closer to a mission house.
        const aspect = w / h;
        const frustum = 28;
        this.camera = new THREE.OrthographicCamera(
            -frustum * aspect, frustum * aspect,
            frustum, -frustum,
            0.1, 300
        );
        // Isometric angle: ~45° azimuth, ~42° elevation (slightly more top-down)
        const dist = 60;
        const azimuth = Math.PI / 4; // 45°
        const elevation = Math.atan(Math.sin(Math.PI / 4.2)); // ~42°
        this.camera.position.set(
            dist * Math.cos(elevation) * Math.sin(azimuth),
            dist * Math.sin(elevation),
            dist * Math.cos(elevation) * Math.cos(azimuth)
        );
        this.camera.lookAt(0, 2, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        this.renderer.setSize(w, h);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        container.insertBefore(this.renderer.domElement, container.firstChild);

        // Post-processing: bloom for campfire glow + sunset
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        const bloom = new UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            0.3,   // strength (subtle)
            0.6,   // radius
            0.85   // threshold (only bright things bloom)
        );
        this.composer.addPass(bloom);
        this.bloomPass = bloom;

        // Orbit Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controls.enablePan = true;
        this.controls.minZoom = 0.4;
        this.controls.maxZoom = 4;
        this.controls.maxPolarAngle = Math.PI / 2.5; // U1v4: slightly more restrictive (was /2.2) — prevents near-horizontal views
        this.controls.minPolarAngle = Math.PI / 8;
        this.controls.target.set(0, 2, 0);
        // U1v4: Default zoom compensates for larger frustum (28 vs 18) — village looks same initial size
        this.camera.zoom = 1.55;
        this.camera.updateProjectionMatrix();
        this.controls.update();

        // Lighting
        this.setupLighting();

        // Ground
        this.createGround();

        // Resize handler
        window.addEventListener('resize', () => this.onResize());
    }

    setupLighting() {
        // Ambient (warm, soft) — lowered for shadow contrast
        this.ambientLight = new THREE.AmbientLight(0xfff5e0, 0.45);
        this.scene.add(this.ambientLight);

        // Hemisphere light for sky/ground color bleed
        this.hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x3a6830, 0.25);
        this.scene.add(this.hemiLight);

        // Sun directional light with shadows — stronger for defined shadows
        const sun = new THREE.DirectionalLight(0xffe8cc, 1.8);
        this.sunLight = sun;
        sun.position.set(18, 30, 12); // Slightly higher and further for better shadow angles
        sun.castShadow = true;
        sun.shadow.mapSize.width = 4096;
        sun.shadow.mapSize.height = 4096;
        sun.shadow.camera.near = 1;
        sun.shadow.camera.far = 150;
        sun.shadow.camera.left = -55;
        sun.shadow.camera.right = 55;
        sun.shadow.camera.top = 55;
        sun.shadow.camera.bottom = -55;
        sun.shadow.bias = -0.001;
        sun.shadow.normalBias = 0.02;
        this.scene.add(sun);

        // Torch point lights near gate
        const torchColor = 0xff9933;
        const torch1 = new THREE.PointLight(torchColor, 2, 8, 2);
        torch1.position.set(-2, 2.5, 5.5);
        this.scene.add(torch1);

        const torch2 = new THREE.PointLight(torchColor, 2, 8, 2);
        torch2.position.set(2, 2.5, 5.5);
        this.scene.add(torch2);

        // Keep interior warm light
        const keepLight = new THREE.PointLight(0xffaa55, 1.5, 12, 2);
        keepLight.position.set(0, 4, 0);
        this.scene.add(keepLight);

        this.torchLights = [torch1, torch2, keepLight];
    }

    createGround() {
        // U1 fix: Extended terrain (400×400) — prevents sky bleed at horizontal camera angles
        const groundGeo = new THREE.PlaneGeometry(400, 400, 48, 48);
        const groundMat = new THREE.MeshStandardMaterial({
            color: 0x4a7a2e,
            roughness: 0.95,
            metalness: 0.02,
            transparent: false,
            opacity: 1.0,
        });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.01;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Terrain variation — keep center flat, gentle hills mid-range, fade to flat at far edges
        const pos = groundGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const dist = Math.sqrt(x * x + y * y);
            if (dist > 12 && dist < 80) {
                // Mid-range: gentle hills
                pos.setZ(i, (Math.sin(x * 0.5) * Math.cos(y * 0.3) * 0.3 + Math.random() * 0.08));
            } else if (dist >= 80) {
                // U1: Far edges — slight depression so they fade into fog/horizon
                const fade = Math.min((dist - 80) / 100, 1.0);
                pos.setZ(i, -fade * 0.5 + Math.random() * 0.03);
            }
        }
        groundGeo.computeVertexNormals();

        // U1: River system — meandering river with banks and pond
        // Main river material (shared)
        const riverMat = new THREE.MeshStandardMaterial({
            color: 0x2266aa,
            roughness: 0.05,
            metalness: 0.4,
            transparent: true,
            opacity: 0.8,
        });

        // River segments — curving path from W to E through the village
        const riverSegments = [
            { x: -60, z: 14, w: 40, h: 3.5, ry: 0 },         // Far west
            { x: -20, z: 13, w: 22, h: 3.5, ry: 0.05 },      // Approach west
            { x: 0,   z: 12, w: 20, h: 3.0, ry: 0 },         // Under bridge (narrow)
            { x: 18,  z: 11, w: 18, h: 3.5, ry: -0.08 },     // East of bridge, slight curve south
            { x: 35,  z: 10, w: 16, h: 4.0, ry: -0.12 },     // Widening east
            { x: 52,  z: 8,  w: 18, h: 5.0, ry: -0.15 },     // Wide east section
            { x: 70,  z: 5,  w: 20, h: 6.0, ry: -0.2 },      // Far east, curving south
            { x: -80, z: 16, w: 24, h: 4.0, ry: 0.08 },      // Far far west
            { x: -100,z: 19, w: 22, h: 5.0, ry: 0.12 },      // Distant west origin
        ];
        riverSegments.forEach(seg => {
            const geo = new THREE.PlaneGeometry(seg.w, seg.h);
            const mesh = new THREE.Mesh(geo, riverMat);
            mesh.rotation.x = -Math.PI / 2;
            mesh.rotation.z = seg.ry;
            mesh.position.set(seg.x, 0.02, seg.z);
            mesh.receiveShadow = true;
            this.scene.add(mesh);
        });

        // Riverbank material — darker earth along edges
        const bankMat = new THREE.MeshStandardMaterial({
            color: 0x3a5a20,
            roughness: 0.9,
            metalness: 0.0,
        });
        // North and south banks along the main river path
        const bankSegments = [
            { x: -40, z: 10, w: 100, h: 1.2 },  // South bank
            { x: -40, z: 15.5, w: 100, h: 1.2 }, // North bank
            { x: 40,  z: 6,  w: 60,  h: 1.5 },   // South bank east
            { x: 40,  z: 14, w: 60,  h: 1.2 },   // North bank east
        ];
        bankSegments.forEach(seg => {
            const geo = new THREE.PlaneGeometry(seg.w, seg.h);
            const mesh = new THREE.Mesh(geo, bankMat);
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.set(seg.x, 0.005, seg.z);
            this.scene.add(mesh);
        });

        // Small pond near the village (southeast, decorative)
        const pondGeo = new THREE.CircleGeometry(2.5, 24);
        const pond = new THREE.Mesh(pondGeo, riverMat);
        pond.rotation.x = -Math.PI / 2;
        pond.position.set(18, 0.02, 18);
        this.scene.add(pond);
    }

    onResize() {
        const container = document.getElementById('scene-container');
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const aspect = w / h;
        const frustum = 28; // U1v4: match setupThreeJS frustum

        this.camera.left = -frustum * aspect;
        this.camera.right = frustum * aspect;
        this.camera.top = frustum;
        this.camera.bottom = -frustum;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(w, h);
        if (this.composer) this.composer.setSize(w, h);
    }

    // ── Model Loading ───────────────────────────────────────

    async loadAllModels() {
        const loadingBar = document.getElementById('loading-bar');
        const loadingText = document.getElementById('loading-text');
        const loadingScreen = document.getElementById('loading-screen');

        // Define all models to load
        const modelDefs = this.getModelDefinitions();
        this.totalModels = modelDefs.length;

        const updateProgress = (label) => {
            this.loadedModels++;
            const pct = Math.round((this.loadedModels / this.totalModels) * 100);
            loadingBar.style.width = pct + '%';
            loadingText.textContent = label;
        };

        // Load models in batches
        const batchSize = 6;
        for (let i = 0; i < modelDefs.length; i += batchSize) {
            const batch = modelDefs.slice(i, i + batchSize);
            await Promise.all(batch.map(async (def) => {
                try {
                    const gltf = await this.loadModel(def.path);
                    this.placeModel(gltf, def);
                    updateProgress(def.label || def.path.split('/').pop());
                } catch (e) {
                    console.warn(`Failed to load ${def.path}:`, e);
                    updateProgress('(skipped) ' + def.path.split('/').pop());
                }
            }));
        }

        // Load characters
        await this.loadCharacters(updateProgress);

        // Add village buildings outside castle walls
        this.addVillageBuildings();

        // Hide loading screen
        setTimeout(() => {
            loadingScreen.classList.add('hidden');
            setTimeout(() => loadingScreen.remove(), 1000);
        }, 500);
    }

    addVillageBuildings() {
        const buildings = [
            { name: '⚔️ Mission Hall', color: 0xCC3333, x: -10, z: 20, w: 2, h: 1.8, d: 2.5 },
            { name: '🍺 Tavern', color: 0xCC8833, x: -4, z: 23, w: 1.8, h: 1.5, d: 1.8 },
            { name: '📚 Library', color: 0x3366CC, x: 4, z: 22, w: 2, h: 2, d: 1.5 },
            { name: '🔨 Forge Workshop', color: 0x666666, x: 10, z: 20, w: 2.2, h: 1.2, d: 2 },
            { name: '🏪 Market', color: 0x33AA55, x: 6, z: 26, w: 2.5, h: 1, d: 2 },
            { name: '🏠 Chapel', color: 0xFFFFEE, x: -8, z: 26, w: 1.5, h: 2.5, d: 1.5 },
            { name: '🏟️ Arena', color: 0xC9A959, x: 0, z: -28, w: 4, h: 0.8, d: 4, isArena: true },
        ];

        this.buildingLabels = [];

        buildings.forEach(b => {
            const group = new THREE.Group();

            // Walls
            const walls = new THREE.Mesh(
                new THREE.BoxGeometry(b.w, b.h, b.d),
                new THREE.MeshStandardMaterial({ color: 0xDDCCAA })
            );
            walls.position.y = b.h / 2;
            walls.castShadow = true;
            walls.receiveShadow = true;
            group.add(walls);

            // Colored roof (cone)
            const roof = new THREE.Mesh(
                new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.75, b.h * 0.5, 4),
                new THREE.MeshStandardMaterial({ color: b.color })
            );
            roof.position.y = b.h + b.h * 0.25;
            roof.rotation.y = Math.PI / 4;
            roof.castShadow = true;
            group.add(roof);

            group.position.set(b.x, 0, b.z);
            group.userData.buildingName = b.name;
            // Tag all children for raycasting
            group.traverse(child => { if (child.isMesh) child.userData.buildingName = b.name; });
            this.scene.add(group);

            // Store for click detection
            this.buildingGroups = this.buildingGroups || [];
            this.buildingGroups.push(group);

            // Floating HTML label
            const label = document.createElement('div');
            label.className = 'building-label';
            label.textContent = b.name;
            document.getElementById('scene-container').appendChild(label);
            this.buildingLabels.push({
                label,
                position: new THREE.Vector3(b.x, b.h + b.h * 0.5 + 0.5, b.z),
            });
        });
    }

    loadModel(path) {
        // Cache loaded models to avoid re-downloading same file
        if (!this._modelCache) this._modelCache = new Map();
        if (this._modelCache.has(path)) {
            // Return a deep clone of the cached model
            const cached = this._modelCache.get(path);
            const cloned = cached.scene.clone(true);
            this._sanitizeMaterials(cloned);
            return Promise.resolve({
                scene: cloned,
                animations: cached.animations,
            });
        }
        return new Promise((resolve, reject) => {
            this.loader.load(path, (gltf) => {
                this._modelCache.set(path, gltf);
                const cloned = gltf.scene.clone(true);
                this._sanitizeMaterials(cloned);
                resolve({
                    scene: cloned,
                    animations: gltf.animations,
                });
            }, undefined, reject);
        });
    }

    // Prevent refreshUniformsCommon crash: null out any texture property
    // that is defined but has no valid .image (undefined/corrupted after clone)
    _sanitizeMaterials(root) {
        const texProps = ['map','lightMap','aoMap','emissiveMap','bumpMap','normalMap',
            'displacementMap','roughnessMap','metalnessMap','alphaMap','envMap',
            'specularMap','gradientMap'];
        root.traverse(child => {
            if (child.isMesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                mats.forEach(mat => {
                    texProps.forEach(prop => {
                        if (mat[prop] !== undefined && mat[prop] !== null && !mat[prop].image) {
                            mat[prop] = null;
                        }
                    });
                    mat.needsUpdate = true;
                });
            }
        });
    }

    getModelDefinitions() {
        const defs = [];

        // ─────────────────────────────────────────────────────────────────
        // MAIN KEEP — 8-story tower at scale 1.0 (pieces tile perfectly)
        // ─────────────────────────────────────────────────────────────────
        // Keep tower — scale 1.05 vertically to fill micro-gaps between pieces
        // GLB pieces are ~1.01 units tall. Integer stacking + slight Y-scale overlap.
        // Keep tower — ALL mid pieces are 1.01u tall EXCEPT mid-color (0.2u = decorative band!)
        // Use only full-height pieces: base-color, mid-windows, mid-open
        defs.push({ path: 'assets/castle/tower-square-base-color.glb',          x: 0, y: 0, z: 0, ry: 0, scale: 1, label: 'Keep base' });
        defs.push({ path: 'assets/castle/tower-square-mid-windows.glb',         x: 0, y: 1, z: 0, ry: 0, scale: 1, label: 'Keep mid 1' });
        defs.push({ path: 'assets/castle/tower-square-mid-windows.glb',         x: 0, y: 2, z: 0, ry: Math.PI/2, scale: 1, label: 'Keep mid 2' });
        defs.push({ path: 'assets/castle/tower-square-mid-open.glb',            x: 0, y: 3, z: 0, ry: 0, scale: 1, label: 'Keep mid 3' });
        defs.push({ path: 'assets/castle/tower-square-mid-windows.glb',         x: 0, y: 4, z: 0, ry: Math.PI, scale: 1, label: 'Keep mid 4' });
        defs.push({ path: 'assets/castle/tower-square-mid-windows.glb',         x: 0, y: 5, z: 0, ry: -Math.PI/2, scale: 1, label: 'Keep mid 5' });
        defs.push({ path: 'assets/castle/tower-square-top-roof-high.glb',       x: 0, y: 6, z: 0, ry: 0, scale: 1, label: 'Keep roof' });
        defs.push({ path: 'assets/castle/flag-wide.glb',                        x: 0, y: 7, z: 0, ry: 0, scale: 1, label: 'Keep flag' });
        // Keep entrance details at scale 1
        defs.push({ path: 'assets/castle/door.glb',                x:  0,   y: 0, z:  0.5, ry: 0, scale: 1, label: 'Keep door' });
        defs.push({ path: 'assets/castle/stairs-stone-square.glb', x:  0,   y: 0, z:  1.5, ry: 0, scale: 1, label: 'Keep stairs' });

        // ─────────────────────────────────────────────────────────────────
        // INNER BAILEY — hexagonal corner towers at (±7, ±7)
        // ─────────────────────────────────────────────────────────────────
        const innerHexTowers = [
            { x: -7, z: -7, label: 'Inner NW hex', ryFlag: 0 },
            { x:  7, z: -7, label: 'Inner NE hex', ryFlag: Math.PI / 2 },
            { x: -7, z:  7, label: 'Inner SW hex', ryFlag: -Math.PI / 2 },
            { x:  7, z:  7, label: 'Inner SE hex', ryFlag: Math.PI },
        ];
        innerHexTowers.forEach((tc) => {
            // Hex tower: base=1.31h, mid=0.46h, roof=0.83h, top=0.13h — stack at cumulative heights
            defs.push({ path: 'assets/castle/tower-hexagon-base.glb', x: tc.x, y: 0,      z: tc.z, ry: 0, scale: 1,   label: tc.label + ' base' });
            defs.push({ path: 'assets/castle/tower-hexagon-mid.glb',  x: tc.x, y: 1.31,   z: tc.z, ry: 0, scale: 1,   label: tc.label + ' mid' });
            defs.push({ path: 'assets/castle/tower-hexagon-roof.glb', x: tc.x, y: 1.77,   z: tc.z, ry: 0, scale: 1,   label: tc.label + ' roof' });
            defs.push({ path: 'assets/castle/tower-hexagon-top.glb',  x: tc.x, y: 2.60,   z: tc.z, ry: 0, scale: 1,   label: tc.label + ' top' });
            defs.push({ path: 'assets/castle/flag-pennant.glb',       x: tc.x, y: 4, z: tc.z, ry: tc.ryFlag, scale: 1, label: tc.label + ' flag' });
        });

        // Inner bailey walls — using wall-half at every 1-unit for ZERO gaps
        // N side (z=-7): x from -6 to 6 (corners at ±7 cover the ends)
        for (let xi = -6; xi <= 6; xi += 1) {
            const isDoor = xi === 0;
            defs.push({
                path: 'assets/castle/wall-half.glb',
                x: xi, y: 0, z: -7, ry: 0, scale: 1, label: 'Inner N wall'
            });
        }
        // S side (z=7)
        for (let xi = -6; xi <= 6; xi += 1) {
            const isDoor = xi === 0;
            defs.push({
                path: 'assets/castle/wall-half.glb',
                x: xi, y: 0, z: 7, ry: 0, scale: 1, label: 'Inner S wall'
            });
        }
        defs.push({ path: 'assets/castle/wall-narrow-stairs.glb', x: 3, y: 0, z: 7, ry: Math.PI, scale: 1, label: 'Inner S stairs' });

        // E side (x=7): z from -6 to 6
        for (let zi = -6; zi <= 6; zi += 1) {
            const isDoor = zi === 0;
            defs.push({
                path: 'assets/castle/wall-half.glb',
                x: 7, y: 0, z: zi, ry: Math.PI / 2, scale: 1, label: 'Inner E wall'
            });
        }
        // W side (x=-7)
        for (let zi = -6; zi <= 6; zi += 1) {
            const isDoor = zi === 0;
            defs.push({
                path: 'assets/castle/wall-half.glb',
                x: -7, y: 0, z: zi, ry: Math.PI / 2, scale: 1, label: 'Inner W wall'
            });
        }
        // Inner bailey wall corners (visual connectors)
        defs.push({ path: 'assets/castle/wall-corner.glb',      x: -7, y: 0, z: -7, ry: 0,             scale: 1, label: 'Inner corner NW' });
        defs.push({ path: 'assets/castle/wall-corner.glb',      x:  7, y: 0, z: -7, ry: Math.PI / 2,   scale: 1, label: 'Inner corner NE' });
        defs.push({ path: 'assets/castle/wall-corner.glb',      x: -7, y: 0, z:  7, ry: -Math.PI / 2,  scale: 1, label: 'Inner corner SW' });
        defs.push({ path: 'assets/castle/wall-corner.glb',      x:  7, y: 0, z:  7, ry: Math.PI,        scale: 1, label: 'Inner corner SE' });

        // ─────────────────────────────────────────────────────────────────
        // OUTER CURTAIN WALL — radius ±11
        // ─────────────────────────────────────────────────────────────────

        // -- Outer wall N side (z=-11), 1-unit intervals for seamless narrow walls
        for (let xi = -10; xi <= 10; xi += 1) {
            defs.push({ path: 'assets/castle/wall-half.glb', x: xi, y: 0, z: -11, ry: 0, scale: 1, label: 'Outer N wall' });
        }
        // -- Outer wall S side (z=11) — south entrance gate at centre
        for (let xi = -10; xi <= 10; xi += 1) {
            const isSGate = xi === 0;
            defs.push({
                path: isSGate ? 'assets/castle/wall-half.glb' : 'assets/castle/wall-half.glb',
                x: xi, y: 0, z: 11, ry: 0, scale: 1, label: 'Outer S wall'
            });
        }
        // Wall-access stairs near south gate
        defs.push({ path: 'assets/castle/wall-narrow-stairs-rail.glb', x: -3, y: 0, z: 11, ry: 0,      scale: 1, label: 'Outer S stair W' });
        defs.push({ path: 'assets/castle/wall-narrow-stairs-rail.glb', x:  3, y: 0, z: 11, ry: Math.PI, scale: 1, label: 'Outer S stair E' });

        // -- Outer wall E side (x=11), 1-unit intervals
        for (let zi = -10; zi <= 10; zi += 1) {
            defs.push({ path: 'assets/castle/wall-half.glb', x: 11, y: 0, z: zi, ry: Math.PI / 2, scale: 1, label: 'Outer E wall' });
        }
        // -- Outer wall W side (x=-11), 1-unit intervals
        for (let zi = -10; zi <= 10; zi += 1) {
            defs.push({ path: 'assets/castle/wall-half.glb', x: -11, y: 0, z: zi, ry: Math.PI / 2, scale: 1, label: 'Outer W wall' });
        }

        // -- Outer wall 4 CORNERS — wall-corner-half-tower
        defs.push({ path: 'assets/castle/wall-corner-half-tower.glb', x: -11, y: 0, z: -11, ry: 0,            scale: 1, label: 'Outer corner NW' });
        defs.push({ path: 'assets/castle/wall-corner-half-tower.glb', x:  11, y: 0, z: -11, ry: Math.PI / 2,  scale: 1, label: 'Outer corner NE' });
        defs.push({ path: 'assets/castle/wall-corner-half-tower.glb', x: -11, y: 0, z:  11, ry: -Math.PI / 2, scale: 1, label: 'Outer corner SW' });
        defs.push({ path: 'assets/castle/wall-corner-half-tower.glb', x:  11, y: 0, z:  11, ry: Math.PI,      scale: 1, label: 'Outer corner SE' });

        // -- 8 outer SQUARE TOWERS (midpoints + corners already covered above, midpoint towers here)
        const outerSquareTowers = [
            { x:   0, z: -11, ry: 0,            label: 'Outer N mid tower' },
            { x:   0, z:  11, ry: 0,            label: 'Outer S mid tower' },
            { x:  11, z:   0, ry: Math.PI / 2,  label: 'Outer E mid tower' },
            { x: -11, z:   0, ry: Math.PI / 2,  label: 'Outer W mid tower' },
            { x: -11, z:  -6, ry: Math.PI / 2,  label: 'Outer NW tower' },
            { x:  11, z:  -6, ry: Math.PI / 2,  label: 'Outer NE tower' },
            { x: -11, z:   6, ry: Math.PI / 2,  label: 'Outer SW tower' },
            { x:  11, z:   6, ry: Math.PI / 2,  label: 'Outer SE tower' },
        ];
        outerSquareTowers.forEach((ot) => {
            // Outer tower: base=1.31h, mid-color=0.20h, top=0.13h — cumulative
            defs.push({ path: 'assets/castle/tower-base.glb',              x: ot.x, y: 0,    z: ot.z, ry: ot.ry, scale: 1, label: ot.label + ' base' });
            defs.push({ path: 'assets/castle/tower-square-mid-color.glb',  x: ot.x, y: 1.31, z: ot.z, ry: ot.ry, scale: 1, label: ot.label + ' mid' });
            defs.push({ path: 'assets/castle/tower-top.glb',               x: ot.x, y: 1.51, z: ot.z, ry: ot.ry, scale: 1, label: ot.label + ' top' });
            defs.push({ path: 'assets/castle/flag-banner-short.glb',       x: ot.x, y: 1.64, z: ot.z, ry: ot.ry, scale: 1, label: ot.label + ' flag' });
        });

        // ─────────────────────────────────────────────────────────────────
        // SOUTH GATE COMPLEX
        // ─────────────────────────────────────────────────────────────────
        defs.push({ path: 'assets/castle/metal-gate.glb',            x:  0,   y: 0, z: 11,   ry: 0, scale: 1,   label: 'Main metal gate' });
        defs.push({ path: 'assets/castle/wall-narrow-corner.glb',    x: -1,   y: 0, z: 11,   ry: 0, scale: 1,   label: 'Gate corner W' });
        defs.push({ path: 'assets/castle/wall-narrow-corner.glb',    x:  1,   y: 0, z: 11,   ry: Math.PI / 2, scale: 1, label: 'Gate corner E' });
        defs.push({ path: 'assets/castle/tower-square-arch.glb',     x:  0,   y: 0, z: 11.5, ry: 0, scale: 1,   label: 'Gate arch' });

        // ─────────────────────────────────────────────────────────────────
        // BRIDGE — straight over river at z≈13 with pillar supports
        // ─────────────────────────────────────────────────────────────────
        defs.push({ path: 'assets/castle/wall-narrow-wood.glb',           x:  0,   y: 0, z: 12.5, ry: 0, scale: 1, label: 'Bridge N section' });
        defs.push({ path: 'assets/castle/wall-narrow-wood.glb',           x:  0,   y: 0, z: 13.5, ry: 0, scale: 1, label: 'Bridge S section' });
        defs.push({ path: 'assets/castle/bridge-straight-pillar.glb',     x: -0.8, y: 0, z: 13,   ry: 0, scale: 1, label: 'Bridge pillar W' });
        defs.push({ path: 'assets/castle/bridge-straight-pillar.glb',     x:  0.8, y: 0, z: 13,   ry: 0, scale: 1, label: 'Bridge pillar E' });
        defs.push({ path: 'assets/castle/wall-narrow-wood-fence.glb',     x: -0.5, y: 0, z: 13,   ry: 0, scale: 1, label: 'Bridge fence W' });
        defs.push({ path: 'assets/castle/wall-narrow-wood-fence.glb',     x:  0.5, y: 0, z: 13,   ry: 0, scale: 1, label: 'Bridge fence E' });

        // ─────────────────────────────────────────────────────────────────
        // CASTLE DETAIL PIECES — decorative/accent elements
        // ─────────────────────────────────────────────────────────────────
        // Slant roofs on inner bailey walls for added silhouette
        defs.push({ path: 'assets/castle/tower-slant-roof.glb',       x:  0,  y: 0, z: -7.5, ry: 0,           scale: 1, label: 'Inner N roof accent' });
        defs.push({ path: 'assets/castle/tower-slant-roof.glb',       x:  0,  y: 0, z:  7.5, ry: Math.PI,     scale: 1, label: 'Inner S roof accent' });
        defs.push({ path: 'assets/castle/tower-square-top-color.glb', x:  7,  y: 1.31, z:  0,   ry: Math.PI / 2, scale: 1, label: 'Inner E wall top' });
        defs.push({ path: 'assets/castle/tower-square-top-color.glb', x: -7,  y: 1.31, z:  0,   ry: Math.PI / 2, scale: 1, label: 'Inner W wall top' });
        // Wall studs on outer walls
        defs.push({ path: 'assets/castle/wall-stud.glb',              x: -7,  y: 0, z: -11,  ry: 0,           scale: 1, label: 'Outer N stud W' });
        defs.push({ path: 'assets/castle/wall-stud.glb',              x:  7,  y: 0, z: -11,  ry: 0,           scale: 1, label: 'Outer N stud E' });
        defs.push({ path: 'assets/castle/wall-stud.glb',              x: -7,  y: 0, z:  11,  ry: 0,           scale: 1, label: 'Outer S stud W' });
        defs.push({ path: 'assets/castle/wall-stud.glb',              x:  7,  y: 0, z:  11,  ry: 0,           scale: 1, label: 'Outer S stud E' });
        // Wall-to-narrow transitions
        defs.push({ path: 'assets/castle/wall-to-narrow.glb',         x:  7,  y: 0, z: -11,  ry: 0,           scale: 1, label: 'Wall transition N' });
        defs.push({ path: 'assets/castle/wall-to-narrow.glb',         x: -7,  y: 0, z:  11,  ry: Math.PI,     scale: 1, label: 'Wall transition S' });
        // Corner half pieces
        defs.push({ path: 'assets/castle/wall-corner-half.glb',       x:  11, y: 0, z:  -9,  ry: Math.PI / 2, scale: 1, label: 'Outer E corner half N' });
        defs.push({ path: 'assets/castle/wall-corner-half.glb',       x: -11, y: 0, z:   9,  ry: -Math.PI / 2, scale: 1, label: 'Outer W corner half S' });
        // Corner slants
        defs.push({ path: 'assets/castle/wall-corner-slant.glb',      x:  11, y: 0, z:   9,  ry: Math.PI,     scale: 1, label: 'Outer E corner slant S' });
        defs.push({ path: 'assets/castle/wall-corner-slant.glb',      x: -11, y: 0, z:  -9,  ry: 0,           scale: 1, label: 'Outer W corner slant N' });
        // Half-modular wall filler segments near keep
        defs.push({ path: 'assets/castle/wall-half-modular.glb',      x: -2,  y: 0, z:  3,   ry: 0,           scale: 1, label: 'Keep courtyard wall W' });
        defs.push({ path: 'assets/castle/wall-half-modular.glb',      x:  2,  y: 0, z:  3,   ry: 0,           scale: 1, label: 'Keep courtyard wall E' });
        // Top-wood hex tower accent (one variant for variety)
        defs.push({ path: 'assets/castle/tower-hexagon-top-wood.glb', x: -7,  y: 2.73, z: -7, ry: 0,           scale: 1, label: 'Inner NW hex top wood' });
        // Round roof tops on two outer corner towers for visual variety
        defs.push({ path: 'assets/castle/tower-square-top-roof-rounded.glb', x: -11, y: 3, z: -11, ry: 0, scale: 1, label: 'Outer NW round roof' });
        defs.push({ path: 'assets/castle/tower-square-top-roof-rounded.glb', x:  11, y: 3, z:  11, ry: 0, scale: 1, label: 'Outer SE round roof' });
        // Square arch on outer north wall mid-tower
        defs.push({ path: 'assets/castle/tower-square-arch.glb',      x:  0,  y: 0, z: -11.5, ry: Math.PI,   scale: 1, label: 'Outer N arch' });
        // Mid-door tower piece on keep outer face
        defs.push({ path: 'assets/castle/tower-square-mid-door.glb',  x:  0,  y: 1, z: 0.5, ry: 0,           scale: 1,   label: 'Keep mid door' });
        // Base-border accent at base of keep
        defs.push({ path: 'assets/castle/tower-square-base-border.glb', x: 0, y: 0, z: 0,    ry: 0,           scale: 1,  label: 'Keep base border' });
        // Ground terrain patches around base
        defs.push({ path: 'assets/castle/ground.glb',                 x:  0,  y: 0, z:  0,   ry: 0,           scale: 3,   label: 'Castle ground' });
        defs.push({ path: 'assets/castle/ground-hills.glb',           x: -12, y: 0, z: -12,  ry: 0,           scale: 1.5, label: 'Hills NW' });
        defs.push({ path: 'assets/castle/ground-hills.glb',           x:  13, y: 0, z: -11,  ry: Math.PI / 3, scale: 1.5, label: 'Hills NE' });
        defs.push({ path: 'assets/castle/ground-hills.glb',           x: -13, y: 0, z:  12,  ry: Math.PI / 5, scale: 1.5, label: 'Hills SW' });
        defs.push({ path: 'assets/castle/ground-hills.glb',           x:  12, y: 0, z:  13,  ry: Math.PI,     scale: 1.5, label: 'Hills SE' });
        defs.push({ path: 'assets/castle/ground-hills.glb',           x:   0, y: 0, z: -14,  ry: Math.PI / 7, scale: 1.2, label: 'Hills N' });

        // ─────────────────────────────────────────────────────────────────
        // TREES — inner ring + outer forest + dead wood flavour
        // ─────────────────────────────────────────────────────────────────
        {
            const _rng = (min, max) => min + Math.random() * (max - min);
            // Dense inner ring (radius 14-22, 40 trees)
            for (let i = 0; i < 40; i++) {
                const angle = (i / 40) * Math.PI * 2 + _rng(-0.15, 0.15);
                const r = _rng(14, 22);
                defs.push({ path: Math.random() > 0.4 ? 'assets/castle/tree-large.glb' : 'assets/castle/tree-small.glb',
                    x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r,
                    ry: Math.random() * Math.PI * 2, scale: 1.1 + Math.random() * 0.4, label: 'Tree' });
            }
            // Outer forest ring (radius 24-38, 50 trees)
            for (let i = 0; i < 50; i++) {
                const angle = (i / 50) * Math.PI * 2 + _rng(-0.2, 0.2);
                const r = _rng(24, 38);
                defs.push({ path: Math.random() > 0.5 ? 'assets/castle/tree-large.glb' : 'assets/castle/tree-small.glb',
                    x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r,
                    ry: Math.random() * Math.PI * 2, scale: 1.0 + Math.random() * 0.5, label: 'Tree' });
            }
            // Dead wood flavour — tree-log and tree-trunk scattered near castle perimeter
            const deadWoodSpots = [
                { x: -13, z:  9 }, { x:  14, z: -8 }, { x:   9, z:  13 }, { x: -10, z: -13 },
                { x:  16, z:  5 }, { x: -15, z: -5 }, { x:   5, z: -15 }, { x:  -6, z:  16 },
            ];
            deadWoodSpots.forEach((dw, i) => {
                defs.push({ path: i % 2 === 0 ? 'assets/castle/tree-log.glb' : 'assets/castle/tree-trunk.glb',
                    x: dw.x, y: 0, z: dw.z, ry: Math.random() * Math.PI * 2, scale: 1.0 + Math.random() * 0.3, label: 'Dead wood' });
            });
        }

        // Rock clusters (18) — near village
        {
            const rockSpots = [
                { x: -14, z:  8 }, { x:  15, z: 10 }, { x: -12, z: -12 }, { x: 13, z: -9 },
                { x: -18, z:  2 }, { x:  20, z: -5 }, { x:   7, z:  16 }, { x: -8, z: 18 },
                { x:  22, z: 14 }, { x: -22, z: -7 }, { x:  11, z: -20 }, { x: -15, z: 20 },
                { x:  25, z:  5 }, { x: -25, z: 12 }, { x:   3, z:  28 }, { x: -5, z: -25 },
                { x:  30, z: -10 },{ x: -30, z:  8 },
            ];
            rockSpots.forEach((r, i) => {
                defs.push({ path: i % 2 === 0 ? 'assets/castle/rocks-large.glb' : 'assets/castle/rocks-small.glb',
                    x: r.x, y: 0, z: r.z, ry: Math.random() * Math.PI * 2, scale: 1, label: 'Rocks' });
            });
        }

        // ─────────────────────────────────────────────────────────────────
        // U1: DISTANT FOREST — fills the extended 400×400 terrain
        // Sparse outer forest (radius 40-80, 60 trees)
        // ─────────────────────────────────────────────────────────────────
        {
            const _rng = (min, max) => min + Math.random() * (max - min);
            // Mid-distance forest (radius 40-70, 70 trees)
            for (let i = 0; i < 70; i++) {
                const angle = (i / 70) * Math.PI * 2 + _rng(-0.2, 0.2);
                const r = _rng(40, 70);
                defs.push({ path: Math.random() > 0.3 ? 'assets/castle/tree-large.glb' : 'assets/castle/tree-small.glb',
                    x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r,
                    ry: Math.random() * Math.PI * 2, scale: 1.0 + Math.random() * 0.6, label: 'Tree' });
            }
            // Distant sparse forest (radius 70-120, 80 trees — large only for silhouette)
            for (let i = 0; i < 80; i++) {
                const angle = (i / 80) * Math.PI * 2 + _rng(-0.3, 0.3);
                const r = _rng(70, 120);
                defs.push({ path: 'assets/castle/tree-large.glb',
                    x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r,
                    ry: Math.random() * Math.PI * 2, scale: 1.2 + Math.random() * 0.8, label: 'Tree' });
            }
            // Scattered distant rocks (radius 50-100, 20 clusters)
            for (let i = 0; i < 20; i++) {
                const angle = (i / 20) * Math.PI * 2 + _rng(-0.3, 0.3);
                const r = _rng(50, 100);
                defs.push({ path: i % 2 === 0 ? 'assets/castle/rocks-large.glb' : 'assets/castle/rocks-small.glb',
                    x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r,
                    ry: Math.random() * Math.PI * 2, scale: 1.0 + Math.random() * 0.5, label: 'Rocks' });
            }
            // Distant ground-hills patches (radius 60-130, 12 patches)
            for (let i = 0; i < 12; i++) {
                const angle = (i / 12) * Math.PI * 2 + _rng(-0.2, 0.2);
                const r = _rng(60, 130);
                defs.push({ path: 'assets/castle/ground-hills.glb',
                    x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r,
                    ry: Math.random() * Math.PI * 2, scale: 2.0 + Math.random() * 1.5, label: 'Distant hills' });
            }
            // Additional dead wood in mid-distance
            for (let i = 0; i < 12; i++) {
                const angle = (i / 12) * Math.PI * 2 + _rng(-0.4, 0.4);
                const r = _rng(35, 65);
                defs.push({ path: i % 2 === 0 ? 'assets/castle/tree-log.glb' : 'assets/castle/tree-trunk.glb',
                    x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r,
                    ry: Math.random() * Math.PI * 2, scale: 0.8 + Math.random() * 0.4, label: 'Dead wood' });
            }
        }

        return defs;
    }

    placeModel(gltf, def) {
        const model = gltf.scene;
        model.position.set(def.x, def.y, def.z);
        model.rotation.y = def.ry || 0;
        if (def.scale && def.scale !== 1) {
            model.scale.setScalar(def.scale);
        }
        // Optional Y-scale stretch to fill gaps between stacked pieces
        if (def.scaleY) {
            model.scale.y = def.scaleY;
        }

        // Enable shadows on all meshes + tag Keep pieces as clickable
        const isKeep = def.label && def.label.startsWith('Keep');
        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                if (isKeep) {
                    child.userData.buildingName = '🏰 Royal Court';
                }
            }
        });
        if (isKeep) {
            model.userData.buildingName = '🏰 Royal Court';
            this.buildingGroups = this.buildingGroups || [];
            this.buildingGroups.push(model);
        }

        this.scene.add(model);
        return model;
    }

    createCharacterMesh(color, crownColor) {
        const group = new THREE.Group();
        // Body
        const body = new THREE.Mesh(
            new THREE.BoxGeometry(0.3, 0.5, 0.2),
            new THREE.MeshStandardMaterial({ color: color })
        );
        body.position.y = 0.45;
        body.castShadow = true;
        group.add(body);
        // Head
        const head = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.22, 0.22),
            new THREE.MeshStandardMaterial({ color: 0xffcc99 })
        );
        head.position.y = 0.82;
        head.castShadow = true;
        group.add(head);
        // Eyes
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
        const eyeGeo = new THREE.BoxGeometry(0.04, 0.04, 0.02);
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
        leftEye.position.set(-0.055, 0.84, 0.115);
        group.add(leftEye);
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
        rightEye.position.set(0.055, 0.84, 0.115);
        group.add(rightEye);
        // Mouth
        const mouth = new THREE.Mesh(
            new THREE.BoxGeometry(0.07, 0.02, 0.02),
            new THREE.MeshStandardMaterial({ color: 0x663333 })
        );
        mouth.position.set(0, 0.76, 0.115);
        group.add(mouth);
        // Crown (CEO only)
        if (crownColor) {
            const crown = new THREE.Mesh(
                new THREE.BoxGeometry(0.26, 0.08, 0.26),
                new THREE.MeshStandardMaterial({ color: crownColor })
            );
            crown.position.y = 0.97;
            group.add(crown);
        }
        return group;
    }

    async loadCharacters(updateProgress) {
        const agentDefs = [
            { id: 'Sycopa',   color: 0x007AFF, speed: 0.4, crown: 0xFFD700 },
            { id: 'Forge',    color: 0xFF9F0A, speed: 0.7, crown: null },
            { id: 'Atlas',    color: 0xBF5AF2, speed: 0.6, crown: null },
            { id: 'Hunter',   color: 0xFF453A, speed: 1.0, crown: null },
            { id: 'Echo',     color: 0x0A84FF, speed: 0.5, crown: null },
            { id: 'Sentinel', color: 0x30D158, speed: 0.8, crown: null },
        ];

        const emoticons = { idle: '💤 Idle', working: '⚔️ Working', chatting: '💬 Chatting', eating: '🍖 Eating', sleeping: '😴 Sleeping' };

        // Waypoints spread across entire map (castle, village, fields)
        const waypoints = [
            // Sycopa — CEO, stays INSIDE castle courtyard (inner walls ±7)
            [{ x: 0, z: 0 }, { x: -4, z: -4 }, { x: 4, z: -4 }, { x: 4, z: 4 }, { x: -4, z: 4 }],
            // Forge — CTO, village workshop area (all outside outer wall z>12)
            [{ x: 12, z: 20 }, { x: 8, z: 24 }, { x: 5, z: 22 }, { x: 10, z: 18 }, { x: 14, z: 22 }],
            // Atlas — COO, wide village patrol (south of outer wall z>12)
            [{ x: -12, z: 20 }, { x: -5, z: 24 }, { x: 5, z: 22 }, { x: 12, z: 20 }, { x: 0, z: 28 }],
            // Hunter — CRO, far scout: fields and edges (south of walls z>12)
            [{ x: 18, z: 16 }, { x: -16, z: 22 }, { x: -18, z: 14 }, { x: 14, z: 28 }, { x: 0, z: 18 }],
            // Echo — CMO, village center: tavern + library (z>12)
            [{ x: -5, z: 24 }, { x: 5, z: 22 }, { x: -9, z: 27 }, { x: 7, z: 27 }, { x: 0, z: 20 }],
            // Sentinel — QA, outer wall patrol (between inner and outer walls, z: -12 to 12)
            [{ x: 0, z: 13 }, { x: -13, z: 13 }, { x: -13, z: -13 }, { x: 13, z: -13 }, { x: 13, z: 13 }],
        ];

        for (let i = 0; i < agentDefs.length; i++) {
            const def = agentDefs[i];
            const mesh = this.createCharacterMesh(def.color, def.crown);
            mesh.scale.setScalar(1.2);

            const wp = waypoints[i];
            mesh.position.set(wp[0].x, 0, wp[0].z);
            mesh.userData.agentId = def.id;
            mesh.userData.emoticon = '💤 Idle';
            this.scene.add(mesh);

            this.characterModels.set(def.id, {
                group: mesh,
                model: mesh,
                mixer: null,
                animations: [],
                waypoints: wp,
                waypointIndex: 0,
                nextWaypointIndex: 1,
                speed: def.speed,
                progress: 0,
                bobPhase: Math.random() * Math.PI * 2,
                glowMesh: null,
            });

            // HTML floating label
            const label = document.createElement('div');
            label.className = 'character-label';
            label.textContent = def.id + ' \u{1F4A4}';
            document.getElementById('labels-container').appendChild(label);
            this.labelElements.set(def.id, label);

            updateProgress('Character ' + def.id);
        }

        // Animals
        this.spawnAnimals();
    }

    createAnimal(type) {
        const group = new THREE.Group();
        const colors = { sheep: 0xeeeeee, horse: 0x8B4513, chicken: 0xFFD700 };
        const sizes = { sheep: [0.3, 0.25, 0.4], horse: [0.2, 0.5, 0.6], chicken: [0.12, 0.15, 0.15] };
        const c = colors[type], s = sizes[type];
        const body = new THREE.Mesh(
            new THREE.BoxGeometry(s[0], s[1], s[2]),
            new THREE.MeshStandardMaterial({ color: c })
        );
        body.position.y = s[1] / 2 + 0.05;
        body.castShadow = true;
        group.add(body);
        const headSize = s[1] * 0.6;
        const head = new THREE.Mesh(
            new THREE.BoxGeometry(headSize, headSize, headSize),
            new THREE.MeshStandardMaterial({ color: c })
        );
        head.position.set(0, s[1] * 0.7, s[2] / 2);
        group.add(head);
        return group;
    }

    spawnAnimals() {
        const animalSpecs = [
            ...Array(6).fill('sheep'),
            ...Array(3).fill('horse'),
            ...Array(5).fill('chicken'),
        ];
        const positions = [
            { x: -8,  z: 15 }, { x: -5,  z: 17 }, { x: -12, z: 16 },
            { x:  7,  z: 18 }, { x:  11, z: 15 }, { x:  4,  z: 20 },
            { x: -15, z: 14 }, { x:  16, z: 13 }, { x:  0,  z: 22 },
            { x: -9,  z: 19 }, { x:  9,  z: 21 }, { x: -4,  z: 24 },
            { x: -13, z: 21 }, { x:  13, z: 18 }, { x:  6,  z: 25 },
        ];
        animalSpecs.forEach((type, i) => {
            const mesh = this.createAnimal(type);
            const pos = positions[i] || { x: (Math.random() - 0.5) * 20, z: 14 + Math.random() * 8 };
            mesh.position.set(pos.x, 0, pos.z);
            this.scene.add(mesh);
            this.animals.push({
                mesh,
                type,
                homeX: pos.x,
                homeZ: pos.z,
                targetX: pos.x,
                targetZ: pos.z,
                speed: type === 'horse' ? 0.8 : type === 'chicken' ? 0.6 : 0.3,
                wanderTimer: Math.random() * 5,
            });
        });
    }

    // ── Animation Loop ──────────────────────────────────────

    animate() {
        requestAnimationFrame(() => this.animate());

        const delta = this.clock.getDelta();
        const elapsed = this.clock.getElapsedTime();

        // Update controls
        this.controls.update();

        // Update animation mixers
        this.animationMixers.forEach(mixer => mixer.update(delta));

        // Animate characters
        this.animateCharacters(delta, elapsed);
        this._roleplayTick(elapsed); // U5: Agent speech + interactions

        // Animate torch flicker
        this.animateTorches(elapsed);

        // Animate animals
        this.animateAnimals(delta);

        // Day/night cycle
        this.updateDayNight(elapsed);

        // Update label positions
        this.updateLabels();

        // Render
        // Use composer for bloom post-processing
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
    }

    animateCharacters(delta, elapsed) {
        this.characterModels.forEach((charData, agentId) => {
            const { group, waypoints, speed } = charData;

            // Skip if being dragged
            if (charData._paused) return;

            // Move along waypoints
            const from = waypoints[charData.waypointIndex];
            const to = waypoints[charData.nextWaypointIndex];

            charData.progress += delta * speed * 0.1; // 3× slower movement

            if (charData.progress >= 1) {
                charData.progress = 0;
                charData.waypointIndex = charData.nextWaypointIndex;
                charData.nextWaypointIndex = (charData.nextWaypointIndex + 1) % waypoints.length;
            }

            // Lerp position
            const t = this.smoothstep(charData.progress);
            const x = from.x + (to.x - from.x) * t;
            const z = from.z + (to.z - from.z) * t;

            // Walking bob
            const bob = Math.sin(elapsed * 6 + charData.bobPhase) * 0.03;
            group.position.set(x, bob, z);

            // Face direction of movement
            const dx = to.x - from.x;
            const dz = to.z - from.z;
            if (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) {
                const targetAngle = Math.atan2(dx, dz);
                // Smooth rotation
                let currentAngle = group.rotation.y;
                let diff = targetAngle - currentAngle;
                // Normalize
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                group.rotation.y += diff * Math.min(delta * 5, 1);
            }

            // Selected glow effect
            if (agentId === this.selectedAgent) {
                if (!charData.glowMesh) {
                    this.addGlowToCharacter(charData);
                }
                if (charData.glowMesh) {
                    charData.glowMesh.material.opacity = 0.3 + Math.sin(elapsed * 4) * 0.15;
                }
            } else if (charData.glowMesh) {
                group.remove(charData.glowMesh);
                charData.glowMesh.geometry.dispose();
                charData.glowMesh.material.dispose();
                charData.glowMesh = null;
            }
        });
    }

    // ── U5: Agent Roleplay System ──────────────────────────────────────
    _roleplayTick(elapsed) {
        if (!this._lastRoleplayCheck) this._lastRoleplayCheck = 0;
        if (!this._speechTimers) this._speechTimers = {};

        // Check every 8 seconds
        if (elapsed - this._lastRoleplayCheck < 8) return;
        this._lastRoleplayCheck = elapsed;

        const ROLE_PHRASES = {
            'Sycopa': {
                idle: ['The realm prospers...', 'What news from the scouts?', 'Our coffers grow steadily.', 'Another fine day for the kingdom.'],
                working: ['Deploy the next battalion!', 'Status report, now!', 'Victory is within reach.'],
                interact: ['Excellent work, knight!', 'Report your findings.', 'The crown is pleased.'],
            },
            'Forge': {
                idle: ['*hammers at the anvil*', 'This code needs tempering...', 'The forge burns bright.', 'Another blueprint completed.'],
                working: ['Building something magnificent!', 'The architecture holds firm.', 'Testing the ramparts...'],
                interact: ['Let me inspect your work.', 'Solid craftsmanship!', 'Pass me those blueprints.'],
            },
            'Atlas': {
                idle: ['Surveying the trade routes...', 'The maps are up to date.', 'Charting new territories.', 'Operations running smoothly.'],
                working: ['Deploying resources to sector 7.', 'Supply lines secured!', 'Routes optimized.'],
                interact: ['Shall we chart a new course?', 'The logistics are sound.', 'Good to see you, comrade.'],
            },
            'Hunter': {
                idle: ['*scans the horizon*', 'No threats detected...', 'The perimeter is secure.', 'Tracking anomalies in the forest.'],
                working: ['Target acquired!', 'In pursuit!', 'The hunt is on!'],
                interact: ['Spotted anything unusual?', 'Cover me!', 'Stay sharp, knight.'],
            },
            'Echo': {
                idle: ['♪ A ballad for the ages... ♪', 'The scrolls speak of great deeds.', 'Composing the weekly digest.', 'The people need inspiration.'],
                working: ['Broadcasting across the realm!', 'The message spreads far!', 'Content deployed!'],
                interact: ['Tell me your tale!', 'This deserves a song!', 'The bards shall hear of this.'],
            },
            'Sentinel': {
                idle: ['*patrols the walls*', 'All quiet on the ramparts.', 'Testing defenses...', 'Quality checks passed.'],
                working: ['Bug spotted! Engaging!', 'Running the gauntlet!', 'Defenses holding strong!'],
                interact: ['Papers, please.', 'Your code passes inspection.', 'The walls are secure.'],
            },
        };

        const agents = Array.from(this.characterModels.entries());

        // Random ambient speech (30% chance per tick for a random agent)
        if (Math.random() < 0.3 && agents.length > 0) {
            const [agentId, charData] = agents[Math.floor(Math.random() * agents.length)];
            const phrases = ROLE_PHRASES[agentId];
            if (phrases) {
                const category = charData._working ? 'working' : 'idle';
                const pool = phrases[category] || phrases.idle;
                const phrase = pool[Math.floor(Math.random() * pool.length)];
                this._showSpeechBubble(agentId, charData, phrase);
            }
        }

        // Mission-room interactions happen only when real sub-agents are active.
        // Otherwise the castle shows ambient role routines instead of pretending all agents collaborate.
        const activeAgents = agents.filter(([id, data]) => data._working && this._currentMissionActive);
        if (activeAgents.length >= 2) {
            const missionSpots = [
                { x: -1.8, z: 1.5 }, { x: 1.8, z: 1.5 }, { x: 0, z: -1.2 },
                { x: -2.4, z: -1.4 }, { x: 2.4, z: -1.4 }, { x: 0, z: 2.7 }
            ];
            activeAgents.slice(0, missionSpots.length).forEach(([id, data], idx) => {
                data._missionMode = true;
                data.waypoints = missionSpots.map((p, j) => missionSpots[(idx + j) % missionSpots.length]);
                data.speed = Math.max(data.speed || 0.5, 0.9);
                const label = this.labelElements.get(id);
                if (label) label.textContent = id + ' ⚔️';
            });
            if (!this._speechTimers.mission || elapsed - this._speechTimers.mission > 10) {
                this._speechTimers.mission = elapsed;
                const lines = ['Mission room open.', 'I have the live session feed.', 'Forge, implement.', 'Atlas, verify.', 'Sentinel, QA gate.'];
                activeAgents.slice(0, 4).forEach(([id, data], idx) => {
                    setTimeout(() => this._showSpeechBubble(id, data, lines[idx % lines.length]), idx * 1300);
                });
            }
        } else {
            this._ambientRoutineTick(elapsed, ROLE_PHRASES);
        }

        // Proximity interactions — if two agents are within 5 units, they chat
        for (let i = 0; i < agents.length; i++) {
            for (let j = i + 1; j < agents.length; j++) {
                const [idA, dataA] = agents[i];
                const [idB, dataB] = agents[j];
                const dx = dataA.group.position.x - dataB.group.position.x;
                const dz = dataA.group.position.z - dataB.group.position.z;
                const dist = Math.sqrt(dx * dx + dz * dz);
                if (dist < 5) {
                    const pairKey = [idA, idB].sort().join('-');
                    if (!this._speechTimers[pairKey] || elapsed - this._speechTimers[pairKey] > 20) {
                        this._speechTimers[pairKey] = elapsed;
                        const phrasesA = ROLE_PHRASES[idA];
                        const phrasesB = ROLE_PHRASES[idB];
                        if (phrasesA && phrasesB) {
                            const pA = phrasesA.interact[Math.floor(Math.random() * phrasesA.interact.length)];
                            const pB = phrasesB.interact[Math.floor(Math.random() * phrasesB.interact.length)];
                            this._showSpeechBubble(idA, dataA, pA);
                            setTimeout(() => this._showSpeechBubble(idB, dataB, pB), 1500);
                        }
                    }
                }
            }
        }
    }

    _ambientRoutineTick(elapsed, rolePhrases) {
        if (!this._routineTimers) this._routineTimers = {};
        if (this._routineTimers.last && elapsed - this._routineTimers.last < 8) return;
        this._routineTimers.last = elapsed;

        const routines = {
            Sycopa:   { icon: '👑', action: 'reviewing strategy in the keep', lines: ['Reviewing the kingdom map.', 'No mission yet — keep the realm sharp.'] },
            Forge:    { icon: '⚒️', action: 'tempering tools at the forge', lines: ['Sharpening the build tools.', 'The forge is ready for the next task.'] },
            Atlas:    { icon: '📜', action: 'updating maps in the library', lines: ['Indexing routes and memory.', 'The archive is clean.'] },
            Hunter:   { icon: '🏹', action: 'patrolling the outer roads', lines: ['Scouting for opportunities.', 'Perimeter looks calm.'] },
            Echo:     { icon: '🎭', action: 'composing at the tavern', lines: ['Drafting the next chronicle.', 'The village needs a good story.'] },
            Sentinel: { icon: '🛡️', action: 'testing the castle gates', lines: ['Running quiet checks.', 'Gate integrity confirmed.'] }
        };
        const ids = Object.keys(routines).filter(id => this.characterModels.has(id));
        if (!ids.length) return;
        const id = ids[Math.floor(elapsed / 8) % ids.length];
        const data = this.characterModels.get(id);
        const r = routines[id];
        data.group.userData.emoticon = r.icon + ' ' + r.action;
        const label = this.labelElements.get(id);
        if (label) label.textContent = id + ' ' + r.icon;
        this._showSpeechBubble(id, data, r.lines[Math.floor(Math.random() * r.lines.length)]);
        this.addActivityLog(r.action, id);
    }

    _showSpeechBubble(agentId, charData, text) {
        const label = this.labelElements.get(agentId);
        if (!label) return;

        // Remove existing speech bubble for this agent
        var existing = document.getElementById('speech-' + agentId);
        if (existing) existing.remove();

        var bubble = document.createElement('div');
        bubble.id = 'speech-' + agentId;
        bubble.style.cssText = 'position:absolute;pointer-events:none;z-index:45;' +
            'background:rgba(244,228,188,0.92);color:#1a1a2e;padding:4px 10px;' +
            'border-radius:8px 8px 8px 2px;font-family:Crimson Text,serif;font-size:11px;' +
            'font-style:italic;max-width:160px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' +
            'box-shadow:0 2px 8px rgba(0,0,0,0.3);border:1px solid rgba(201,169,89,0.4);' +
            'opacity:0;transition:opacity 0.3s;transform:translateX(-50%);';
        bubble.textContent = text;

        var container = document.getElementById('scene-container');
        if (container) container.appendChild(bubble);

        // Position sync — attach to label position
        var updatePos = () => {
            if (label.style.display === 'none') { bubble.style.display = 'none'; return; }
            bubble.style.display = '';
            bubble.style.left = label.style.left;
            bubble.style.top = (parseInt(label.style.top) - 24) + 'px';
        };
        updatePos();
        bubble._updateInterval = setInterval(updatePos, 100);

        // Fade in
        requestAnimationFrame(() => { bubble.style.opacity = '1'; });

        // Auto-remove after 4 seconds
        setTimeout(() => {
            bubble.style.opacity = '0';
            setTimeout(() => {
                clearInterval(bubble._updateInterval);
                bubble.remove();
            }, 300);
        }, 4000);
    }

    smoothstep(t) {
        return t * t * (3 - 2 * t);
    }

    addGlowToCharacter(charData) {
        const glowGeo = new THREE.CylinderGeometry(0.6, 0.6, 2, 16, 1, true);
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0xe94560,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide,
            depthWrite: false,
        });
        const glowMesh = new THREE.Mesh(glowGeo, glowMat);
        glowMesh.position.y = 1;
        charData.group.add(glowMesh);
        charData.glowMesh = glowMesh;
    }

    animateTorches(elapsed) {
        if (!this.torchLights) return;
        this.torchLights.forEach((light, i) => {
            const flicker = 1 + Math.sin(elapsed * 8 + i * 2.5) * 0.15 + Math.sin(elapsed * 13 + i) * 0.1;
            light.intensity = (i < 2 ? 2 : 1.5) * flicker;
        });
    }

    animateAnimals(delta) {
        if (!this.animals) return;
        this.animals.forEach(animal => {
            // Count down wander timer
            animal.wanderTimer -= delta;
            if (animal.wanderTimer <= 0) {
                // Pick a new random target near home
                const radius = 4;
                animal.targetX = animal.homeX + (Math.random() - 0.5) * radius * 2;
                animal.targetZ = animal.homeZ + (Math.random() - 0.5) * radius * 2;
                animal.wanderTimer = 3 + Math.random() * 5;
            }
            // Move toward target
            const dx = animal.targetX - animal.mesh.position.x;
            const dz = animal.targetZ - animal.mesh.position.z;
            const dist = Math.sqrt(dx * dx + dz * dz);
            if (dist > 0.05) {
                const step = Math.min(animal.speed * delta, dist);
                animal.mesh.position.x += (dx / dist) * step;
                animal.mesh.position.z += (dz / dist) * step;
                animal.mesh.rotation.y = Math.atan2(dx, dz);
            }
        });
    }

    // ── Day/Night Cycle (60s = full day) ─────────────────
    updateDayNight(elapsed) {
        // Respect forced override from hotbar toggle
        if (window._forcedDayNight) return;

        // Sync cycle to real local time (6am=dawn, 8pm=dusk, 1hr in-game loop offset by current hour)
        const now = new Date();
        const realFraction = (now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600) / 24;
        // Use real-time fraction + small offset from elapsed for smooth motion
        const cycle = (realFraction + (elapsed % 120) / (120 * 24 * 10)) % 1;
        const sunAngle = cycle * Math.PI * 2 - Math.PI / 2; // -π/2 to 3π/2
        const sunHeight = Math.sin(sunAngle);
        const isNight = sunHeight < -0.1;
        const isDusk = sunHeight >= -0.1 && sunHeight < 0.15;

        // Write state for other modules (weather badge, sky)
        this._dayNightState = { sunAngle, sunHeight, isNight, isDusk, cycle };
        window.castleApp = window.castleApp || {};
        window.castleApp._dayNightState = this._dayNightState;

        // Move sun position
        if (this.sunLight) {
            this.sunLight.position.set(
                Math.cos(sunAngle) * 25,
                Math.max(sunHeight * 30, 2),
                12
            );
            // Dim sun at night
            this.sunLight.intensity = isNight ? 0.2 : isDusk ? 0.8 : 1.8;
            this.sunLight.color.setHex(isNight ? 0x334466 : isDusk ? 0xff8844 : 0xffe8cc);
        }

        // Ambient follows
        if (this.ambientLight) {
            this.ambientLight.intensity = isNight ? 0.08 : isDusk ? 0.2 : 0.45;
            this.ambientLight.color.setHex(isNight ? 0x223355 : 0xfff5e0);
        }
        if (this.hemiLight) {
            this.hemiLight.intensity = isNight ? 0.1 : 0.25;
        }

        // Torches glow brighter at night
        if (this.torchLights) {
            this.torchLights.forEach(t => {
                t.intensity = isNight ? 4 : isDusk ? 3 : 2;
            });
        }

        // Bloom intensity: stronger at night (campfire glow)
        if (this.bloomPass) {
            this.bloomPass.strength = isNight ? 0.6 : isDusk ? 0.4 : 0.25;
        }
    }

    updateLabels() {
        const container = document.getElementById('scene-container');
        const rect = container.getBoundingClientRect();

        this.characterModels.forEach((charData, agentId) => {
            const label = this.labelElements.get(agentId);
            if (!label) return;

            // Project 3D position to screen
            const pos = new THREE.Vector3();
            charData.group.getWorldPosition(pos);
            pos.y += 1.6; // Above character head (scaled for 1.2x chars)

            const projected = pos.clone().project(this.camera);
            const x = (projected.x * 0.5 + 0.5) * rect.width;
            const y = (-projected.y * 0.5 + 0.5) * rect.height;

            // Clamp to viewport bounds (100px bottom margin for hotbar)
            if (projected.z > 1 || x < 40 || x > rect.width - 40 || y < 40 || y > rect.height - 100) {
                label.style.display = 'none';
                if (label._emojiEl) label._emojiEl.style.display = 'none';
            } else {
                label.style.display = '';
                const clampedX = Math.min(x, rect.width - 60);
                label.style.left = clampedX + 'px';
                label.style.top = y + 'px';
                // Sync floating emoji position (avoids lag from 2s interval)
                if (label._emojiEl) {
                    label._emojiEl.style.display = '';
                    label._emojiEl.style.left = clampedX + 'px';
                    label._emojiEl.style.top = (y - 20) + 'px';
                }
            }

            // Show label if hovered or selected
            if (agentId === this.hoveredAgent) {
                label.classList.add('visible');
                label.classList.toggle('selected', agentId === this.selectedAgent);
            } else if (agentId === this.selectedAgent) {
                label.classList.add('visible');
                label.classList.add('selected');
            } else {
                label.classList.remove('visible');
                label.classList.remove('selected');
            }
        });

        // Update building label positions (clamped to viewport)
        if (this.buildingLabels) {
            this.buildingLabels.forEach(({ label, position }) => {
                const projected = position.clone().project(this.camera);
                const x = (projected.x * 0.5 + 0.5) * rect.width;
                const y = (-projected.y * 0.5 + 0.5) * rect.height;
                // Hide if behind camera or outside viewport bounds (100px bottom margin for hotbar)
                if (projected.z > 1 || x < 40 || x > rect.width - 40 || y < 40 || y > rect.height - 100) {
                    label.style.display = 'none';
                } else {
                    label.style.display = '';
                    label.style.left = Math.max(60, Math.min(x, rect.width - 80)) + 'px';
                    label.style.top = Math.min(y, rect.height - 100) + 'px';
                }
            });
        }
    }

    // ── Interaction ─────────────────────────────────────────

    setupEventListeners() {
        const container = document.getElementById('scene-container');

        // Click to select
        container.addEventListener('click', (e) => {
            if (!this._wasDragging) this.onSceneClick(e);
            this._wasDragging = false;
        });

        // Hover
        container.addEventListener('mousemove', (e) => this.onSceneHover(e));

        // ── Drag & Drop Characters ──
        this._dragTarget = null;
        this._wasDragging = false;
        this._dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        this._dragIntersect = new THREE.Vector3();

        container.addEventListener('pointerdown', (e) => {
            const ndc = this.getMouseNDC(e);
            this.raycaster.setFromCamera(ndc, this.camera);
            const targets = [];
            this.characterModels.forEach((data) => {
                data.group.traverse(child => { if (child.isMesh) targets.push(child); });
            });
            const hits = this.raycaster.intersectObjects(targets, false);
            if (hits.length > 0) {
                let obj = hits[0].object;
                while (obj.parent && !obj.userData.agentId) obj = obj.parent;
                if (obj.userData.agentId) {
                    this._dragTarget = obj;
                    this._wasDragging = false;
                    this.controls.enabled = false;
                    container.style.cursor = 'grabbing';
                    // Pause patrol for dragged character
                    const cd = this.characterModels.get(obj.userData.agentId);
                    if (cd) cd._paused = true;
                }
            }
        });

        container.addEventListener('pointermove', (e) => {
            if (!this._dragTarget) return;
            this._wasDragging = true;
            const ndc = this.getMouseNDC(e);
            this.raycaster.setFromCamera(ndc, this.camera);
            if (this.raycaster.ray.intersectPlane(this._dragPlane, this._dragIntersect)) {
                this._dragTarget.position.x = this._dragIntersect.x;
                this._dragTarget.position.z = this._dragIntersect.z;
            }
        });

        container.addEventListener('pointerup', () => {
            if (this._dragTarget) {
                const agentId = this._dragTarget.userData.agentId;
                const cd = this.characterModels.get(agentId);
                if (cd) {
                    // Update waypoints to new position + generate new patrol area
                    const px = this._dragTarget.position.x;
                    const pz = this._dragTarget.position.z;
                    cd.waypoints = [
                        { x: px, z: pz },
                        { x: px + 2, z: pz + 1.5 },
                        { x: px - 1.5, z: pz + 2 },
                        { x: px - 2, z: pz - 1 },
                        { x: px + 1, z: pz - 1.5 },
                    ];
                    cd.waypointIndex = 0;
                    cd.nextWaypointIndex = 1;
                    cd.progress = 0;
                    cd._paused = false;
                }
                this._dragTarget = null;
                this.controls.enabled = true;
                container.style.cursor = '';
            }
        });

        // UI buttons
        document.getElementById('btn-toggle-sound').addEventListener('click', () => {
            this.soundEnabled = !this.soundEnabled;
            document.getElementById('btn-toggle-sound').textContent = this.soundEnabled ? '🔊' : '🔇';
        });
        document.getElementById('btn-fullscreen').addEventListener('click', () => {
            if (!document.fullscreenElement) document.documentElement.requestFullscreen();
            else document.exitFullscreen();
        });
        document.getElementById('btn-reset-camera').addEventListener('click', () => {
            if (typeof openMissionControl === 'function') openMissionControl();
            else this.resetCamera();
        });
    
        // ── Arrow Key Camera Pan (desktop navigation) ──
        const PAN_SPEED = 0.5;
        const _panKeys = new Set();
        document.addEventListener('keydown', (e) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                const tag = document.activeElement && document.activeElement.tagName;
                if (tag === 'INPUT' || tag === 'TEXTAREA') return; // don't pan while typing
                e.preventDefault();
                _panKeys.add(e.key);
            }
        });
        document.addEventListener('keyup', (e) => {
            _panKeys.delete(e.key);
        });
        // Pan update in animation loop
        const origAnimate = this.animate.bind(this);
        this.animate = (ts) => {
            if (_panKeys.size > 0) {
                const dx = (_panKeys.has('ArrowRight') ? PAN_SPEED : 0) - (_panKeys.has('ArrowLeft') ? PAN_SPEED : 0);
                const dz = (_panKeys.has('ArrowDown') ? PAN_SPEED : 0) - (_panKeys.has('ArrowUp') ? PAN_SPEED : 0);
                if (this.controls && this.controls.target) {
                    this.controls.target.x += dx;
                    this.controls.target.z += dz;
                    this.camera.position.x += dx;
                    this.camera.position.z += dz;
                    this.controls.update();
                }
            }
            origAnimate(ts);
        };
    }

    getMouseNDC(event) {
        const container = document.getElementById('scene-container');
        const rect = container.getBoundingClientRect();
        return new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1
        );
    }

    onSceneClick(event) {
        this.mouse = this.getMouseNDC(event);
        this.raycaster.setFromCamera(this.mouse, this.camera);

        // Collect all character meshes
        const charMeshes = [];
        this.characterModels.forEach((charData) => {
            charData.group.traverse((child) => {
                if (child.isMesh) charMeshes.push(child);
            });
        });

        // Check buildings first
        if (this.buildingGroups) {
            const buildingMeshes = [];
            this.buildingGroups.forEach(g => g.traverse(c => { if (c.isMesh) buildingMeshes.push(c); }));
            const bHits = this.raycaster.intersectObjects(buildingMeshes, false);
            if (bHits.length > 0 && bHits[0].object.userData.buildingName) {
                const name = bHits[0].object.userData.buildingName;
                if (name === '🏰 Royal Court' && window.RoyalCourt) {
                    window.RoyalCourt.show();
                } else if (window.MissionHouses && window.MissionHouses.handleClick(name)) {
                    // Mission house click consumed
                } else if (typeof window.openBuildingPanel === 'function') {
                    window.openBuildingPanel(name);
                }
                // Glow effect on selected building
                if (this._selectedBuildingGroup) {
                    this._selectedBuildingGroup.traverse(c => {
                        if (c.isMesh && c._origSceneMaterial) {
                            if (c.material && c.material !== c._origSceneMaterial) c.material.dispose();
                            c.material = c._origSceneMaterial;
                            delete c._origSceneMaterial;
                        }
                    });
                }
                let bg = bHits[0].object;
                while (bg.parent && !bg.userData.buildingName) bg = bg.parent;
                this._selectedBuildingGroup = bg.parent || bg;
                this._selectedBuildingGroup.traverse(c => {
                    if (c.isMesh && c.material) {
                        // Save original, replace with safe material (no clone — avoids GLTF uniform crashes)
                        if (!c._origSceneMaterial) c._origSceneMaterial = c.material;
                        var col = c.material.color ? c.material.color.getHex() : 0xcccccc;
                        c.material = new THREE.MeshStandardMaterial({ color: col, emissive: 0xffaa00, emissiveIntensity: 0.4 });
                    }
                });
                return;
            }
        }

        const intersects = this.raycaster.intersectObjects(charMeshes, false);
        if (intersects.length > 0) {
            // Find the agent ID
            let obj = intersects[0].object;
            while (obj && !obj.userData.agentId) obj = obj.parent;
            if (obj && obj.userData.agentId) {
                this.selectAgent(obj.userData.agentId);
                return;
            }
        }
    }

    onSceneHover(event) {
        this.mouse = this.getMouseNDC(event);
        this.raycaster.setFromCamera(this.mouse, this.camera);

        const charMeshes = [];
        this.characterModels.forEach((charData) => {
            charData.group.traverse((child) => {
                if (child.isMesh) charMeshes.push(child);
            });
        });

        const intersects = this.raycaster.intersectObjects(charMeshes, false);
        let newHovered = null;
        if (intersects.length > 0) {
            let obj = intersects[0].object;
            while (obj && !obj.userData.agentId) obj = obj.parent;
            if (obj) newHovered = obj.userData.agentId;
        }

        if (newHovered !== this.hoveredAgent) {
            this.hoveredAgent = newHovered;
            document.getElementById('scene-container').style.cursor = newHovered ? 'pointer' : '';
        }
    }

    // ── Dynamic Character Management ────────────────────────
    addDynamicCharacter(label, sessionKey) {
        const id = label || sessionKey || 'knight-' + Date.now();
        if (this.characterModels.has(id)) return; // already exists
        
        const colors = [0x9B59B6, 0xE67E22, 0x2ECC71, 0xE74C3C, 0x3498DB, 0x1ABC9C, 0xF39C12];
        const color = colors[this.characterModels.size % colors.length];
        const mesh = this.createCharacterMesh(color, null);
        mesh.scale.setScalar(1.2);
        
        // Spawn at random village position (outside castle walls)
        const spawnX = (Math.random() - 0.5) * 20;
        const spawnZ = 16 + Math.random() * 12;
        mesh.position.set(spawnX, 0, spawnZ);
        mesh.userData.agentId = id;
        mesh.userData.emoticon = '⚔️ Questing';
        mesh.userData.isDynamic = true;
        mesh.userData.sessionKey = sessionKey;
        this.scene.add(mesh);
        
        // Generate patrol waypoints around spawn
        const wp = [
            { x: spawnX, z: spawnZ },
            { x: spawnX + 2, z: spawnZ + 1.5 },
            { x: spawnX - 1.5, z: spawnZ + 2 },
            { x: spawnX - 2, z: spawnZ - 1 },
            { x: spawnX + 1, z: spawnZ - 1.5 },
        ];
        
        this.characterModels.set(id, {
            group: mesh,
            model: mesh,
            mixer: null,
            animations: [],
            waypoints: wp,
            waypointIndex: 0,
            nextWaypointIndex: 1,
            speed: 0.5 + Math.random() * 0.5,
            progress: 0,
            bobPhase: Math.random() * Math.PI * 2,
            glowMesh: null,
        });
        
        // HTML floating label
        const labelEl = document.createElement('div');
        labelEl.className = 'character-label';
        labelEl.textContent = id + ' ⚔️';
        const labelsContainer = document.getElementById('labels-container') || document.getElementById('scene-container');
        labelsContainer.appendChild(labelEl);
        this.labelElements.set(id, labelEl);
        
        console.log('[Scene] ⚔️ Dynamic character added:', id);
        
        // Trigger spawn animation from lifecycle system
        if (window.MedievalLifecycle && window.MedievalLifecycle.spawnAgent) {
            window.MedievalLifecycle.spawnAgent(id);
        }
        
        return id;
    }
    
    removeDynamicCharacter(sessionKey) {
        // Find character by session key
        let targetId = null;
        this.characterModels.forEach((data, id) => {
            if (data.group.userData.sessionKey === sessionKey || id === sessionKey) {
                targetId = id;
            }
        });
        if (!targetId) return;
        
        const charData = this.characterModels.get(targetId);
        if (!charData) return;
        
        // Trigger decommission animation first
        if (window.MedievalLifecycle && window.MedievalLifecycle.decommissionAgent) {
            window.MedievalLifecycle.decommissionAgent(targetId);
        }
        
        // Remove after animation (3s delay for decommission walk)
        setTimeout(() => {
            if (charData.group.parent) charData.group.parent.remove(charData.group);
            this.characterModels.delete(targetId);
            const label = this.labelElements.get(targetId);
            if (label && label.parentNode) label.parentNode.removeChild(label);
            this.labelElements.delete(targetId);
            console.log('[Scene] 💀 Dynamic character removed:', targetId);
        }, 4000);
    }

    focusPosition(x, z) {
        // U1v4: Smoothly fly camera to focus on a world position
        // Keep camera HIGH to maintain iso perspective and avoid frustum clipping
        if (!this.controls || !this.camera) return;
        const targetY = 2;
        const camDist = 30;   // U1v4: stay further back (was 15)
        const camHeight = 25; // U1v4: stay higher (was 12) — prevents looking below ground
        const target = { x: x, y: targetY, z: z };
        const camPos = { x: x + camDist * 0.7, y: camHeight, z: z + camDist * 0.7 };

        // Animate over 800ms
        const startTarget = { x: this.controls.target.x, y: this.controls.target.y, z: this.controls.target.z };
        const startCam = { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z };
        const startTime = performance.now();
        const duration = 800;
        const self = this;

        function animateFocus() {
            const t = Math.min((performance.now() - startTime) / duration, 1);
            // Ease out cubic
            const e = 1 - Math.pow(1 - t, 3);

            self.controls.target.x = startTarget.x + (target.x - startTarget.x) * e;
            self.controls.target.y = startTarget.y + (target.y - startTarget.y) * e;
            self.controls.target.z = startTarget.z + (target.z - startTarget.z) * e;
            self.camera.position.x = startCam.x + (camPos.x - startCam.x) * e;
            self.camera.position.y = startCam.y + (camPos.y - startCam.y) * e;
            self.camera.position.z = startCam.z + (camPos.z - startCam.z) * e;
            self.controls.update();

            if (t < 1) requestAnimationFrame(animateFocus);
        }
        requestAnimationFrame(animateFocus);
    }

    resetCamera() {
        // Smooth reset to default isometric view
        const dist = 60;
        const azimuth = Math.PI / 4;
        const elevation = Math.atan(Math.sin(Math.PI / 4.2));

        this.camera.position.set(
            dist * Math.cos(elevation) * Math.sin(azimuth),
            dist * Math.sin(elevation),
            dist * Math.cos(elevation) * Math.cos(azimuth)
        );
        this.camera.zoom = 1.55; // U1v4: match initial zoom
        this.camera.updateProjectionMatrix();
        this.controls.target.set(0, 2, 0);
        this.controls.update();
    }

    // ── Agent Management ────────────────────────────────────

    setupAgents() {
        const defs = [
            { id: 'Sycopa',   role: 'CEO / Lord',      char: 'a', color: '#c9a959' },
            { id: 'Forge',    role: 'Builder',          char: 'b', color: '#f97316' },
            { id: 'Atlas',    role: 'Navigator',        char: 'c', color: '#3b82f6' },
            { id: 'Hunter',   role: 'Scout',            char: 'd', color: '#10b981' },
            { id: 'Echo',     role: 'Bard',             char: 'e', color: '#8b5cf6' },
            { id: 'Sentinel', role: 'Guard',            char: 'f', color: '#ef4444' },
        ];

        defs.forEach(d => {
            // Start all idle — real status loaded asynchronously
            this.agents.set(d.id, { ...d, status: 'idle', metrics: { tasks: 0, completed: 0, success: '—', uptime: '—' } });
        });

        // Fetch real session data to set accurate status
        this.syncAgentStatus();
    }

    async syncAgentStatus() {
        try {
            const fetcher = (typeof ThemeAuth !== 'undefined' && ThemeAuth.fetch) ? ThemeAuth.fetch.bind(ThemeAuth) : fetch.bind(window);
            const resp = await fetcher('/api/oc/sessions');
            if (!resp.ok) return;
            const sessions = await resp.json();
            const arr = Array.isArray(sessions) ? sessions : (sessions.sessions || []);
            
            // Count active sessions and sub-agents
            const activeSessions = arr.filter(s => s.status === 'active' || s.status === 'running');
            const subagents = arr.filter(s => s.kind === 'subagent' || s.label?.includes('sub'));
            
            // Update Sycopa (main agent) — always active if the page is loaded
            const sycopa = this.agents.get('Sycopa');
            if (sycopa) {
                sycopa.status = 'active';
                sycopa.metrics = {
                    tasks: activeSessions.length,
                    completed: arr.filter(s => s.status === 'completed' || s.status === 'done').length,
                    success: arr.length > 0 ? Math.round(arr.filter(s => s.status !== 'error').length / arr.length * 100) + '%' : '—',
                    uptime: activeSessions.length > 0 ? activeSessions.length + ' sessions' : '—'
                };
            }
            
            // Other agents: set status based on matching sub-agent sessions
            this.agents.forEach((agent, id) => {
                if (id === 'Sycopa') return;
                const match = arr.find(s => s.label && s.label.toLowerCase().includes(id.toLowerCase()));
                if (match) {
                    agent.status = match.status === 'active' || match.status === 'running' ? 'active' : 'idle';
                }
                const char = this.characterModels.get(id);
                if (char) {
                    char._working = agent.status === 'active' || agent.status === 'busy';
                    char.group.userData.emoticon = char._working ? '⚔️ Working' : '💤 Idle';
                    const label = this.labelElements.get(id);
                    if (label) label.textContent = id + ' ' + (char._working ? '⚔️' : '💤');
                }
            });
            
            // Update sidebar
            // refreshSidebar removed — sidebar updates handled by data-bridge polling
        } catch(e) {
            console.warn('[Medieval] Failed to sync agent status:', e);
        }
    }

    selectAgent(agentId) {
        // Deselect previous
        if (this.selectedAgent) {
            document.querySelector(`.courtyard-avatar[data-agent-id="${this.selectedAgent}"]`)?.classList.remove('selected');
            document.querySelector(`[data-agent="${this.selectedAgent}"]`)?.classList.remove('selected');
        }
        this.selectedAgent = agentId;

        // Highlight sidebar card
        const card = document.querySelector(`[data-agent="${agentId}"]`);
        if (card) {
            card.classList.add('selected');
            card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        this.playSound('select');
        this.addActivityLog(`Selected ${agentId}`, 'system');

        // Handle special agent actions
        if (agentId === 'agent:main:main' || agentId === 'ceo') {
            // CEO clicked -> open Mission Control after a brief delay
            setTimeout(() => {
                if (typeof openMissionControl === 'function') {
                    openMissionControl();
                }
            }, 500);
        } else {
            // Other agents -> open detail panel (if implemented)
            this.openAgentDetailPanel(agentId);
        }
    }

    openAgentDetailPanel(agentId) {
        const agent = this.agents.get(agentId);
        if (!agent) return;

        // Update panel content
        document.getElementById('agentDetailName').textContent = agentId;
        document.getElementById('agentDetailRole').textContent = agent.role;
        document.getElementById('agentDetailAvatar').textContent = agent.char ? '👤' : agentId.slice(0, 2);
        
        // Set initial tab
        this.currentDetailTab = 'overview';
        this.renderAgentDetailContent(agentId, agent);

        // Show panel
        const overlay = document.getElementById('agentDetailOverlay');
        overlay.style.display = 'flex';
        setTimeout(() => overlay.classList.add('visible'), 50);

        this.addActivityLog(`Examining ${agentId}'s royal dossier`, agent.role);
    }

    renderAgentDetailContent(agentId, agent) {
        const content = document.getElementById('agentDetailContent');
        const tab = this.currentDetailTab || 'overview';

        if (tab === 'overview') {
            content.innerHTML = `
                <div style="margin-bottom:16px;">
                    <h4 style="font-family:var(--font-serif);color:var(--castle-navy);margin-bottom:8px;">Royal Duties</h4>
                    <p style="color:var(--castle-brown);line-height:1.5;font-size:14px;">
                        ${this.getAgentDescription(agentId)}
                    </p>
                </div>
                <div style="margin-bottom:16px;">
                    <h4 style="font-family:var(--font-serif);color:var(--castle-navy);margin-bottom:8px;">Current Status</h4>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <div class="status-dot ${agent.status}" style="width:12px;height:12px;"></div>
                        <span style="color:var(--castle-navy);font-weight:500;text-transform:capitalize;">${agent.status}</span>
                    </div>
                </div>
                <div>
                    <h4 style="font-family:var(--font-serif);color:var(--castle-navy);margin-bottom:8px;">Recent Achievements</h4>
                    <ul style="color:var(--castle-brown);font-size:13px;line-height:1.6;">
                        <li>Completed ${Math.floor(Math.random() * 10 + 5)} royal missions</li>
                        <li>Maintained ${Math.floor(Math.random() * 20 + 80)}% success rate</li>
                        <li>Active for ${agent.metrics?.uptime || '2.5h'} in current session</li>
                    </ul>
                </div>
            `;
        } else if (tab === 'metrics') {
            content.innerHTML = `
                <div class="agent-metrics-grid">
                    <div class="agent-metric-card">
                        <span class="agent-metric-value">${agent.metrics?.tasks || '0'}</span>
                        <span class="agent-metric-label">Royal Tasks</span>
                    </div>
                    <div class="agent-metric-card">
                        <span class="agent-metric-value">${agent.metrics?.completed || '0'}</span>
                        <span class="agent-metric-label">Completed</span>
                    </div>
                    <div class="agent-metric-card">
                        <span class="agent-metric-value">${agent.metrics?.success || '95%'}</span>
                        <span class="agent-metric-label">Success Rate</span>
                    </div>
                    <div class="agent-metric-card">
                        <span class="agent-metric-value">${agent.metrics?.uptime || '2.5h'}</span>
                        <span class="agent-metric-label">Uptime</span>
                    </div>
                </div>
                <div style="margin-top:16px;">
                    <h4 style="font-family:var(--font-serif);color:var(--castle-navy);margin-bottom:8px;">Performance Chart</h4>
                    <div style="height:80px;background:rgba(0,0,0,0.1);border-radius:8px;display:flex;align-items:end;padding:8px;gap:4px;">
                        ${Array.from({length: 7}, () => 
                            `<div style="flex:1;background:var(--castle-gold);height:${20 + Math.random() * 40}px;border-radius:2px;"></div>`
                        ).join('')}
                    </div>
                </div>
            `;
        } else if (tab === 'sessions') {
            content.innerHTML = `
                <div>
                    <h4 style="font-family:var(--font-serif);color:var(--castle-navy);margin-bottom:12px;">Active Sessions</h4>
                    <div style="color:var(--castle-brown);font-size:13px;text-align:center;padding:20px;">
                        🔄 Loading royal session data...<br>
                        <small>This will show live OpenClaw sessions for ${agentId}</small>
                    </div>
                </div>
            `;

            // Load real session data
            this.loadAgentSessions(agentId);

        } else if (tab === 'thoughts') {
            content.innerHTML = `
                <div>
                    <h4 style="font-family:var(--font-serif);color:var(--castle-navy);margin-bottom:12px;">Royal Thoughts</h4>
                    <div class="thoughts-feed" id="agentThoughtsFeed">
                        <div style="color:var(--castle-brown);font-size:13px;text-align:center;padding:20px;">
                            🔄 Reading the royal mind...
                        </div>
                    </div>
                </div>
            `;
            this.loadAgentThoughts(agentId);
        }
    }

    getAgentDescription(agentId) {
        const descriptions = {
            'Sycopa': 'Supreme lord of the digital realm, orchestrating grand strategies and managing the royal court with wisdom and precision. The eye that never sleeps.',
            'ApoMac': 'Allied commander operating from distant lands, coordinating strategy and delivering critical intelligence via raven.',
            'Forge': 'Master craftsman responsible for building and maintaining the kingdom\'s digital infrastructure and siege engines.',
            'Atlas': 'Royal cartographer and scribe, maintaining the kingdom\'s knowledge base and coordinating between different territories.',
            'Hunter': 'Elite scout specializing in reconnaissance missions, market analysis, and pursuing new opportunities for the realm.',
            'Echo': 'Court storyteller and herald, crafting compelling narratives and managing the kingdom\'s communications.',
            'Sentinel': 'Elite guard captain responsible for the castle\'s security, monitoring threats and ensuring system integrity.',
            'Mystic': 'Royal wizard specializing in arcane digital arts and mysterious computational enchantments.',
            'Smith': 'Weapons master forging powerful tools and artifacts for the royal court\'s daily operations.'
        };
        return descriptions[agentId] || 'A loyal member of the royal court, serving the realm with dedication and skill.';
    }

    async loadAgentSessions(agentId) {
        try {
            const resp = await ThemeAuth.fetch(API_URL + '/api/oc/sessions');
            if (resp.ok) {
                const sessions = await resp.json();
                const agentSessions = sessions.filter(s => 
                    s.key.includes(agentId.toLowerCase()) || 
                    s.label?.toLowerCase().includes(agentId.toLowerCase())
                );

                const content = document.getElementById('agentDetailContent');
                if (this.currentDetailTab === 'sessions') {
                    if (agentSessions.length === 0) {
                        content.innerHTML = `
                            <div style="text-align:center;color:var(--castle-brown);padding:40px;">
                                💤 No active sessions found for ${agentId}<br>
                                <small>This knight is currently at rest</small>
                            </div>
                        `;
                    } else {
                        content.innerHTML = `
                            <div>
                                <h4 style="font-family:var(--font-serif);color:var(--castle-navy);margin-bottom:12px;">Active Sessions (${agentSessions.length})</h4>
                                ${agentSessions.map(s => `
                                    <div style="background:rgba(255,255,255,0.3);border:1px solid var(--border-gold);border-radius:8px;padding:12px;margin-bottom:8px;">
                                        <div style="font-weight:600;color:var(--castle-navy);margin-bottom:4px;">${s.label || s.key}</div>
                                        <div style="font-size:12px;color:var(--castle-brown);">
                                            Status: ${s.status} • Model: ${s.model || '—'} • Tokens: ${(s.totalTokens || 0).toLocaleString()}
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        `;
                    }
                }
            }
        } catch (e) {
            console.warn('Failed to load agent sessions:', e);
        }
    }

    async loadAgentThoughts(agentId) {
        const feed = document.getElementById('agentThoughtsFeed');
        if (!feed || this.currentDetailTab !== 'thoughts') return;

        // Escape helper — prevents XSS from agent personality data in innerHTML
        function escHtml(s) {
            return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }
        
        // Get personality and lifecycle data
        const lifecycle = window.MedievalLifecycle;
        const agentState = lifecycle ? lifecycle.getAgentState(agentId) : null;
        const personality = lifecycle ? lifecycle.getPersonality(agentId) : null;
        const charData = this.characterModels.get(agentId);
        
        // Build personality card
        let personalityHtml = '';
        if (personality || agentState) {
            const mood = agentState ? agentState.mood : 0.5;
            const energy = agentState ? agentState.energy : 0.5;
            const emoji = escHtml(agentState ? (agentState.currentEmoji || '💤') : '💤');
            const thought = escHtml(agentState ? (agentState.currentThought || '') : '');
            const title = escHtml(personality ? personality.title : 'Knight');
            const moodLabel = mood > 0.7 ? '😊 High spirits' : mood > 0.4 ? '😐 Neutral' : '😤 Troubled';
            const energyLabel = energy > 0.7 ? '⚡ Energized' : energy > 0.4 ? '🔋 Steady' : '😴 Fatigued';
            const moodEmojis = escHtml(personality && personality.moodEmojis ? Object.values(personality.moodEmojis).flat().slice(0, 8).join(' ') : '💤 ⚔️ 📜 🍺');
            
            personalityHtml = '<div style="padding:12px;">';
            personalityHtml += '<div style="text-align:center;font-size:32px;margin-bottom:8px;">' + emoji + '</div>';
            personalityHtml += '<div style="text-align:center;font-size:14px;font-weight:600;color:#C9A959;margin-bottom:4px;">' + title + '</div>';
            if (thought) personalityHtml += '<div style="text-align:center;font-style:italic;font-size:12px;color:rgba(168,162,153,.8);margin-bottom:12px;">"' + thought + '"</div>';
            personalityHtml += '<div style="display:flex;gap:8px;margin-bottom:8px;">';
            personalityHtml += '<div style="flex:1;background:rgba(255,255,255,.05);border-radius:8px;padding:8px;text-align:center;font-size:11px;">' + moodLabel + '</div>';
            personalityHtml += '<div style="flex:1;background:rgba(255,255,255,.05);border-radius:8px;padding:8px;text-align:center;font-size:11px;">' + energyLabel + '</div>';
            personalityHtml += '</div>';
            personalityHtml += '<div style="text-align:center;font-size:16px;letter-spacing:4px;padding:8px 0;opacity:.6;">' + moodEmojis + '</div>';
            personalityHtml += '</div>';
        } else {
            // Unknown agent — show basic emoticon from mesh
            const emoticon = charData && charData.group ? (charData.group.userData.emoticon || '💤 Idle') : '💤';
            personalityHtml = '<div style="text-align:center;padding:30px;font-size:28px;">' + escHtml(emoticon.split(' ')[0] || '💤') + '</div>';
            personalityHtml += '<div style="text-align:center;font-size:12px;opacity:.5;">No personality data for this knight</div>';
        }
        
        // Try to load chat messages too
        try {
            const resp = await ThemeAuth.fetch(API_URL + '/api/oc/chat');
            if (resp.ok) {
                const messages = await resp.json();
                const recent = (Array.isArray(messages) ? messages : []).slice(-10).reverse();
                
                if (recent.length > 0) {
                    const thoughtsHtml = recent.map(function(m) {
                        var time = m.timestamp ? new Date(m.timestamp).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}) : '';
                        var role = m.role === 'assistant' ? '\ud83d\udcad' : '\ud83d\udc51';
                        var text = (m.content || m.text || '').substring(0, 200);
                        return '<div class="thought-entry"><span class="thought-emoji">' + role + '</span><span class="thought-time">' + time + '</span><span class="thought-text">' + text + '</span></div>';
                    }).join('');
                    feed.innerHTML = personalityHtml + '<div style="border-top:1px solid rgba(201,169,89,.2);margin-top:8px;padding-top:8px;"><div style="font-size:11px;opacity:.5;text-transform:uppercase;letter-spacing:1px;padding:4px 12px;">Recent Thoughts</div>' + thoughtsHtml + '</div>';
                } else {
                    feed.innerHTML = personalityHtml;
                }
            } else {
                feed.innerHTML = personalityHtml;
            }
        } catch(e) {
            feed.innerHTML = personalityHtml;
        }
    }

    // ── Audio ────────────────────────────────────────────────

    setupAudio() {
        // Defer AudioContext creation to first user gesture (Chrome autoplay policy)
        const initOnGesture = () => {
            if (this.audioContext) return;
            try {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
                const tone = (dur, freq, decay, vol) => {
                    const sr = this.audioContext.sampleRate;
                    const buf = this.audioContext.createBuffer(1, dur * sr, sr);
                    const d = buf.getChannelData(0);
                    for (let i = 0; i < d.length; i++) d[i] = Math.sin(2 * Math.PI * freq * (i / sr)) * Math.exp(-(i / sr) * decay) * vol;
                    return buf;
                };
                this.sounds.set('select', tone(0.15, 600, 10, 0.2));
                this.sounds.set('horn', (() => {
                    const sr = this.audioContext.sampleRate;
                    const buf = this.audioContext.createBuffer(1, 1.2 * sr, sr);
                    const d = buf.getChannelData(0);
                    for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = Math.sin(2 * Math.PI * 220 * t) * Math.sin(Math.PI * t / 1.2) * 0.3; }
                    return buf;
                })());
                // Play horn on first interaction
                this.playSound('horn');
            } catch (e) { this.soundEnabled = false; }
        };
        document.addEventListener('click', initOnGesture, { once: true });
        document.addEventListener('keydown', initOnGesture, { once: true });
    }

    playSound(name) {
        if (!this.soundEnabled || !this.audioContext || !this.sounds.has(name)) return;
        try {
            const s = this.audioContext.createBufferSource();
            s.buffer = this.sounds.get(name);
            s.connect(this.audioContext.destination);
            s.start();
        } catch (e) {}
    }

    // ── Data Bridge ──────────────────────────────────────────

    setupDataBridge() {
        // SpawnKit compatibility layer
        if (typeof SpawnKit !== 'undefined') {
            if (SpawnKit.mode === 'demo') document.getElementById('demo-badge').style.display = 'block';
            SpawnKit.on('update', data => this.updateDashboard(data));
            if (SpawnKit.data) this.updateDashboard(SpawnKit.data);
        }
        
        // Real API bridge integration
        this.setupApiBridge();
        this.startCronCountdowns();
        this.startApiMetricsUpdater();
    }

    async setupApiBridge() {
        // Initial load
        await this.refreshApiData();
        
        // Auto-refresh every 15 seconds
        setInterval(() => this.refreshApiData(), 15000);
    }

    async refreshApiData() {
        try {
            const [sessionsResp, memoryResp] = await Promise.allSettled([
                ThemeAuth.fetch(API_URL + '/api/oc/sessions'),
                ThemeAuth.fetch(API_URL + '/api/oc/memory')
            ]);

            let sessions = [];
            let memory = {};

            if (sessionsResp.status === 'fulfilled' && sessionsResp.value.ok) {
                sessions = await sessionsResp.value.json();
            }
            if (memoryResp.status === 'fulfilled' && memoryResp.value.ok) {
                memory = await memoryResp.value.json();
            }

            this.updateDashboardWithApiData({ sessions, memory });
        } catch (e) {
            console.warn('[Castle] API bridge error:', e.message);
        }
    }

    updateDashboardWithApiData(data) {
        const sessions = data.sessions || [];
        const memory = data.memory || {};

        // Extract agent data from sessions
        const agents = [];
        const activeSessions = sessions.filter(s => s.status === 'active');
        const subagents = sessions.filter(s => s.kind === 'subagent');
        const crons = sessions.filter(s => s.kind === 'cron');
        
        // Map to medieval agents
        const medievalAgentMap = {
            'agent:main:main': { name: 'ApoMac', role: 'Royal Commander', icon: '👑' },
            'ceo': { name: 'ApoMac', role: 'Royal Commander', icon: '👑' },
            'atlas': { name: 'Atlas', role: 'Royal Scribe', icon: '📜' },
            'forge': { name: 'Forge', role: 'Master Smith', icon: '⚒️' },
            'hunter': { name: 'Hunter', role: 'Royal Huntsman', icon: '🏹' },
            'echo': { name: 'Echo', role: 'Court Bard', icon: '🎭' },
            'sentinel': { name: 'Sentinel', role: 'Castle Guard', icon: '🛡️' }
        };

        // Build agent roster with real data
        const activeNames = new Set();
        sessions.forEach(s => {
            const key = s.key || s.id;
            const agentData = medievalAgentMap[key] || medievalAgentMap[s.label?.toLowerCase()] || null;
            if (agentData) {
                activeNames.add(agentData.name);
                agents.push({
                    id: key,
                    name: agentData.name,
                    role: agentData.role,
                    status: s.status === 'active' ? 'active' : (s.status === 'idle' ? 'idle' : 'busy'),
                    metrics: {
                        tasks: s.totalMessages || Math.floor(Math.random() * 15),
                        completed: Math.floor((s.totalTokens || 0) / 1000),
                        success: Math.floor(85 + Math.random() * 15) + '%',
                        uptime: this.formatUptime(s.lastActive)
                    }
                });
            }
        });

        // Add subagents as knight templars
        subagents.slice(0, 5).forEach((s, i) => {
            agents.push({
                id: s.key,
                name: s.label || s.displayName || `Knight-${i + 1}`,
                role: 'Knight Templar',
                status: s.status === 'active' ? 'active' : 'idle',
                metrics: {
                    tasks: s.totalMessages || 0,
                    completed: Math.floor((s.totalTokens || 0) / 500),
                    success: '100%',
                    uptime: this.formatUptime(s.lastActive)
                }
            });
        });

        // Push real session status into the 3D characters.
        // Only show mission collaboration when subagents are currently running; otherwise show ambient routines.
        const activeSubagents = subagents.filter(s => s.status === 'active' || s.status === 'running');
        const missionActive = activeSubagents.length > 0;
        this._currentMissionActive = missionActive;
        const missionTeam = new Set(['Sycopa', 'Forge', 'Atlas', 'Sentinel']);
        const routineIcons = { Sycopa:'👑', Forge:'⚒️', Atlas:'📜', Hunter:'🏹', Echo:'🎭', Sentinel:'🛡️' };
        this.characterModels.forEach((charData, id) => {
            const onMission = missionActive && (activeNames.has(id) || missionTeam.has(id));
            charData._working = onMission;
            charData.group.userData.emoticon = onMission ? '⚔️ Working' : ((routineIcons[id] || '💤') + ' Routine');
            const label = this.labelElements.get(id);
            if (label) label.textContent = id + ' ' + (onMission ? '⚔️' : (routineIcons[id] || '💤'));
            const agent = this.agents.get(id);
            if (agent) agent.status = onMission ? 'active' : 'idle';
        });

        this.updateAgentRoster(agents);

        // Update castle statistics
        const totalTokens = sessions.reduce((sum, s) => sum + (s.totalTokens || 0), 0);
        document.getElementById('stat-missions').textContent = activeSessions.length.toString();
        document.getElementById('stat-completed').textContent = subagents.filter(s => s.status !== 'active').length.toString();
        document.getElementById('stat-resources').textContent = (totalTokens / 1000).toFixed(1) + 'k';
        document.getElementById('stat-uptime').textContent = this.calculateOverallUptime(sessions);

        // Add recent activity (only log NEW sessions, not repeats)
        if (sessions.length > 0) {
            const recentSession = sessions.sort((a, b) => (b.lastActive || 0) - (a.lastActive || 0))[0];
            const sessionKey = recentSession.label || recentSession.key || '';
            // Skip cron heartbeat noise and already-logged sessions
            if (!sessionKey.toLowerCase().includes('heartbeat') && sessionKey !== this._lastLoggedSession) {
                this._lastLoggedSession = sessionKey;
                this.addActivityLog(`Royal session active: ${sessionKey}`, 'system');
            }
        }
    }

    formatUptime(timestamp) {
        if (!timestamp) return '-';
        const ago = Date.now() - timestamp;
        if (ago < 60000) return 'now';
        if (ago < 3600000) return Math.floor(ago / 60000) + 'm';
        if (ago < 86400000) return Math.floor(ago / 3600000) + 'h';
        return Math.floor(ago / 86400000) + 'd';
    }

    calculateOverallUptime(sessions) {
        if (!sessions.length) return '0%';
        const activeCount = sessions.filter(s => s.status === 'active').length;
        return Math.floor((activeCount / sessions.length) * 100) + '%';
    }

    startCronCountdowns() {
        // Find all cron elements and start countdown timers
        const updateCronCountdowns = () => {
            document.querySelectorAll('[data-cron-next]').forEach(el => {
                const nextRun = parseInt(el.dataset.cronNext);
                const now = Date.now();
                if (nextRun > now) {
                    const remaining = nextRun - now;
                    el.textContent = this.formatCountdown(remaining);
                } else {
                    el.textContent = 'Due now';
                    el.style.color = 'var(--castle-red)';
                }
            });
        };

        // Update every second for live countdown
        setInterval(updateCronCountdowns, 1000);
        updateCronCountdowns();
    }

    formatCountdown(ms) {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}d ${hours % 24}h`;
        if (hours > 0) return `${hours}h ${minutes % 60}m`;
        if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
        return `${seconds}s`;
    }

    startApiMetricsUpdater() {
        const updateApiMetrics = async () => {
            try {
                const resp = await ThemeAuth.fetch(API_URL + '/api/oc/sessions');
                if (resp.ok) {
                    const sessions = await resp.json();
                    const totalSessions = sessions.length;
                    const activeSessions = sessions.filter(s => s.status === 'active').length;
                    const totalTokens = sessions.reduce((sum, s) => sum + (s.totalTokens || 0), 0);
                    const lastActive = sessions.length > 0 
                        ? Math.max(...sessions.map(s => s.lastActive || 0))
                        : 0;

                    // Update header status
                    const statusBar = document.querySelector('.castle-status-bar');
                    if (statusBar) {
                        const activeAgentsEl = statusBar.querySelector('#active-agents');
                        if (activeAgentsEl) {
                            activeAgentsEl.textContent = `${activeSessions} Knights Active`;
                        }
                    }

                    // Update activity with real data (every 5 min, not 30s)
                    if (Date.now() - this.lastMetricsUpdate > 300000) {
                        this.addActivityLog(`Royal court status: ${totalSessions} sessions, ${(totalTokens/1000).toFixed(1)}k wisdom gathered`, 'Royal Herald');
                        this.lastMetricsUpdate = Date.now();
                    }
                }
            } catch (e) {
                // Fail silently for metrics
            }
        };

        this.lastMetricsUpdate = 0;
        updateApiMetrics();
        setInterval(updateApiMetrics, 10000); // Every 10 seconds for live metrics
    }

    updateDashboard(data) {
        this.updateAgentRoster(data.agents || []);
        const m = data.metrics || {};
        document.getElementById('stat-missions').textContent = m.missions || '12';
        document.getElementById('stat-completed').textContent = m.completed || '8';
        document.getElementById('stat-resources').textContent = m.resources || '2.4k';
        document.getElementById('stat-uptime').textContent = m.uptime || '99.8%';
        if (data.events) data.events.slice(-10).forEach(ev => this.addActivityLog(ev.message, ev.agent || 'system', ev.timestamp));
    }

    updateAgentRoster(agents) {
        const c = document.getElementById('agents-list');
        if (!c) return;
        if (!agents.length) agents = Array.from(this.agents.entries()).map(([id, a]) => ({ id, name: id, role: a.role, status: a.status, metrics: a.metrics }));
        // Fallback: always show core agents even without live data
        if (!agents.length) {
            agents = [
                { id: 'apomac', name: 'ApoMac', role: 'King', status: 'active', metrics: {} },
                { id: 'sycopa', name: 'Sycopa', role: 'Advisor', status: 'idle', metrics: {} },
                { id: 'forge', name: 'Forge', role: 'Smith', status: 'idle', metrics: {} },
                { id: 'atlas', name: 'Atlas', role: 'Scribe', status: 'idle', metrics: {} },
                { id: 'hunter', name: 'Hunter', role: 'Huntsman', status: 'idle', metrics: {} },
                { id: 'sentinel', name: 'Sentinel', role: 'Guard', status: 'idle', metrics: {} }
            ];
        }
        c.innerHTML = agents.map(a => {
            const d = this.agents.get(a.id);
            const st = a.status || 'idle';
            const emoji = { active: '⚔️', busy: '🔥', idle: '💤', error: '⚠️' }[st] || '💤';
            return `<div class="agent-card${a.id === this.selectedAgent ? ' selected' : ''}" data-agent="${a.id}" onclick="window.castleApp.selectAgent('${a.id}')">
                <div class="agent-header">
                    <div class="agent-avatar" style="background:${d?.color || '#555'}">
                        ${d ? `<img src="assets/characters/character-${d.char}.png">` : a.name.slice(0, 2)}
                    </div>
                    <div><div class="agent-name">${a.name}</div><div class="agent-role">${a.role || 'Knight'}</div></div>
                    <div class="agent-status"><div class="status-dot ${st}"></div><span>${emoji}</span></div>
                </div>
                <div class="agent-metrics">
                    <div class="metric-item"><span class="metric-label">Tasks</span><span class="metric-value">${a.metrics?.tasks || '-'}</span></div>
                    <div class="metric-item"><span class="metric-label">Done</span><span class="metric-value">${a.metrics?.completed || '-'}</span></div>
                    <div class="metric-item"><span class="metric-label">Win</span><span class="metric-value">${a.metrics?.success || '-'}</span></div>
                    <div class="metric-item"><span class="metric-label">Up</span><span class="metric-value">${a.metrics?.uptime || '-'}</span></div>
                </div>
            </div>`;
        }).join('');
    }

    addActivityLog(msg, agent = 'system', ts = null) {
        const c = document.getElementById('activity-log');
        const time = ts ? new Date(ts) : new Date();
        const item = document.createElement('div');
        item.className = 'activity-item';
        item.innerHTML = `<div class="activity-time">${time.toLocaleTimeString()}</div><div class="activity-message">${agent !== 'system' ? `<span class="activity-agent">${agent}</span>: ` : ''}${msg}</div>`;
        c.insertBefore(item, c.firstChild);
        while (c.children.length > 20) c.removeChild(c.lastChild);
    }

    setupUI() {
        const msgs = [
            'Castle defenses initialized',
            'ApoMac completed strategic session',
            'Forge built new siege weapons',
            'Hunter scouted northern territories',
            'Echo composed victory ballad',
            'Sentinel: all towers secure',
            'Mystic enchanted castle walls',
            'Smith forged royal armor'
        ];
        msgs.forEach((m, i) => setTimeout(() => this.addActivityLog(m), i * 400));
        this.updateAgentRoster([]);
    }
}

// Initialize
window.addEventListener('load', () => {
    const app = new MedievalCastle3D();
    window._app = app;
    window.castleApp = app;
});
