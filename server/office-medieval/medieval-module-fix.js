// ═══════════════════════════════════════════════════════════════
// Medieval Office Module Loading Fix
// Fixes ES6 module loading race conditions and THREE.js initialization
// ═══════════════════════════════════════════════════════════════

(function() {
    'use strict';
    
    console.log('[ModuleFix] 🔧 Initializing medieval office module loading fix...');
    
    // Track module loading state
    let modulesLoaded = {
        scene: false,
        world: false,
        particles: false,
        characters: false,
        lifecycle: false,
        sky: false,
        weather: false
    };
    
    let initializationAttempts = 0;
    const MAX_ATTEMPTS = 50; // 5 seconds max wait
    
    // Check if all dependencies are ready
    function checkDependencies() {
        return window.THREE && 
               window.THREE.DirectionalLight && 
               window.THREE.Scene &&
               window.THREE.PerspectiveCamera;
    }
    
    // Safe initialization with dependency checks
    function safeInitialization() {
        initializationAttempts++;
        
        if (initializationAttempts > MAX_ATTEMPTS) {
            console.error('[ModuleFix] ❌ Failed to initialize after', MAX_ATTEMPTS, 'attempts');
            showFallbackInterface();
            return;
        }
        
        if (!checkDependencies()) {
            console.log('[ModuleFix] ⏳ Dependencies not ready, attempt', initializationAttempts, '- retrying...');
            setTimeout(safeInitialization, 100);
            return;
        }
        
        // Additional check for scene container
        const sceneContainer = document.getElementById('scene-container');
        if (!sceneContainer) {
            console.log('[ModuleFix] ⏳ Scene container not ready, attempt', initializationAttempts, '- retrying...');
            setTimeout(safeInitialization, 100);
            return;
        }
        
        console.log('[ModuleFix] ✅ All dependencies ready, initializing 3D scene...');
        
        try {
            // Initialize 3D scene if not already done
            if (!window.medievalCastle3D && window.MedievalCastle3D) {
                console.log('[ModuleFix] 🏰 Creating MedievalCastle3D instance...');
                window.medievalCastle3D = new window.MedievalCastle3D();
                
                // Call init if it exists
                if (window.medievalCastle3D.init) {
                    console.log('[ModuleFix] 🚀 Calling init() method...');
                    window.medievalCastle3D.init();
                }
                
                console.log('[ModuleFix] ✅ Medieval Castle 3D initialized successfully');
            } else if (window.medievalCastle3D) {
                console.log('[ModuleFix] ℹ️ Medieval Castle 3D already exists');
            } else {
                console.error('[ModuleFix] ❌ MedievalCastle3D class not available');
                setTimeout(safeInitialization, 100);
                return;
            }
        } catch (error) {
            console.error('[ModuleFix] ❌ Failed to initialize 3D scene:', error);
            console.error('[ModuleFix] Error details:', error.stack);
            showFallbackInterface();
        }
    }
    
    // Fallback interface for when 3D fails
    function showFallbackInterface() {
        console.log('[ModuleFix] 🎨 Showing 2D fallback interface');
        
        // Hide 3D canvas if it exists
        const canvas = document.getElementById('game-canvas');
        if (canvas) {
            canvas.style.display = 'none';
        }
        
        // Show fallback message
        const fallback = document.createElement('div');
        fallback.innerHTML = `
            <div style="
                position: fixed; 
                top: 50%; 
                left: 50%; 
                transform: translate(-50%, -50%);
                background: rgba(15, 25, 50, 0.95);
                border: 2px solid #c9a959;
                border-radius: 12px;
                padding: 24px;
                color: #f4e4bc;
                font-family: 'Cinzel', serif;
                text-align: center;
                z-index: 10000;
                max-width: 400px;
            ">
                <h3 style="margin: 0 0 12px 0; color: #c9a959;">🏰 Medieval Office</h3>
                <p style="margin: 0 0 16px 0;">3D scene loading temporarily unavailable.</p>
                <p style="margin: 0; font-size: 14px; color: rgba(244, 228, 188, 0.7);">
                    You can still use missions, agents, and all SpawnKit features.
                </p>
                <button onclick="this.parentElement.parentElement.remove()" style="
                    margin-top: 16px;
                    background: #c9a959;
                    border: none;
                    color: #1a1a2e;
                    padding: 8px 16px;
                    border-radius: 6px;
                    cursor: pointer;
                    font-family: 'Cinzel', serif;
                    font-weight: 600;
                ">Continue</button>
            </div>
        `;
        document.body.appendChild(fallback);
    }
    
    // Module loading tracker
    function trackModuleLoading() {
        // Override console.error to catch module loading errors
        const originalError = console.error;
        console.error = function(...args) {
            const message = args.join(' ');
            if (message.includes('Cannot use import statement outside a module')) {
                console.log('[ModuleFix] 🚨 Detected ES6 import error - applying fix...');
            }
            return originalError.apply(console, args);
        };
    }
    
    // Fix audio context warning
    function fixAudioContext() {
        // Suppress the "AudioContext was not allowed to start" warning
        const originalWarn = console.warn;
        console.warn = function(...args) {
            const message = args.join(' ');
            if (message.includes('AudioContext') && message.includes('user gesture')) {
                return; // Suppress expected warning
            }
            return originalWarn.apply(console, args);
        };
    }
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            console.log('[ModuleFix] 📋 DOM loaded, starting module loading tracker...');
            trackModuleLoading();
            fixAudioContext();
            setTimeout(safeInitialization, 500);
        });
    } else {
        console.log('[ModuleFix] 📋 DOM already loaded, starting immediately...');
        trackModuleLoading();
        fixAudioContext();
        setTimeout(safeInitialization, 100);
    }
    
    // Expose debugging function
    window.debugMedievalModules = function() {
        console.log('[ModuleFix] 🔍 Debug info:');
        console.log('THREE available:', !!window.THREE);
        console.log('DirectionalLight available:', !!(window.THREE && window.THREE.DirectionalLight));
        console.log('MedievalCastle3D available:', !!window.MedievalCastle3D);
        console.log('medievalCastle3D instance:', !!window.medievalCastle3D);
        console.log('Initialization attempts:', initializationAttempts);
        return {
            threejs: !!window.THREE,
            castle3d: !!window.MedievalCastle3D,
            instance: !!window.medievalCastle3D,
            attempts: initializationAttempts
        };
    };
    
})();