/**
 * City Cinematic - Office City Theme
 * Creates a cinematic camera tour of the city — the onboarding experience
 * This is an IIFE (Immediately Invoked Function Expression) for browser compatibility
 */
(function() {
    'use strict';
    
    // Tour configuration
    var TOUR_WAYPOINTS = [
        { 
            pos: {x:0, y:50, z:50}, 
            lookAt: {x:0,y:0,z:0}, 
            caption: '🏙️ Welcome to City HQ', 
            sub: 'Your AI startup lives here', 
            duration: 3000 
        },
        { 
            pos: {x:5, y:20, z:5}, 
            lookAt: {x:0,y:6,z:0}, 
            caption: '🏢 The Executive Suite', 
            sub: 'Your CEO watches over everything', 
            duration: 3000 
        },
        { 
            pos: {x:20, y:12, z:15}, 
            lookAt: {x:15,y:2.5,z:10}, 
            caption: '💻 The Dev Studio', 
            sub: 'Where code gets built and shipped', 
            duration: 2500 
        },
        { 
            pos: {x:15, y:12, z:-20}, 
            lookAt: {x:10,y:4,z:-15}, 
            caption: '📡 Communications Hub', 
            sub: 'Every channel, every message, every signal', 
            duration: 2500 
        },
        { 
            pos: {x:-15, y:10, z:-20}, 
            lookAt: {x:-10,y:1.5,z:-15}, 
            caption: '🔒 Security & Audit', 
            sub: 'Nothing gets past Sentinel', 
            duration: 2500 
        },
        { 
            pos: {x:0, y:60, z:60}, 
            lookAt: {x:0,y:0,z:10}, 
            caption: '🚀 Your city awaits', 
            sub: 'Click any building to get started', 
            duration: 3000 
        }
    ];
    
    // State variables
    var isTourActive = false;
    var currentWaypoint = 0;
    var animationId = null;
    var captionTimeout = null;
    var captionElement = null;
    var skipButton = null;
    var originalControlsEnabled = true;
    var originalCameraPosition = null;
    var originalControlsTarget = null;
    
    /**
     * Start the cinematic tour
     */
    function startTour() {
        if (!window.cityApp || !window.cityApp.scene || !window.cityApp.camera || !window.cityApp.controls) {
            console.error('🎬 [Cinematic] Cannot start tour: cityApp not ready');
            if (window.showToast) {
                window.showToast('City not ready for tour', 'warning');
            }
            return;
        }
        
        if (isTourActive) {
            console.warn('🎬 [Cinematic] Tour already active');
            return;
        }
        
        console.log('🎬 [Cinematic] Starting tour');
        isTourActive = true;
        currentWaypoint = 0;
        
        // Save original camera state
        originalCameraPosition = window.cityApp.camera.position.clone();
        originalControlsTarget = window.cityApp.controls.target.clone();
        originalControlsEnabled = window.cityApp.controls.enabled;
        
        // Disable controls during tour
        window.cityApp.controls.enabled = false;
        
        // Create skip button
        createSkipButton();
        
        // Start at first waypoint
        animateToWaypoint(currentWaypoint);
    }
    
    /**
     * Skip the tour and return to normal
     */
    function skipTour() {
        if (!isTourActive) return;
        
        console.log('🎬 [Cinematic] Tour skipped');
        
        // Clean up tour state
        cleanupTour();
        
        // Reset camera to original position with smooth animation
        if (window.cityApp && window.cityApp.camera && originalCameraPosition) {
            animateCameraTo(originalCameraPosition, originalControlsTarget, function() {
                if (window.cityApp && window.cityApp.controls) {
                    window.cityApp.controls.enabled = originalControlsEnabled;
                }
                if (window.showToast) {
                    window.showToast('Tour ended', 'info');
                }
            });
        }
    }
    
    /**
     * Animate camera to a specific waypoint
     */
    function animateToWaypoint(index) {
        if (!isTourActive || index >= TOUR_WAYPOINTS.length) {
            endTour();
            return;
        }
        
        var waypoint = TOUR_WAYPOINTS[index];
        var targetPos = new window.THREE.Vector3(waypoint.pos.x, waypoint.pos.y, waypoint.pos.z);
        var targetLookAt = new window.THREE.Vector3(waypoint.lookAt.x, waypoint.lookAt.y, waypoint.lookAt.z);
        
        // Animate camera to waypoint
        animateCameraTo(targetPos, targetLookAt, function() {
            if (!isTourActive) return;
            
            // Show caption
            showCaption(waypoint.caption, waypoint.sub);
            
            // Wait for duration, then move to next waypoint
            captionTimeout = setTimeout(function() {
                if (!isTourActive) return;
                
                hideCaption();
                currentWaypoint++;
                
                // Small delay before next waypoint for smooth transition
                setTimeout(function() {
                    animateToWaypoint(currentWaypoint);
                }, 500);
                
            }, waypoint.duration);
        });
    }
    
    /**
     * Animate camera to target position and lookAt
     */
    function animateCameraTo(targetPosition, targetLookAt, onComplete) {
        if (!window.cityApp || !window.cityApp.camera) {
            if (onComplete) onComplete();
            return;
        }
        
        var camera = window.cityApp.camera;
        var controls = window.cityApp.controls;
        
        var startPos = camera.position.clone();
        var startLookAt = controls ? controls.target.clone() : new window.THREE.Vector3(0, 0, 0);
        
        var animDuration = 2000; // 2 seconds
        var startTime = performance.now();
        
        function animate() {
            if (!isTourActive) {
                if (onComplete) onComplete();
                return;
            }
            
            var elapsed = performance.now() - startTime;
            var progress = Math.min(elapsed / animDuration, 1);
            
            // Smooth easing function
            var eased = 1 - Math.pow(1 - progress, 3);
            
            // Interpolate camera position
            camera.position.lerpVectors(startPos, targetPosition, eased);
            
            // Update controls target and lookAt
            if (controls) {
                controls.target.lerpVectors(startLookAt, targetLookAt, eased);
                controls.update();
            } else {
                camera.lookAt(targetLookAt.clone().lerp(startLookAt, 1 - eased));
            }
            
            if (progress < 1) {
                animationId = requestAnimationFrame(animate);
            } else {
                if (onComplete) onComplete();
            }
        }
        
        animate();
    }
    
    /**
     * Show caption overlay
     */
    function showCaption(caption, sub) {
        if (!caption) return;
        
        // Remove existing caption
        hideCaption();
        
        // Create caption element
        captionElement = document.createElement('div');
        captionElement.style.cssText = [
            'position: fixed',
            'top: 40%',
            'left: 50%',
            'transform: translate(-50%, -50%)',
            'text-align: center',
            'z-index: 2000',
            'pointer-events: none',
            'transition: opacity 0.5s ease',
            'opacity: 0',
            'color: white',
            'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
        ].join('; ');
        
        // Caption title
        var title = document.createElement('div');
        title.textContent = caption;
        title.style.cssText = [
            'font-size: 28px',
            'color: white',
            'font-weight: 700',
            'text-shadow: 0 2px 12px rgba(0,0,0,0.5)',
            'margin-bottom: 8px'
        ].join('; ');
        
        captionElement.appendChild(title);
        
        // Caption subtitle
        if (sub) {
            var subtitle = document.createElement('div');
            subtitle.textContent = sub;
            subtitle.style.cssText = [
                'font-size: 16px',
                'color: rgba(255,255,255,0.7)',
                'margin-top: 8px'
            ].join('; ');
            
            captionElement.appendChild(subtitle);
        }
        
        document.body.appendChild(captionElement);
        
        // Fade in
        requestAnimationFrame(function() {
            if (captionElement) {
                captionElement.style.opacity = '1';
            }
        });
    }
    
    /**
     * Hide caption overlay
     */
    function hideCaption() {
        if (captionElement) {
            captionElement.style.opacity = '0';
            setTimeout(function() {
                if (captionElement && captionElement.parentNode) {
                    captionElement.parentNode.removeChild(captionElement);
                }
                captionElement = null;
            }, 500);
        }
    }
    
    /**
     * Create skip button
     */
    function createSkipButton() {
        skipButton = document.createElement('button');
        skipButton.textContent = 'Skip Tour →';
        skipButton.style.cssText = [
            'position: fixed',
            'bottom: 20px',
            'right: 20px',
            'z-index: 2001',
            'background: rgba(10, 15, 30, 0.9)',
            'color: white',
            'border: 1px solid rgba(148, 163, 184, 0.25)',
            'border-radius: 8px',
            'padding: 8px 16px',
            'font-size: 14px',
            'cursor: pointer',
            'transition: all 0.2s ease',
            'backdrop-filter: blur(8px)',
            'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
        ].join('; ');
        
        skipButton.addEventListener('click', skipTour);
        skipButton.addEventListener('mouseenter', function() {
            this.style.background = 'rgba(59, 130, 246, 0.2)';
            this.style.borderColor = '#3B82F6';
        });
        skipButton.addEventListener('mouseleave', function() {
            this.style.background = 'rgba(10, 15, 30, 0.9)';
            this.style.borderColor = 'rgba(148, 163, 184, 0.25)';
        });
        
        document.body.appendChild(skipButton);
    }
    
    /**
     * End the tour gracefully
     */
    function endTour() {
        if (!isTourActive) return;
        
        console.log('🎬 [Cinematic] Tour complete');
        
        cleanupTour();
        
        // Re-enable controls
        if (window.cityApp && window.cityApp.controls) {
            window.cityApp.controls.enabled = originalControlsEnabled;
        }
        
        if (window.showToast) {
            window.showToast('Tour complete! Welcome to City HQ 🏙️', 'success');
        }
    }
    
    /**
     * Clean up tour resources
     */
    function cleanupTour() {
        isTourActive = false;
        
        // Clear timeouts
        if (captionTimeout) {
            clearTimeout(captionTimeout);
            captionTimeout = null;
        }
        
        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
        
        // Remove UI elements
        hideCaption();
        
        if (skipButton && skipButton.parentNode) {
            skipButton.parentNode.removeChild(skipButton);
            skipButton = null;
        }
    }
    
    // Expose public API
    window.CityCinematic = {
        startTour: startTour,
        skipTour: skipTour
    };
    
    console.log('🎬 [Cinematic] System ready');
    
})();