// ═══════════════════════════════════════════════════════════════
// Medieval Office 3D Castle - Bulletproof Test Suite
// Comprehensive validation framework for 3D scene loading
// ═══════════════════════════════════════════════════════════════

class MedievalCastleValidator {
    constructor() {
        this.tests = [];
        this.results = {};
        this.startTime = Date.now();
        this.screenshots = [];
        this.performanceMetrics = {};
        
        console.log('🧪 [CastleValidator] Initializing bulletproof test suite...');
    }

    // Layer 1: Syntax & Build Validation
    async validateSyntaxAndBuild() {
        console.log('🔍 [Layer 1] Validating syntax & build...');
        
        const tests = [
            this.checkImportMap(),
            this.checkModuleLoading(),
            this.checkVersionInfo()
        ];
        
        this.results.layer1 = await this.runTests('Syntax & Build', tests);
        return this.results.layer1.allPassed;
    }

    // Layer 2: Runtime Loading Tests
    async validateRuntimeLoading() {
        console.log('🔍 [Layer 2] Validating runtime loading...');
        
        const tests = [
            this.checkTHREEAvailability(),
            this.checkES6ModuleLoading(),
            this.checkMedievalCastle3DClass(),
            this.checkSceneContainer(),
            this.checkWebGLSupport()
        ];
        
        this.results.layer2 = await this.runTests('Runtime Loading', tests);
        return this.results.layer2.allPassed;
    }

    // Layer 3: 3D Initialization Tests
    async validate3DInitialization() {
        console.log('🔍 [Layer 3] Validating 3D initialization...');
        
        const tests = [
            this.checkSceneCreation(),
            this.checkCameraSetup(),
            this.checkLightingSystem(),
            this.checkControlsInitialization(),
            this.checkRendererSetup()
        ];
        
        this.results.layer3 = await this.runTests('3D Initialization', tests);
        return this.results.layer3.allPassed;
    }

    // Layer 4: Visual Rendering Tests
    async validateVisualRendering() {
        console.log('🔍 [Layer 4] Validating visual rendering...');
        
        const tests = [
            this.checkRenderLoop(),
            this.measurePerformance(),
            this.checkMemoryUsage(),
            this.validateVisualElements()
        ];
        
        this.results.layer4 = await this.runTests('Visual Rendering', tests);
        return this.results.layer4.allPassed;
    }

    // Individual Test Methods
    checkImportMap() {
        return {
            name: 'Import Map Configuration',
            test: () => {
                const importMaps = document.querySelectorAll('script[type="importmap"]');
                if (importMaps.length === 0) {
                    throw new Error('No import map found');
                }
                
                const importMap = JSON.parse(importMaps[0].textContent);
                if (!importMap.imports || !importMap.imports['three']) {
                    throw new Error('THREE.js not configured in import map');
                }
                
                return { status: 'pass', data: importMap };
            }
        };
    }

    checkVersionInfo() {
        return {
            name: 'Version Information',
            test: () => {
                if (!window.MEDIEVAL_BUILD) {
                    throw new Error('Version info not available');
                }
                
                return { 
                    status: 'pass', 
                    data: {
                        commit: window.MEDIEVAL_BUILD.commit,
                        timestamp: window.MEDIEVAL_BUILD.timestamp
                    }
                };
            }
        };
    }

