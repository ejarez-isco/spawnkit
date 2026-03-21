/* city-mobile.js — Mobile responsive adaptations for Office City (IIFE) */
(function() {
    'use strict';

    // ── Configuration ──
    var MOBILE_BREAKPOINT = 768;
    var TOUCH_SENSITIVITY = 0.5;
    var ZOOM_SENSITIVITY = 0.01;
    var ROTATION_SENSITIVITY = 0.003;

    // ── State ──
    var mobileDetected = false;
    var optimizationsApplied = false;
    var touchData = {
        active: false,
        touches: {},
        lastDistance: 0,
        lastAngle: 0,
        gestureStartTime: 0
    };

    // ── Mobile Detection ──
    function isMobile() {
        return mobileDetected;
    }

    function detectMobile() {
        var screenWidth = window.innerWidth;
        var hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        var userAgent = navigator.userAgent || navigator.vendor || window.opera;
        var isMobileUA = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase());
        
        mobileDetected = screenWidth < MOBILE_BREAKPOINT || hasTouch || isMobileUA;
        return mobileDetected;
    }

    // ── Performance Optimizations ──
    function applyMobileOptimizations() {
        if (optimizationsApplied) return;
        
        console.log('[CityMobile] Applying mobile optimizations...');

        // Hotbar adjustments
        adjustHotbar();
        
        // Minimap adjustments  
        adjustMinimap();
        
        // Rendering performance
        optimizeRendering();
        
        // Particle systems
        optimizeParticles();
        
        // Scene complexity
        simplifyScene();
        
        optimizationsApplied = true;
    }

    function adjustHotbar() {
        var hotbar = document.getElementById('city-hotbar');
        if (!hotbar) return;
        
        // Reduce slot sizes
        var slots = hotbar.querySelectorAll('.hotbar-slot');
        slots.forEach(function(slot) {
            slot.style.width = '44px';
            slot.style.height = '44px';
            slot.style.fontSize = '18px';
        });
        
        // Adjust hotbar padding
        hotbar.style.padding = '8px';
        hotbar.style.gap = '6px';
    }

    function adjustMinimap() {
        var minimap = document.getElementById('city-minimap');
        if (!minimap) return;
        
        // Move to bottom-left and resize
        minimap.style.top = 'auto';
        minimap.style.bottom = '80px'; // Above hotbar
        minimap.style.right = 'auto';
        minimap.style.left = '10px';
        minimap.style.width = '150px';
        minimap.style.height = '150px';
        
        // Scale canvas if exists
        var canvas = minimap.querySelector('canvas');
        if (canvas) {
            canvas.width = 150;
            canvas.height = 150;
        }
    }

    function optimizeRendering() {
        if (!window.cityApp || !cityApp.renderer) return;
        
        var renderer = cityApp.renderer;
        
        // Disable post-processing bloom
        if (cityApp.composer && cityApp.composer.passes) {
            cityApp.composer.passes.forEach(function(pass) {
                if (pass.constructor && pass.constructor.name === 'UnrealBloomPass') {
                    pass.enabled = false;
                }
            });
        }
        
        // Reduce shadow map size on sun light
        if (cityApp.sunLight && cityApp.sunLight.shadow && cityApp.sunLight.shadow.map) {
            cityApp.sunLight.shadow.mapSize.width = 1024;
            cityApp.sunLight.shadow.mapSize.height = 1024;
            cityApp.sunLight.shadow.map.dispose();
            cityApp.sunLight.shadow.map = null; // Forces re-creation at new size
        }
        
        // Lower pixel ratio for performance
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    }

    function optimizeParticles() {
        // Weather particles
        if (window.CityWeather && window.CityWeather.getParticleSystem) {
            var particles = window.CityWeather.getParticleSystem();
            if (particles) {
                // Reduce rain particles
                if (particles.rain && particles.rain.geometry) {
                    particles.rain.geometry.setDrawRange(0, 500); // Was 2000
                }
                
                // Reduce snow particles
                if (particles.snow && particles.snow.geometry) {
                    particles.snow.geometry.setDrawRange(0, 250); // Was 1000
                }
            }
        }
    }

    function simplifyScene() {
        if (!window.cityApp || !cityApp.scene) return;
        
        // Hide every other street lamp/tree for performance
        var streetFurniture = cityApp.scene.getObjectByName('streetFurniture');
        if (streetFurniture) {
            streetFurniture.children.forEach(function(child, index) {
                if (index % 2 === 1) {
                    child.visible = false;
                }
            });
        }
        
        // Disable vehicle wheel animations
        if (window.CityVehicles && window.CityVehicles.disableWheelAnimations) {
            window.CityVehicles.disableWheelAnimations();
        }
    }

    // ── Touch Gestures ──
    function setupTouchGestures() {
        var canvas = document.getElementById('scene-container');
        if (!canvas) return;
        
        canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
        canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
    }

    function handleTouchStart(e) {
        e.preventDefault();
        
        touchData.active = true;
        touchData.gestureStartTime = Date.now();
        touchData.touches = {};
        
        for (var i = 0; i < e.touches.length; i++) {
            var touch = e.touches[i];
            touchData.touches[touch.identifier] = {
                x: touch.clientX,
                y: touch.clientY,
                startX: touch.clientX,
                startY: touch.clientY
            };
        }
        
        if (e.touches.length === 2) {
            var touch1 = touchData.touches[e.touches[0].identifier];
            var touch2 = touchData.touches[e.touches[1].identifier];
            
            touchData.lastDistance = Math.sqrt(
                Math.pow(touch2.x - touch1.x, 2) + Math.pow(touch2.y - touch1.y, 2)
            );
            
            touchData.lastAngle = Math.atan2(touch2.y - touch1.y, touch2.x - touch1.x);
        }
    }

    function handleTouchMove(e) {
        e.preventDefault();
        
        if (!touchData.active) return;
        
        if (e.touches.length === 1) {
            // Single finger drag - camera rotation
            handleSingleTouchMove(e.touches[0]);
        } else if (e.touches.length === 2) {
            // Two finger gestures - zoom and rotate
            handleTwoTouchMove(e.touches[0], e.touches[1]);
        }
    }

    function handleSingleTouchMove(touch) {
        var stored = touchData.touches[touch.identifier];
        if (!stored) return;
        
        var deltaX = touch.clientX - stored.x;
        var deltaY = touch.clientY - stored.y;
        
        // Apply camera rotation via city controls
        if (window.cityApp && cityApp.controls) {
            cityApp.controls.azimuthalAngle -= deltaX * ROTATION_SENSITIVITY;
            cityApp.controls.polarAngle += deltaY * ROTATION_SENSITIVITY;
            cityApp.controls.update();
        }
        
        stored.x = touch.clientX;
        stored.y = touch.clientY;
    }

    function handleTwoTouchMove(touch1, touch2) {
        var stored1 = touchData.touches[touch1.identifier];
        var stored2 = touchData.touches[touch2.identifier];
        if (!stored1 || !stored2) return;
        
        var currentDistance = Math.sqrt(
            Math.pow(touch2.clientX - touch1.clientX, 2) + 
            Math.pow(touch2.clientY - touch1.clientY, 2)
        );
        
        var currentAngle = Math.atan2(
            touch2.clientY - touch1.clientY, 
            touch2.clientX - touch1.clientX
        );
        
        // Pinch to zoom
        if (touchData.lastDistance > 0) {
            var distanceDelta = currentDistance - touchData.lastDistance;
            
            if (window.cityApp && cityApp.controls) {
                var zoomFactor = 1 + (distanceDelta * ZOOM_SENSITIVITY);
                cityApp.camera.zoom *= zoomFactor;
                cityApp.camera.zoom = Math.max(0.5, Math.min(3.0, cityApp.camera.zoom));
                cityApp.camera.updateProjectionMatrix();
            }
        }
        
        // Two finger rotation
        if (touchData.lastAngle !== 0) {
            var angleDelta = currentAngle - touchData.lastAngle;
            
            if (window.cityApp && cityApp.controls) {
                cityApp.controls.azimuthalAngle += angleDelta * TOUCH_SENSITIVITY;
                cityApp.controls.update();
            }
        }
        
        touchData.lastDistance = currentDistance;
        touchData.lastAngle = currentAngle;
        
        // Update stored positions
        stored1.x = touch1.clientX;
        stored1.y = touch1.clientY;
        stored2.x = touch2.clientX;
        stored2.y = touch2.clientY;
    }

    function handleTouchEnd(e) {
        e.preventDefault();
        
        // Remove ended touches
        var activeTouchIds = Array.from(e.touches).map(function(t) { return t.identifier; });
        Object.keys(touchData.touches).forEach(function(id) {
            if (activeTouchIds.indexOf(parseInt(id)) === -1) {
                delete touchData.touches[parseInt(id)];
            }
        });
        
        if (e.touches.length === 0) {
            touchData.active = false;
            touchData.lastDistance = 0;
            touchData.lastAngle = 0;
        }
    }

    // ── Event Handlers ──
    function handleResize() {
        var wasMobile = mobileDetected;
        detectMobile();
        
        if (mobileDetected && !wasMobile) {
            applyMobileOptimizations();
        } else if (!mobileDetected && wasMobile) {
            // Could implement desktop restoration here
            console.log('[CityMobile] Switched to desktop mode');
        }
    }

    function handleOrientationChange() {
        setTimeout(function() {
            handleResize();
            
            // Trigger canvas resize if needed
            if (window.cityApp && cityApp.renderer) {
                cityApp.renderer.setSize(window.innerWidth, window.innerHeight);
                if (cityApp.camera) {
                    cityApp.camera.aspect = window.innerWidth / window.innerHeight;
                    cityApp.camera.updateProjectionMatrix();
                }
            }
        }, 100);
    }

    // ── Initialization ──
    function initMobile() {
        console.log('[CityMobile] Initializing mobile support...');
        
        detectMobile();
        
        if (mobileDetected) {
            applyMobileOptimizations();
            setupTouchGestures();
        }
        
        // Event listeners
        window.addEventListener('resize', handleResize);
        window.addEventListener('orientationchange', handleOrientationChange);
        
        console.log('[CityMobile] Mobile support initialized. Mobile detected:', mobileDetected);
    }

    // ── Auto-init when DOM is ready ──
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMobile);
    } else {
        initMobile();
    }

    // ── Public API ──
    window.CityMobile = {
        init: initMobile,
        isMobile: isMobile
    };

})();