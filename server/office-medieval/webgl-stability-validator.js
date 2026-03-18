/**
 * WebGL Stability Validator v1.70.0
 * Bulletproof 3D validation framework for SpawnKit Medieval
 * Prevents crashes, detects issues, graceful fallbacks
 */

window.WebGLValidator = {
    // Validation state
    isValid: false,
    hasWebGL2: false,
    hasWebGL: false,
    capabilities: {},
    errors: [],
    
    // Initialize validation
    init() {
        console.log('[WebGL Validator] Starting stability check...');
        
        try {
            this.detectWebGL();
            this.validateExtensions();
            this.checkPerformance();
            this.setupErrorHandling();
            this.monitorHealth();
            
            this.isValid = (this.hasWebGL || this.hasWebGL2) && this.errors.length === 0;
            
            console.log('[WebGL Validator] Status:', this.isValid ? '✅ STABLE' : '⚠️ FALLBACK');
            return this.isValid;
        } catch (e) {
            console.error('[WebGL Validator] Critical error:', e);
            this.errors.push(e.message);
            return false;
        }
    },
    
    // Detect WebGL capabilities
    detectWebGL() {
        try {
            const canvas = document.createElement('canvas');
            
            // Test WebGL2 first (preferred)
            const gl2 = canvas.getContext('webgl2');
            if (gl2) {
                this.hasWebGL2 = true;
                this.capabilities.webgl2 = this.analyzeContext(gl2);
                console.log('[WebGL Validator] WebGL2 detected ✅');
                return;
            }
            
            // Fallback to WebGL1
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            if (gl) {
                this.hasWebGL = true;
                this.capabilities.webgl = this.analyzeContext(gl);
                console.log('[WebGL Validator] WebGL1 detected ⚠️');
                return;
            }
            
            throw new Error('No WebGL support detected');
        } catch (e) {
            this.errors.push('WebGL detection failed: ' + e.message);
            console.warn('[WebGL Validator] No WebGL support');
        }
    },
    
    // Analyze WebGL context capabilities
    analyzeContext(gl) {
        const caps = {
            vendor: gl.getParameter(gl.VENDOR),
            renderer: gl.getParameter(gl.RENDERER),
            version: gl.getParameter(gl.VERSION),
            shadingLanguage: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
            maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
            maxVertexAttribs: gl.getParameter(gl.MAX_VERTEX_ATTRIBS),
            maxViewportDims: gl.getParameter(gl.MAX_VIEWPORT_DIMS)
        };
        
        // Check for problematic configurations
        if (caps.maxTextureSize < 512) {
            this.errors.push('Texture size too small: ' + caps.maxTextureSize);
        }
        
        if (caps.maxVertexAttribs < 8) {
            this.errors.push('Insufficient vertex attributes: ' + caps.maxVertexAttribs);
        }
        
        return caps;
    },
    
    // Validate critical extensions
    validateExtensions() {
        if (!this.hasWebGL && !this.hasWebGL2) return;
        
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        
        const criticalExtensions = [
            'OES_standard_derivatives',
            'OES_element_index_uint'
        ];
        
        const supportedExtensions = gl.getSupportedExtensions() || [];
        
        criticalExtensions.forEach(ext => {
            if (!supportedExtensions.includes(ext)) {
                console.warn('[WebGL Validator] Missing extension:', ext);
            }
        });
        
        this.capabilities.extensions = supportedExtensions;
    },
    
    // Check performance characteristics
    checkPerformance() {
        if (!this.hasWebGL && !this.hasWebGL2) return;
        
        const startTime = performance.now();
        
        // Simple performance test
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
            
            // Test basic operations
            gl.clearColor(1, 0, 0, 1);
            gl.clear(gl.COLOR_BUFFER_BIT);
            
            const testTime = performance.now() - startTime;
            this.capabilities.performanceMs = testTime;
            
            if (testTime > 50) {
                console.warn('[WebGL Validator] Slow GPU detected:', testTime + 'ms');
            }
        } catch (e) {
            this.errors.push('Performance test failed: ' + e.message);
        }
    },
    
    // Setup global error handling
    setupErrorHandling() {
        window.addEventListener('error', (e) => {
            if (e.filename && e.filename.includes('three') || e.message.includes('WebGL')) {
                console.error('[WebGL Validator] 3D Engine error:', e.message);
                this.errors.push(e.message);
                this.reportError(e);
            }
        });
        
        window.addEventListener('unhandledrejection', (e) => {
            if (e.reason && e.reason.toString().includes('three')) {
                console.error('[WebGL Validator] 3D Promise rejection:', e.reason);
                this.errors.push(e.reason.toString());
            }
        });
    },
    
    // Monitor ongoing health
    monitorHealth() {
        if (!this.isValid) return;
        
        setInterval(() => {
            // Check for WebGL context loss
            const canvas = document.querySelector('canvas');
            if (canvas) {
                const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
                if (gl && gl.isContextLost()) {
                    console.error('[WebGL Validator] Context lost detected!');
                    this.handleContextLoss();
                }
            }
        }, 5000);
    },
    
    // Handle context loss gracefully
    handleContextLoss() {
        console.warn('[WebGL Validator] Attempting recovery...');
        
        // Clear any existing 3D content
        const canvas = document.querySelector('canvas');
        if (canvas) {
            canvas.remove();
        }
        
        // Trigger fallback mode
        if (window.castleApp && window.castleApp.enableFallback) {
            window.castleApp.enableFallback();
        }
        
        // Reload if needed
        if (this.errors.length > 3) {
            console.warn('[WebGL Validator] Too many errors, suggesting reload');
            if (window.confirm('3D engine encountered errors. Reload to fix?')) {
                window.location.reload();
            }
        }
    },
    
    // Report errors to analytics
    reportError(error) {
        // Report to activity log if available
        if (window.castleApp && window.castleApp.addActivityLog) {
            window.castleApp.addActivityLog('🔧 3D engine issue detected: ' + error.message, 'system');
        }
    },
    
    // Get current status
    getStatus() {
        return {
            valid: this.isValid,
            webgl2: this.hasWebGL2,
            webgl: this.hasWebGL,
            errors: this.errors.length,
            capabilities: this.capabilities
        };
    }
};

// Auto-initialize on load
document.addEventListener('DOMContentLoaded', () => {
    window.WebGLValidator.init();
});

console.log('[WebGL Stability Validator] Module loaded v1.70.0');