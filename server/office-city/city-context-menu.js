/**
 * City Context Menu - Office City Theme
 * Creates right-click context menus for 3D objects
 * This is an IIFE (Immediately Invoked Function Expression) for browser compatibility
 */
(function() {
    'use strict';
    
    // State variables
    var contextMenu = null;
    var isMenuVisible = false;
    var raycaster = null;
    var mouse = new window.THREE.Vector2();
    
    // Menu configuration
    var MENU_CONFIG = {
        building: [
            { icon: '📋', label: 'View Details', action: 'viewDetails' },
            { icon: '🔍', label: 'Inspect', action: 'inspect' },
            { icon: '📸', label: 'Focus Camera', action: 'focusCamera' },
            { divider: true },
            { icon: '🏗️', label: 'Construction Zone', action: 'constructionZone' }
        ],
        agent: [
            { icon: '👤', label: 'View Profile', action: 'viewProfile' },
            { icon: '💬', label: 'Send Message', action: 'sendMessage' },
            { icon: '📊', label: 'View Status', action: 'viewStatus' },
            { divider: true },
            { icon: '🎯', label: 'Focus Camera', action: 'focusCamera' }
        ],
        zone: [
            { icon: '🗺️', label: 'Zone Info', action: 'zoneInfo' },
            { icon: '📊', label: 'Zone Activity', action: 'zoneActivity' },
            { divider: true },
            { icon: '📸', label: 'Focus Camera', action: 'focusCamera' }
        ]
    };
    
    /**
     * Initialize context menu system
     */
    function init() {
        if (!window.THREE) {
            console.error('🖱️ [Context Menu] THREE.js not available');
            return;
        }
        
        raycaster = new window.THREE.Raycaster();
        
        // Listen for context menu events
        var sceneContainer = document.getElementById('scene-container');
        if (sceneContainer) {
            sceneContainer.addEventListener('contextmenu', handleContextMenu);
        }
        
        // Hide menu on clicks and escape
        document.addEventListener('click', hideContextMenu);
        document.addEventListener('keydown', function(event) {
            if (event.key === 'Escape') {
                hideContextMenu();
            }
        });
        
        console.log('🖱️ [Context Menu] System ready');
    }
    
    /**
     * Handle right-click context menu
     */
    function handleContextMenu(event) {
        event.preventDefault();
        
        if (!window.cityApp || !window.cityApp.scene || !window.cityApp.camera) {
            console.warn('🖱️ [Context Menu] cityApp not ready');
            return;
        }
        
        // Calculate mouse position
        var rect = event.target.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        // Raycast to find intersected objects
        raycaster.setFromCamera(mouse, window.cityApp.camera);
        var intersects = raycaster.intersectObjects(window.cityApp.scene.children, true);
        
        if (intersects.length > 0) {
            var hit = intersects[0];
            var objectData = analyzeHitObject(hit);
            
            if (objectData) {
                showContextMenu(event, objectData.type, objectData.data);
            }
        }
    }
    
    /**
     * Analyze hit object to determine type and data
     */
    function analyzeHitObject(hit) {
        var object = hit.object;
        
        // Walk up the object hierarchy to find meaningful data
        var currentObj = object;
        while (currentObj) {
            if (currentObj.userData) {
                // Check for building
                if (currentObj.userData.buildingName) {
                    return {
                        type: 'building',
                        data: {
                            name: currentObj.userData.buildingName,
                            zone: currentObj.userData.zone || 'unknown',
                            id: currentObj.userData.buildingId || currentObj.userData.buildingName,
                            position: hit.point
                        }
                    };
                }
                
                // Check for agent
                if (currentObj.userData.agentId) {
                    return {
                        type: 'agent',
                        data: {
                            id: currentObj.userData.agentId,
                            name: currentObj.userData.agentName || currentObj.userData.agentId,
                            zone: currentObj.userData.zone || 'unknown',
                            status: currentObj.userData.status || 'idle',
                            position: hit.point
                        }
                    };
                }
                
                // Check for zone
                if (currentObj.userData.type === 'zone') {
                    return {
                        type: 'zone',
                        data: {
                            name: currentObj.userData.zoneName || currentObj.userData.zone || 'Zone',
                            id: currentObj.userData.zone || 'unknown',
                            description: currentObj.userData.description || 'City zone',
                            position: hit.point
                        }
                    };
                }
            }
            
            currentObj = currentObj.parent;
        }
        
        return null;
    }
    
    /**
     * Show context menu at mouse position
     */
    function showContextMenu(event, objectType, objectData) {
        hideContextMenu(); // Hide any existing menu
        
        var menuItems = MENU_CONFIG[objectType];
        if (!menuItems) {
            console.warn('🖱️ [Context Menu] No menu config for type:', objectType);
            return;
        }
        
        // Create menu container
        contextMenu = document.createElement('div');
        contextMenu.style.cssText = [
            'position: fixed',
            'background: rgba(10, 15, 30, 0.95)',
            'backdrop-filter: blur(12px)',
            'border: 1px solid rgba(148, 163, 184, 0.25)',
            'border-radius: 10px',
            'box-shadow: 0 8px 32px rgba(0,0,0,0.5)',
            'z-index: 10000',
            'min-width: 180px',
            'padding: 6px 0',
            'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            'font-size: 13px',
            'color: white'
        ].join('; ');
        
        // Add menu items
        menuItems.forEach(function(item) {
            if (item.divider) {
                var divider = document.createElement('div');
                divider.style.cssText = [
                    'height: 1px',
                    'background: rgba(148, 163, 184, 0.1)',
                    'margin: 4px 8px'
                ].join('; ');
                contextMenu.appendChild(divider);
            } else {
                var menuItem = createMenuItem(item.icon, item.label, function() {
                    handleMenuAction(item.action, objectType, objectData);
                    hideContextMenu();
                });
                contextMenu.appendChild(menuItem);
            }
        });
        
        // Position menu
        positionMenu(event.clientX, event.clientY);
        
        document.body.appendChild(contextMenu);
        isMenuVisible = true;
        
        console.log('🖱️ [Context Menu] Showing', objectType, 'menu for:', objectData.name || objectData.id);
    }
    
    /**
     * Create a menu item element
     */
    function createMenuItem(icon, label, callback) {
        var item = document.createElement('div');
        item.style.cssText = [
            'padding: 8px 14px',
            'cursor: pointer',
            'transition: background-color 0.15s ease',
            'user-select: none',
            'display: flex',
            'align-items: center',
            'gap: 8px'
        ].join('; ');
        
        // Icon
        var iconSpan = document.createElement('span');
        iconSpan.textContent = icon;
        iconSpan.style.cssText = [
            'font-size: 14px',
            'width: 16px',
            'text-align: center'
        ].join('; ');
        
        // Label
        var labelSpan = document.createElement('span');
        labelSpan.textContent = label;
        
        item.appendChild(iconSpan);
        item.appendChild(labelSpan);
        
        // Hover effects
        item.addEventListener('mouseenter', function() {
            this.style.background = 'rgba(59, 130, 246, 0.15)';
        });
        
        item.addEventListener('mouseleave', function() {
            this.style.background = 'transparent';
        });
        
        item.addEventListener('click', callback);
        
        return item;
    }
    
    /**
     * Position menu, handling screen edges
     */
    function positionMenu(x, y) {
        if (!contextMenu) return;
        
        // Set initial position
        contextMenu.style.left = x + 'px';
        contextMenu.style.top = y + 'px';
        
        // Check if menu would overflow screen
        var rect = contextMenu.getBoundingClientRect();
        var viewportWidth = window.innerWidth;
        var viewportHeight = window.innerHeight;
        
        var adjustedX = x;
        var adjustedY = y;
        
        // Adjust horizontal position if overflowing right
        if (rect.right > viewportWidth) {
            adjustedX = x - rect.width;
        }
        
        // Adjust vertical position if overflowing bottom
        if (rect.bottom > viewportHeight) {
            adjustedY = y - rect.height;
        }
        
        // Ensure menu doesn't go off-screen to the left or top
        adjustedX = Math.max(10, adjustedX);
        adjustedY = Math.max(10, adjustedY);
        
        contextMenu.style.left = adjustedX + 'px';
        contextMenu.style.top = adjustedY + 'px';
    }
    
    /**
     * Hide context menu
     */
    function hideContextMenu() {
        if (contextMenu && contextMenu.parentNode) {
            contextMenu.parentNode.removeChild(contextMenu);
            contextMenu = null;
            isMenuVisible = false;
        }
    }
    
    /**
     * Handle menu action selection
     */
    function handleMenuAction(action, objectType, objectData) {
        console.log('🖱️ [Context Menu] Action:', action, 'on', objectType, objectData);
        
        switch (action) {
            case 'viewDetails':
                handleViewDetails(objectData);
                break;
            case 'inspect':
                handleInspect(objectData);
                break;
            case 'focusCamera':
                handleFocusCamera(objectData);
                break;
            case 'constructionZone':
                handleConstructionZone(objectData);
                break;
            case 'viewProfile':
                handleViewProfile(objectData);
                break;
            case 'sendMessage':
                handleSendMessage(objectData);
                break;
            case 'viewStatus':
                handleViewStatus(objectData);
                break;
            case 'zoneInfo':
                handleZoneInfo(objectData);
                break;
            case 'zoneActivity':
                handleZoneActivity(objectData);
                break;
            default:
                console.warn('🖱️ [Context Menu] Unknown action:', action);
        }
    }
    
    /**
     * Handle view details action
     */
    function handleViewDetails(data) {
        if (window.CityPanels && window.CityPanels.show) {
            window.CityPanels.show('mission', { zone: data.zone, building: data.name });
        } else if (window.showToast) {
            window.showToast('Opening details for ' + data.name, 'info');
        }
    }
    
    /**
     * Handle inspect action
     */
    function handleInspect(data) {
        var info = data.name + (data.zone ? ' (' + data.zone + ')' : '');
        if (window.showToast) {
            window.showToast('📍 ' + info, 'info');
        }
    }
    
    /**
     * Handle focus camera action
     */
    function handleFocusCamera(data) {
        if (data.position && window.cityApp && window.cityApp.camera && window.cityApp.controls) {
            // Calculate a good camera position offset from the target
            var targetPos = data.position.clone();
            var offset = new window.THREE.Vector3(15, 10, 15);
            var cameraPos = targetPos.clone().add(offset);
            
            focusCamera(cameraPos, targetPos);
        }
    }
    
    /**
     * Handle construction zone action
     */
    function handleConstructionZone(data) {
        if (window.showToast) {
            window.showToast('🏗️ Active missions in ' + data.zone, 'info');
        }
        // Could integrate with mission system here
    }
    
    /**
     * Handle view profile action
     */
    function handleViewProfile(data) {
        if (window.CityPanels && window.CityPanels.show) {
            window.CityPanels.show('agent', { agentId: data.id });
        } else if (window.showToast) {
            window.showToast('👤 Opening profile for ' + data.name, 'info');
        }
    }
    
    /**
     * Handle send message action
     */
    function handleSendMessage(data) {
        if (window.CityPanels && window.CityPanels.show) {
            window.CityPanels.show('chat', { agentId: data.id });
        } else if (window.showToast) {
            window.showToast('💬 Starting chat with ' + data.name, 'info');
        }
    }
    
    /**
     * Handle view status action
     */
    function handleViewStatus(data) {
        var status = data.status || 'idle';
        var zone = data.zone || 'unknown';
        if (window.showToast) {
            window.showToast('📊 ' + data.name + ': ' + status + ' in ' + zone, 'info');
        }
    }
    
    /**
     * Handle zone info action
     */
    function handleZoneInfo(data) {
        var info = data.name + ': ' + (data.description || 'City zone');
        if (window.showToast) {
            window.showToast('🗺️ ' + info, 'info');
        }
    }
    
    /**
     * Handle zone activity action
     */
    function handleZoneActivity(data) {
        // Count agents in this zone (if cityApp has agents)
        var agentCount = 0;
        if (window.cityApp && window.cityApp.agents) {
            window.cityApp.agents.forEach(function(agent) {
                if (agent.zone === data.id) {
                    agentCount++;
                }
            });
        }
        
        if (window.showToast) {
            window.showToast('📊 ' + agentCount + ' agents active in ' + data.name, 'info');
        }
    }
    
    /**
     * Smooth camera transition to target
     */
    function focusCamera(targetPosition, lookAtPosition) {
        if (!window.cityApp || !window.cityApp.camera || !window.cityApp.controls) return;
        
        var camera = window.cityApp.camera;
        var controls = window.cityApp.controls;
        
        var startPos = camera.position.clone();
        var startLookAt = controls.target.clone();
        var duration = 1500; // 1.5 seconds
        var startTime = performance.now();
        
        function animate() {
            var elapsed = performance.now() - startTime;
            var progress = Math.min(elapsed / duration, 1);
            
            // Smooth easing
            var eased = 1 - Math.pow(1 - progress, 3);
            
            // Interpolate camera position
            camera.position.lerpVectors(startPos, targetPosition, eased);
            
            // Update controls target
            if (lookAtPosition) {
                controls.target.lerpVectors(startLookAt, lookAtPosition, eased);
            }
            controls.update();
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else if (window.showToast) {
                window.showToast('📸 Camera focused', 'success');
            }
        }
        
        animate();
    }
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
    // Expose public API
    window.CityContextMenu = {
        show: showContextMenu,
        hide: hideContextMenu
    };
    
    console.log('🖱️ [Context Menu] System ready');
    
})();