    checkTHREEAvailability() {
        return {
            name: 'THREE.js Global Availability',
            test: () => {
                if (typeof THREE === 'undefined') {
                    throw new Error('THREE.js not globally available');
                }
                
                const requiredClasses = [
                    'Scene', 'PerspectiveCamera', 'WebGLRenderer', 
                    'DirectionalLight', 'Vector3', 'Raycaster'
                ];
                
                const missing = requiredClasses.filter(cls => !THREE[cls]);
                if (missing.length > 0) {
                    throw new Error(`Missing THREE.js classes: ${missing.join(', ')}`);
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        version: THREE.REVISION,
                        classes: requiredClasses.length
                    }
                };
            }
        };
    }

    checkMedievalCastle3DClass() {
        return {
            name: 'MedievalCastle3D Class',
            test: () => {
                if (typeof MedievalCastle3D === 'undefined') {
                    throw new Error('MedievalCastle3D class not available');
                }
                
                // Check if it's a proper constructor
                if (typeof MedievalCastle3D !== 'function') {
                    throw new Error('MedievalCastle3D is not a constructor function');
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        type: typeof MedievalCastle3D,
                        prototype: !!MedievalCastle3D.prototype
                    }
                };
            }
        };
    }

    checkSceneContainer() {
        return {
            name: 'Scene Container Element',
            test: () => {
                const container = document.getElementById('scene-container');
                if (!container) {
                    throw new Error('Scene container element not found');
                }
                
                const bounds = container.getBoundingClientRect();
                if (bounds.width === 0 || bounds.height === 0) {
                    throw new Error('Scene container has zero dimensions');
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        width: bounds.width,
                        height: bounds.height,
                        visible: container.offsetParent !== null
                    }
                };
            }
        };
    }

    checkWebGLSupport() {
        return {
            name: 'WebGL Support',
            test: () => {
                const canvas = document.createElement('canvas');
                const contexts = ['webgl2', 'webgl', 'experimental-webgl'];
                
                let context = null;
                for (const contextType of contexts) {
                    context = canvas.getContext(contextType);
                    if (context) break;
                }
                
                if (!context) {
                    throw new Error('WebGL not supported');
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        contextType: context.constructor.name,
                        vendor: context.getParameter(context.VENDOR),
                        renderer: context.getParameter(context.RENDERER)
                    }
                };
            }
        };
    }

    checkSceneCreation() {
        return {
            name: 'Scene Creation',
            test: () => {
                if (!window.medievalCastle3D) {
                    throw new Error('MedievalCastle3D instance not found');
                }
                
                const instance = window.medievalCastle3D;
                if (!instance.scene) {
                    throw new Error('Scene not created');
                }
                
                if (!(instance.scene instanceof THREE.Scene)) {
                    throw new Error('Scene is not a THREE.Scene instance');
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        sceneUuid: instance.scene.uuid,
                        childrenCount: instance.scene.children.length
                    }
                };
            }
        };
    }

    checkCameraSetup() {
        return {
            name: 'Camera Setup',
            test: () => {
                const instance = window.medievalCastle3D;
                if (!instance || !instance.camera) {
                    throw new Error('Camera not found');
                }
                
                if (!(instance.camera instanceof THREE.PerspectiveCamera)) {
                    throw new Error('Camera is not a PerspectiveCamera');
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        fov: instance.camera.fov,
                        position: {
                            x: instance.camera.position.x,
                            y: instance.camera.position.y,
                            z: instance.camera.position.z
                        }
                    }
                };
            }
        };
    }

    checkLightingSystem() {
        return {
            name: 'Lighting System',
            test: () => {
                const instance = window.medievalCastle3D;
                if (!instance || !instance.scene) {
                    throw new Error('Scene not available for lighting check');
                }
                
                const lights = instance.scene.children.filter(child => 
                    child instanceof THREE.Light
                );
                
                if (lights.length === 0) {
                    throw new Error('No lights found in scene');
                }
                
                const directionalLights = lights.filter(light => 
                    light instanceof THREE.DirectionalLight
                );
                
                if (directionalLights.length === 0) {
                    throw new Error('No directional light found');
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        totalLights: lights.length,
                        directionalLights: directionalLights.length,
                        lightTypes: lights.map(l => l.constructor.name)
                    }
                };
            }
        };
    }

    checkControlsInitialization() {
        return {
            name: 'Controls Initialization',
            test: () => {
                const instance = window.medievalCastle3D;
                if (!instance || !instance.controls) {
                    throw new Error('Controls not found');
                }
                
                // Check if controls have required properties
                const requiredProps = ['target', 'enabled', 'update'];
                const missing = requiredProps.filter(prop => 
                    !(prop in instance.controls)
                );
                
                if (missing.length > 0) {
                    throw new Error(`Controls missing properties: ${missing.join(', ')}`);
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        type: instance.controls.constructor.name,
                        enabled: instance.controls.enabled,
                        hasTarget: !!instance.controls.target
                    }
                };
            }
        };
    }

    checkRendererSetup() {
        return {
            name: 'Renderer Setup',
            test: () => {
                const instance = window.medievalCastle3D;
                if (!instance || !instance.renderer) {
                    throw new Error('Renderer not found');
                }
                
                if (!(instance.renderer instanceof THREE.WebGLRenderer)) {
                    throw new Error('Renderer is not a WebGLRenderer');
                }
                
                const canvas = instance.renderer.domElement;
                if (!canvas || !canvas.parentElement) {
                    throw new Error('Renderer canvas not attached to DOM');
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        width: canvas.width,
                        height: canvas.height,
                        pixelRatio: instance.renderer.getPixelRatio()
                    }
                };
            }
        };
    }

    checkRenderLoop() {
        return {
            name: 'Render Loop',
            test: () => {
                return new Promise((resolve, reject) => {
                    const instance = window.medievalCastle3D;
                    if (!instance || !instance.renderer) {
                        reject(new Error('Renderer not available'));
                        return;
                    }
                    
                    // Test if render loop is working
                    let frameCount = 0;
                    const startTime = performance.now();
                    
                    const testRender = () => {
                        frameCount++;
                        instance.renderer.render(instance.scene, instance.camera);
                        
                        if (frameCount >= 10) {
                            const endTime = performance.now();
                            const fps = frameCount / ((endTime - startTime) / 1000);
                            
                            resolve({ 
                                status: 'pass', 
                                data: { 
                                    frameCount,
                                    duration: endTime - startTime,
                                    avgFps: fps
                                }
                            });
                        } else {
                            requestAnimationFrame(testRender);
                        }
                    };
                    
                    requestAnimationFrame(testRender);
                    
                    // Timeout after 5 seconds
                    setTimeout(() => {
                        reject(new Error('Render loop test timed out'));
                    }, 5000);
                });
            }
        };
    }

    measurePerformance() {
        return {
            name: 'Performance Metrics',
            test: () => {
                return new Promise((resolve) => {
                    const metrics = {
                        memory: performance.memory ? {
                            used: performance.memory.usedJSHeapSize,
                            total: performance.memory.totalJSHeapSize,
                            limit: performance.memory.jsHeapSizeLimit
                        } : null,
                        timing: performance.timing ? {
                            loadStart: performance.timing.loadEventStart - performance.timing.navigationStart,
                            domReady: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart
                        } : null
                    };
                    
                    resolve({ 
                        status: 'pass', 
                        data: metrics
                    });
                });
            }
        };
    }

    checkMemoryUsage() {
        return {
            name: 'Memory Usage',
            test: () => {
                if (!performance.memory) {
                    return { status: 'skip', data: { reason: 'Performance memory API not available' }};
                }
                
                const memory = performance.memory;
                const usagePercent = (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100;
                
                if (usagePercent > 80) {
                    throw new Error(`High memory usage: ${usagePercent.toFixed(2)}%`);
                }
                
                return { 
                    status: 'pass', 
                    data: { 
                        usedMB: (memory.usedJSHeapSize / 1048576).toFixed(2),
                        totalMB: (memory.totalJSHeapSize / 1048576).toFixed(2),
                        limitMB: (memory.jsHeapSizeLimit / 1048576).toFixed(2),
                        usagePercent: usagePercent.toFixed(2)
                    }
                };
            }
        };
    }

    validateVisualElements() {
        return {
            name: 'Visual Elements',
            test: () => {
                const instance = window.medievalCastle3D;
                if (!instance || !instance.scene) {
                    throw new Error('Scene not available');
                }
                
                const meshes = instance.scene.children.filter(child => 
                    child instanceof THREE.Mesh
                );
                
                const visibleMeshes = meshes.filter(mesh => mesh.visible);
                
                return { 
                    status: 'pass', 
                    data: { 
                        totalMeshes: meshes.length,
                        visibleMeshes: visibleMeshes.length,
                        sceneChildren: instance.scene.children.length
                    }
                };
            }
        };
    }

    // Test Runner
    async runTests(layerName, tests) {
        console.log(`🏃 [${layerName}] Running ${tests.length} tests...`);
        
        const results = {
            name: layerName,
            tests: [],
            passed: 0,
            failed: 0,
            skipped: 0,
            allPassed: true
        };
        
        for (const testDef of tests) {
            try {
                const result = await testDef.test();
                results.tests.push({
                    name: testDef.name,
                    status: result.status,
                    data: result.data
                });
                
                if (result.status === 'pass') {
                    results.passed++;
                    console.log(`  ✅ ${testDef.name}`);
                } else if (result.status === 'skip') {
                    results.skipped++;
                    console.log(`  ⏭️ ${testDef.name} (skipped: ${result.data.reason})`);
                }
                
            } catch (error) {
                results.failed++;
                results.allPassed = false;
                results.tests.push({
                    name: testDef.name,
                    status: 'fail',
                    error: error.message
                });
                console.log(`  ❌ ${testDef.name}: ${error.message}`);
            }
        }
        
        console.log(`📊 [${layerName}] Results: ${results.passed} passed, ${results.failed} failed, ${results.skipped} skipped`);
        return results;
    }

    // Wait for condition with timeout
    waitFor(condition, timeout = 10000, interval = 100) {
        return new Promise((resolve, reject) => {
            const startTime = Date.now();
            
            const check = () => {
                if (condition()) {
                    resolve();
                } else if (Date.now() - startTime > timeout) {
                    reject(new Error('Timeout waiting for condition'));
                } else {
                    setTimeout(check, interval);
                }
            };
            
            check();
        });
    }

    // Main test runner
    async runFullValidation() {
        console.log('🚀 [CastleValidator] Starting bulletproof validation...');
        
        try {
            // Wait for page to be ready
            await this.waitFor(() => document.readyState === 'complete', 30000);
            
            // Wait for THREE.js to load
            await this.waitFor(() => typeof THREE !== 'undefined', 10000);
            
            // Wait for modules to load (check every 500ms for up to 15 seconds)
            await this.waitFor(() => typeof MedievalCastle3D !== 'undefined', 15000, 500);
            
            // Wait for instance to be created (check every 500ms for up to 10 seconds)  
            await this.waitFor(() => window.medievalCastle3D != null, 10000, 500);
            
            // Run all test layers
            const layer1 = await this.validateSyntaxAndBuild();
            const layer2 = await this.validateRuntimeLoading();
            const layer3 = await this.validate3DInitialization();
            const layer4 = await this.validateVisualRendering();
            
            // Compile final results
            const allPassed = layer1 && layer2 && layer3 && layer4;
            const totalTime = Date.now() - this.startTime;
            
            this.results.summary = {
                allPassed,
                totalTime,
                timestamp: new Date().toISOString(),
                version: window.MEDIEVAL_BUILD?.commit || 'unknown'
            };
            
            console.log(`🎯 [CastleValidator] Validation complete: ${allPassed ? 'PASS' : 'FAIL'} (${totalTime}ms)`);
            
            return this.results;
            
        } catch (error) {
            console.error(`💥 [CastleValidator] Validation failed: ${error.message}`);
            this.results.summary = {
                allPassed: false,
                error: error.message,
                totalTime: Date.now() - this.startTime,
                timestamp: new Date().toISOString()
            };
            
            return this.results;
        }
    }

    // Generate detailed report
    generateReport() {
        const report = {
            timestamp: new Date().toISOString(),
            summary: this.results.summary,
            layers: [
                this.results.layer1,
                this.results.layer2, 
                this.results.layer3,
                this.results.layer4
            ].filter(Boolean),
            browser: {
                userAgent: navigator.userAgent,
                viewport: {
                    width: window.innerWidth,
                    height: window.innerHeight
                },
                screen: {
                    width: screen.width,
                    height: screen.height,
                    pixelRatio: window.devicePixelRatio
                }
            }
        };
        
        return report;
    }
}

// Export for use
window.MedievalCastleValidator = MedievalCastleValidator;

// Auto-run validation when loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
            window.medievalValidator = new MedievalCastleValidator();
            window.medievalValidator.runFullValidation().then(results => {
                console.log('🏰 [Auto-Validation] Complete:', results.summary);
                
                // Store results globally for inspection
                window.MEDIEVAL_VALIDATION_RESULTS = results;
            });
        }, 2000);
    });
} else {
    setTimeout(() => {
        window.medievalValidator = new MedievalCastleValidator();
        window.medievalValidator.runFullValidation().then(results => {
            console.log('🏰 [Auto-Validation] Complete:', results.summary);
            
            // Store results globally for inspection
            window.MEDIEVAL_VALIDATION_RESULTS = results;
        });
    }, 2000);
}