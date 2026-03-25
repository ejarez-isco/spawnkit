const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// First add the helper function
const helperFunction = `
    // Shared overlay close helper
    function closeOverlay(overlay) {
        if (!overlay) return;
        overlay.classList.remove('open');
        document.body.style.overflow = '';
    }
`;

// Insert after loadLiveAgentData declaration
content = content.replace(
    'var loadLiveAgentData = E.loadLiveAgentData;',
    'var loadLiveAgentData = E.loadLiveAgentData;' + helperFunction
);

// Replace all the close functions with helper calls
// closeDetailPanel
content = content.replace(
    'function closeDetailPanel() {\n        detailOverlay.classList.remove(\'open\');\n        document.body.style.overflow = \'\';\n    }',
    'function closeDetailPanel() {\n        closeOverlay(detailOverlay);\n    }'
);

// closeCronPanel  
content = content.replace(
    'function closeCronPanel() {\n        cronOverlay.classList.remove(\'open\');\n        document.body.style.overflow = \'\';\n    }',
    'function closeCronPanel() {\n        closeOverlay(cronOverlay);\n    }'
);

// closeMemoryPanel
content = content.replace(
    'function closeMemoryPanel() {\n        memoryOverlay.classList.remove(\'open\');\n        document.body.style.overflow = \'\';\n    }',
    'function closeMemoryPanel() {\n        closeOverlay(memoryOverlay);\n    }'
);

// closeRemotePanel - slightly different pattern
content = content.replace(
    'function closeRemotePanel() {\n        if (remoteOverlay) remoteOverlay.classList.remove(\'open\');\n        document.body.style.overflow = \'\';\n    }',
    'function closeRemotePanel() {\n        closeOverlay(remoteOverlay);\n    }'
);

fs.writeFileSync(filePath, content);
console.log('Refactored close functions to use helper');