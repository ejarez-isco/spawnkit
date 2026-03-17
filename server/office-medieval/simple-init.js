// Simple initialization - load THREE.js and start castle
(function() {
    'use strict';
    
    console.log('[SimpleInit] Starting SpawnKit Medieval');
    
    // Load THREE.js first
    if (!window.THREE) {
        const script = document.createElement('script');
        script.src = 'libs/three.min.js';
        script.onload = function() {
            console.log('[SimpleInit] THREE.js loaded, initializing castle...');
            // Initialize castle after THREE.js loads
            setTimeout(() => {
                if (typeof initCastle === 'function') {
                    initCastle();
                    console.log('[SimpleInit] Castle initialized successfully');
                }
            }, 100);
        };
        script.onerror = function() {
            console.error('[SimpleInit] Failed to load THREE.js');
        };
        document.head.appendChild(script);
    } else {
        console.log('[SimpleInit] THREE.js already loaded');
        if (typeof initCastle === 'function') {
            initCastle();
        }
    }
})();
