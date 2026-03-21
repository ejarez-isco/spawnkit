/* city-mobile.js — Mobile responsive adaptations for Office City (IIFE) */
(function() {
    'use strict';

    // ── Configuration ──
    var MOBILE_BREAKPOINT = 768;
    
    // ── State ──
    var mobileDetected = false;
    var optimizationsApplied = false;

    // ── Mobile Detection ──
    function isMobile() {
        return mobileDetected;
    }

    function detectMobile() {
        var screenWidth = window.innerWidth;
        var hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        var userAgent = navigator.userAgent || navigator.vendor || '';
        var isMobileUA = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase());
        
        mobileDetected = screenWidth < MOBILE_BREAKPOINT || (hasTouch && isMobileUA);
        return mobileDetected;
    }

    // ── Performance Optimizations ──
    function applyMobileOptimizations() {
        if (optimizationsApplied) return;
        
        console.log('[CityMobile] Applying mobile optimizations...');

        adjustHotbar();
        adjustMinimap();
        optimizeRendering();
        reduceShadows();
        addMobileCSS();
        
        optimizationsApplied = true;
        console.log('[CityMobile] Optimizations applied');
    }

    function adjustHotbar() {
        var hotbar = document.getElementById('city-hotbar');
        if (!hotbar) return;
        
        // Reduce slot sizes for smaller screens
        var slots = hotbar.querySelectorAll('.hotbar-slot');
        for (var i = 0; i < slots.length; i++) {
            slots[i].style.width = '44px';
            slots[i].style.height = '44px';
            slots[i].style.fontSize = '18px';
        }
        
        hotbar.style.padding = '6px 8px';
        hotbar.style.gap = '4px';
    }

    function adjustMinimap() {
        // Minimap uses class 'city-minimap', not an ID
        var minimap = document.querySelector('.city-minimap');
        if (!minimap) return;
        
        // Move to bottom-left, shrink
        minimap.style.top = 'auto';
        minimap.style.bottom = '80px';
        minimap.style.right = 'auto';
        minimap.style.left = '10px';
        minimap.style.width = '150px';
        minimap.style.height = '150px';
    }

    function optimizeRendering() {
        var cityApp = window.cityApp;
        if (!cityApp) return;
        
        // Disable post-processing bloom (expensive on mobile GPU)
        if (cityApp.composer && cityApp.composer.passes) {
            for (var i = 0; i < cityApp.composer.passes.length; i++) {
                var pass = cityApp.composer.passes[i];
                // Check by constructor name or by properties unique to UnrealBloomPass
                if (pass.strength !== undefined && pass.radius !== undefined && pass.threshold !== undefined) {
                    pass.enabled = false;
                    console.log('[CityMobile] Bloom disabled');
                }
            }
        }
        
        // Lower pixel ratio for performance (cap at 1.5 on mobile)
        if (cityApp.renderer) {
            cityApp.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        }
        
        // OrbitControls already handles touch natively (pan, rotate, zoom)
        // so we do NOT add custom touch handlers — just tweak the controls
        if (cityApp.controls) {
            // Enable touch-friendly settings
            cityApp.controls.enableDamping = true;
            cityApp.controls.dampingFactor = 0.08; // Slightly more damping on mobile
            cityApp.controls.rotateSpeed = 0.5;     // Slower rotation for touch
            cityApp.controls.zoomSpeed = 0.8;        // Smoother zoom
            cityApp.controls.panSpeed = 0.6;          // Slower pan
            // Bring min distance closer for mobile (can zoom in more)
            cityApp.controls.minDistance = 15;
        }
    }

    function reduceShadows() {
        var cityApp = window.cityApp;
        if (!cityApp || !cityApp.sunLight) return;
        
        var shadow = cityApp.sunLight.shadow;
        if (!shadow) return;
        
        // Can only resize shadow map by disposing and letting it recreate
        // Set the desired size — Three.js will create new map on next render
        shadow.mapSize.width = 1024;
        shadow.mapSize.height = 1024;
        
        if (shadow.map) {
            shadow.map.dispose();
            shadow.map = null;
        }
        
        // Also reduce shadow camera frustum for tighter shadows
        shadow.camera.far = 200; // Was 500
        shadow.camera.left = -30;
        shadow.camera.right = 30;
        shadow.camera.top = 30;
        shadow.camera.bottom = -30;
        shadow.camera.updateProjectionMatrix();
        
        console.log('[CityMobile] Shadow quality reduced');
    }

    function addMobileCSS() {
        // Inject mobile-specific overrides
        var style = document.createElement('style');
        style.textContent = [
            '/* Mobile overrides */',
            '@media (max-width: 768px) {',
            '  #city-hotbar { bottom: 8px !important; padding: 6px 8px !important; }',
            '  .hotbar-slot { width: 44px !important; height: 44px !important; font-size: 18px !important; }',
            '  .city-minimap { width: 130px !important; height: 130px !important; bottom: 70px !important; left: 8px !important; top: auto !important; right: auto !important; }',
            '  .city-label { font-size: 9px !important; padding: 2px 5px !important; }',
            '  .city-toast { font-size: 12px !important; padding: 8px 14px !important; bottom: 70px !important; }',
            '  .mc-overlay { font-size: 14px !important; }',
            '  .mc-header { padding: 10px 14px !important; }',
            '  .mc-title { font-size: 16px !important; }',
            '}',
            '@media (max-width: 480px) {',
            '  .city-minimap { display: none !important; }',
            '  .hotbar-slot .key-number { display: none !important; }',
            '  #city-hotbar { gap: 2px !important; }',
            '}'
        ].join('\n');
        document.head.appendChild(style);
    }

    // ── Event Handlers ──
    function handleResize() {
        var wasMobile = mobileDetected;
        detectMobile();
        
        if (mobileDetected && !wasMobile) {
            applyMobileOptimizations();
        }
        
        // Always update camera on resize (mobile or desktop)
        if (window.cityApp && window.cityApp.renderer) {
            window.cityApp.renderer.setSize(window.innerWidth, window.innerHeight);
            if (window.cityApp.camera) {
                window.cityApp.camera.aspect = window.innerWidth / window.innerHeight;
                window.cityApp.camera.updateProjectionMatrix();
            }
            if (window.cityApp.composer) {
                window.cityApp.composer.setSize(window.innerWidth, window.innerHeight);
            }
        }
    }

    function handleOrientationChange() {
        // Orientation change fires before resize finishes — delay slightly
        setTimeout(handleResize, 150);
    }

    // ── Initialization ──
    function initMobile() {
        if (optimizationsApplied) return; // Prevent double-init
        
        console.log('[CityMobile] Initializing mobile support...');
        
        detectMobile();
        
        if (mobileDetected) {
            applyMobileOptimizations();
        }
        
        // Listen for viewport changes
        window.addEventListener('resize', handleResize);
        window.addEventListener('orientationchange', handleOrientationChange);
        
        console.log('[CityMobile] Mobile detected:', mobileDetected);
    }

    // ── Public API ──
    window.CityMobile = {
        init: initMobile,
        isMobile: isMobile
    };

})();
