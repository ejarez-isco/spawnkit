/* city-notifications.js — Notification log system for Office City (IIFE) */
(function() {
    'use strict';

    // ── Configuration ──
    var MAX_NOTIFICATIONS = 50;
    var NOTIFICATION_TYPES = {
        success: { color: '#22c55e', icon: '✅' },
        info: { color: '#06b6d4', icon: 'ℹ️' },
        warning: { color: '#f59e0b', icon: '⚠️' },
        error: { color: '#ef4444', icon: '❌' },
        agent: { color: '#8b5cf6', icon: '🤖' },
        mission: { color: '#3b82f6', icon: '🎯' }
    };

    // ── State ──
    var log = [];
    var unreadCount = 0;
    var popupActive = false;
    var notificationCounter = 0;

    // ── Core Functions ──
    function addNotification(message, type, fullContent) {
        type = type || 'info';
        
        if (!NOTIFICATION_TYPES[type]) {
            console.warn('[NotificationLog] Unknown type:', type);
            type = 'info';
        }

        var notification = {
            id: ++notificationCounter,
            message: message,
            type: type,
            fullContent: fullContent || message,
            timestamp: new Date(),
            read: false
        };

        // Add to beginning of log
        log.unshift(notification);
        
        // Trim to max size
        if (log.length > MAX_NOTIFICATIONS) {
            log = log.slice(0, MAX_NOTIFICATIONS);
        }
        
        // Increment unread count
        unreadCount++;
        
        // Update bell badge
        updateBellBadge();
        
        // Trigger event for external listeners
        window.dispatchEvent(new CustomEvent('cityNotification', {
            detail: notification
        }));

        console.log('[NotificationLog] Added:', type, message);
        return notification.id;
    }

    function getLog() {
        return log.slice(); // Return copy
    }

    function markAllRead() {
        log.forEach(function(notification) {
            notification.read = true;
        });
        unreadCount = 0;
        updateBellBadge();
    }

    function getUnreadCount() {
        return unreadCount;
    }

    function updateBellBadge() {
        // Find bell icon in hotbar (notifications button)
        var hotbar = document.getElementById('city-hotbar');
        if (!hotbar) return;
        
        var bellSlot = Array.from(hotbar.querySelectorAll('.hotbar-slot')).find(function(slot) {
            var icon = slot.querySelector('.slot-icon');
            return icon && icon.textContent.trim() === '🔔';
        });
        
        if (!bellSlot) return;
        
        // Remove existing badge
        var existingBadge = bellSlot.querySelector('.notification-badge');
        if (existingBadge) {
            existingBadge.remove();
        }
        
        // Add new badge if unread count > 0
        if (unreadCount > 0) {
            var badge = document.createElement('div');
            badge.className = 'notification-badge';
            badge.textContent = unreadCount > 99 ? '99+' : unreadCount.toString();
            badge.style.cssText = [
                'position: absolute',
                'top: -4px',
                'right: -4px',
                'background: #ef4444',
                'color: white',
                'border-radius: 10px',
                'min-width: 18px',
                'height: 18px',
                'font-size: 11px',
                'font-weight: 600',
                'display: flex',
                'align-items: center',
                'justify-content: center',
                'padding: 0 4px',
                'z-index: 10'
            ].join(';');
            
            bellSlot.style.position = 'relative';
            bellSlot.appendChild(badge);
        }
    }

    // ── Popup Functions ──
    function showPopup(content) {
        if (popupActive) {
            closePopup(); // Close existing popup
        }
        
        popupActive = true;
        
        // Create overlay
        var overlay = document.createElement('div');
        overlay.id = 'notification-popup-overlay';
        overlay.style.cssText = [
            'position: fixed',
            'inset: 0',
            'background: rgba(0, 0, 0, 0.8)',
            'backdrop-filter: blur(4px)',
            'z-index: 10000',
            'display: flex',
            'align-items: center',
            'justify-content: center',
            'padding: 20px'
        ].join(';');
        
        // Create content box
        var contentBox = document.createElement('div');
        contentBox.className = 'city-glass';
        contentBox.style.cssText = [
            'max-width: 600px',
            'width: 100%',
            'max-height: 80vh',
            'position: relative',
            'padding: 24px',
            'overflow-y: auto'
        ].join(';');
        
        // Close button
        var closeBtn = document.createElement('button');
        closeBtn.innerHTML = '×';
        closeBtn.style.cssText = [
            'position: absolute',
            'top: 12px',
            'right: 12px',
            'background: none',
            'border: none',
            'color: var(--city-light)',
            'font-size: 24px',
            'cursor: pointer',
            'padding: 4px',
            'line-height: 1',
            'opacity: 0.7',
            'transition: opacity 0.2s'
        ].join(';');
        
        closeBtn.addEventListener('click', closePopup);
        closeBtn.addEventListener('mouseenter', function() {
            closeBtn.style.opacity = '1';
        });
        closeBtn.addEventListener('mouseleave', function() {
            closeBtn.style.opacity = '0.7';
        });
        
        // Content area
        var contentArea = document.createElement('pre');
        contentArea.style.cssText = [
            'white-space: pre-wrap',
            'word-wrap: break-word',
            'font-family: "JetBrains Mono", monospace',
            'font-size: 14px',
            'line-height: 1.5',
            'color: var(--city-light)',
            'margin: 0',
            'padding-right: 40px' // Space for close button
        ].join(';');
        contentArea.textContent = content;
        
        // Assemble popup
        contentBox.appendChild(closeBtn);
        contentBox.appendChild(contentArea);
        overlay.appendChild(contentBox);
        document.body.appendChild(overlay);
        
        // Close on overlay click
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) {
                closePopup();
            }
        });
        
        // Close on Escape key
        document.addEventListener('keydown', handlePopupKeydown);
        
        // Animate in
        overlay.style.opacity = '0';
        requestAnimationFrame(function() {
            overlay.style.transition = 'opacity 0.2s ease';
            overlay.style.opacity = '1';
        });
    }

    function closePopup() {
        var overlay = document.getElementById('notification-popup-overlay');
        if (!overlay) {
            popupActive = false;
            return;
        }
        
        overlay.style.opacity = '0';
        setTimeout(function() {
            if (overlay.parentNode) {
                overlay.parentNode.removeChild(overlay);
            }
            popupActive = false;
        }, 200);
        
        // Remove keyboard listener
        document.removeEventListener('keydown', handlePopupKeydown);
    }

    function handlePopupKeydown(e) {
        if (e.key === 'Escape') {
            closePopup();
        }
    }

    // ── Event Integration ──
    function setupEventIntegration() {
        // Listen for city app events
        window.addEventListener('buildingClick', function(e) {
            var building = e.detail.buildingName;
            addNotification(
                'Accessed ' + building + ' building',
                'info',
                'Building interaction at ' + new Date().toLocaleTimeString() + '\nBuilding: ' + building
            );
        });

        window.addEventListener('missionUpdate', function(e) {
            var mission = e.detail;
            var message = 'Mission ' + (mission.status || 'updated');
            addNotification(
                message,
                'mission',
                'Mission Update Details:\n' + JSON.stringify(mission, null, 2)
            );
        });

        window.addEventListener('agentAction', function(e) {
            var action = e.detail;
            addNotification(
                'Agent ' + action.type,
                'agent',
                'Agent Action:\n' + JSON.stringify(action, null, 2)
            );
        });

        // Listen for errors
        window.addEventListener('error', function(e) {
            addNotification(
                'System Error: ' + e.message,
                'error',
                'Error Details:\n' + e.message + '\nFile: ' + e.filename + '\nLine: ' + e.lineno
            );
        });

        // Listen for city app initialization
        document.addEventListener('cityAppReady', function() {
            addNotification(
                'City HQ systems online',
                'success',
                'Office City 3D environment successfully initialized\nTimestamp: ' + new Date().toISOString()
            );
        });
    }

    // ── Initialization ──
    function init() {
        console.log('[NotificationLog] Initializing notification system...');
        
        setupEventIntegration();
        
        // Add welcome notification
        setTimeout(function() {
            addNotification(
                'Welcome to Office City HQ',
                'info',
                'Welcome to SpawnKit Office City HQ\n\nThis is your mission control center. Use the hotbar to navigate between different systems and buildings.\n\nNotifications will appear here as you interact with the environment.'
            );
        }, 1000);
        
        console.log('[NotificationLog] Notification system ready');
    }

    // ── Auto-init when DOM is ready ──
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ── Public API ──
    window.NotificationLog = {
        addNotification: addNotification,
        getLog: getLog,
        markAllRead: markAllRead,
        getUnreadCount: getUnreadCount,
        showPopup: showPopup,
        closePopup: closePopup
    };

})();