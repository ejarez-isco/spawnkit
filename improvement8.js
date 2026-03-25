const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// Create a helper for getting elements with null check
const helperFunction = `
    // Helper for safe element access
    function safeGetElement(id) {
        return document.getElementById(id);
    }
`;

// Insert after the NO_DATA_STYLE line or similar
content = content.replace(
    'if (focusEl) focusEl.focus();\n    }',
    'if (focusEl) focusEl.focus();\n    }' + helperFunction
);

// Simplify the closeTodoPanel to use closeOverlay pattern where possible
content = content.replace(
    'function closeTodoPanel() {\n        todoOverlay.classList.remove(\'open\');\n        closeDetailPanel();\n        document.body.style.overflow = \'\';\n    }',
    'function closeTodoPanel() {\n        closeOverlay(todoOverlay);\n        closeDetailPanel();\n    }'
);

fs.writeFileSync(filePath, content);
console.log('Simplified closeTodoPanel');