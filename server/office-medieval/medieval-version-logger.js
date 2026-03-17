// ═══════════════════════════════════════════════════════════════
// Medieval Office Version Logger
// Shows commit hash and build info in console for deployment tracking
// ═══════════════════════════════════════════════════════════════

(function() {
    'use strict';
    
    // Build info - updated automatically during deployment
    const BUILD_INFO = {
        commit: '4a1fcbd', // Last commit hash
        timestamp: '2026-03-17T22:33:08Z',
        branch: 'main',
        environment: 'production'
    };
    
    // Console styling for better visibility
    const styles = {
        header: 'color: #c9a959; font-weight: bold; font-size: 14px;',
        info: 'color: #f4e4bc; font-size: 12px;',
        commit: '4a1fcbd'
    };
    
    // Log version info immediately
    console.log('%c🏰 Medieval Office Build Info', styles.header);
    console.log('%c├─ Commit: %c' + BUILD_INFO.commit + '%c (' + BUILD_INFO.branch + ')', 
                styles.info, styles.commit, styles.info);
    console.log('%c├─ Deployed: %c' + BUILD_INFO.timestamp, styles.info, styles.commit);
    console.log('%c└─ Environment: %c' + BUILD_INFO.environment, styles.info, styles.commit);
    
    // Expose build info globally for debugging
    window.MEDIEVAL_BUILD = BUILD_INFO;
    
    // Add to debug function
    window.getBuildInfo = function() {
        return {
            ...BUILD_INFO,
            userAgent: navigator.userAgent,
            timestamp: new Date().toISOString(),
            location: window.location.href
        };
    };
    
    console.log('%c🔧 Debug: Type getBuildInfo() to see full build details', 
                'color: rgba(201,169,89,0.6); font-size: 10px;');
    
})();