const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// Add openOverlay helper after the closeOverlay helper
content = content.replace(
    '    // Shared overlay close helper\n    function closeOverlay(overlay) {\n        if (!overlay) return;\n        overlay.classList.remove(\'open\');\n        document.body.style.overflow = \'\';\n    }',
    `    // Shared overlay helpers
    function closeOverlay(overlay) {
        if (!overlay) return;
        overlay.classList.remove('open');
        document.body.style.overflow = '';
    }
    
    function openOverlay(overlay, renderFn, focusEl) {
        if (!overlay) return;
        window.closeAllPanels();
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        if (renderFn) renderFn();
        if (focusEl) focusEl.focus();
    }`
);

// Replace openCronPanel
content = content.replace(
    /function openCronPanel\(\) {\s*window\.closeAllPanels\(\);\s*cronOverlay\.classList\.add\('open'\);\s*document\.body\.style\.overflow = 'hidden';\s*renderCronJobs\(\);\s*}/,
    'function openCronPanel() {\n        openOverlay(cronOverlay, renderCronJobs);\n    }'
);

// Replace openMemoryPanel
content = content.replace(
    /function openMemoryPanel\(\) {\s*window\.closeAllPanels\(\);\s*memoryOverlay\.classList\.add\('open'\);\s*document\.body\.style\.overflow = 'hidden';\s*renderMemory\(\);\s*}/,
    'function openMemoryPanel() {\n        openOverlay(memoryOverlay, renderMemory);\n    }'
);

// Replace openRemoteOverlay
content = content.replace(
    /function openRemoteOverlay\(\) {\s*window\.closeAllPanels\(\);\s*remoteOverlay\.classList\.add\('open'\);\s*document\.body\.style\.overflow = 'hidden';\s*renderRemote\(\);\s*}/,
    'function openRemoteOverlay() {\n        openOverlay(remoteOverlay, renderRemote);\n    }'
);

fs.writeFileSync(filePath, content);
console.log('Added openOverlay helper and refactored open functions');