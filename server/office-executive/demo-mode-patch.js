// Temporary demo mode activation for SpawnKit
// This allows new users to access the app while we fix the authentication flow

(function() {
    console.log('[DEMO MODE PATCH] Activating demo mode for new users...');
    
    // Check if user has any auth state
    var hasToken = localStorage.getItem('spawnkit-token');
    var hasInstanceUrl = localStorage.getItem('spawnkit-instance-url');
    var hasConnectedOnce = localStorage.getItem('spawnkit-connected-once');
    
    // If user looks like a first-time visitor, enable demo mode
    if (!hasToken && !hasInstanceUrl && !hasConnectedOnce) {
        console.log('[DEMO MODE PATCH] New user detected - enabling demo mode');
        localStorage.setItem('spawnkit-demo-mode', '1');
        
        // Set demo mode flag immediately for auth.js
        window.__skDemoMode = true;
        
        // Set SpawnKit.authMode if available
        if (window.SpawnKit) {
            window.SpawnKit.authMode = 'demo';
        }
        
        // Show demo banner in UI
        setTimeout(function() {
            var banner = document.createElement('div');
            banner.id = 'demo-mode-banner';
            banner.style.cssText = `
                position: fixed;
                top: 60px;
                left: 50%;
                transform: translateX(-50%);
                background: linear-gradient(135deg, #FF9F0A, #FF6B35);
                color: white;
                padding: 8px 16px;
                border-radius: 20px;
                font-size: 11px;
                font-weight: 600;
                z-index: 99998;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                animation: slideDown 0.3s ease-out;
            `;
            banner.innerHTML = '🚀 Demo Mode Active - Full features available';
            document.body.appendChild(banner);
            
            // Auto-hide after 8 seconds
            setTimeout(function() {
                if (banner.parentNode) {
                    banner.style.animation = 'slideUp 0.3s ease-in forwards';
                    setTimeout(() => banner.remove(), 300);
                }
            }, 8000);
        }, 2000);
    }
    
    // Add CSS animations
    if (!document.getElementById('demo-mode-styles')) {
        var style = document.createElement('style');
        style.id = 'demo-mode-styles';
        style.textContent = `
            @keyframes slideDown {
                from { transform: translateX(-50%) translateY(-100%); opacity: 0; }
                to { transform: translateX(-50%) translateY(0); opacity: 1; }
            }
            @keyframes slideUp {
                from { transform: translateX(-50%) translateY(0); opacity: 1; }
                to { transform: translateX(-50%) translateY(-100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
})();