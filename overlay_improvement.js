const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// Add helper functions after the variable declarations
const helperFunctions = `
    /* ═══════════════════════════════════════════════
       Shared overlay helpers
       ═══════════════════════════════════════════════ */
    function openOverlay(overlay, renderFn) {
        if (!overlay) return;
        window.closeAllPanels();
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        if (renderFn) renderFn();
    }

    function closeOverlay(overlay) {
        if (!overlay) return;
        overlay.classList.remove('open');
        document.body.style.overflow = '';
    }
`;

// Insert after the loadLiveAgentData line
content = content.replace(
    'var loadLiveAgentData = E.loadLiveAgentData;\n\n    /* ═══════════════════════════════════════════════\n       TODO Panel DOM refs + openTodoForAgent\n       ═══════════════════════════════════════════════ */',
    'var loadLiveAgentData = E.loadLiveAgentData;' + helperFunctions + '\n    /* ═══════════════════════════════════════════════\n       TODO Panel DOM refs + openTodoForAgent\n       ═══════════════════════════════════════════════ */'
);

fs.writeFileSync(filePath, content);
console.log('Added helper functions');