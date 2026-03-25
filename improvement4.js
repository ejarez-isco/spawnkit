const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// Replace the detail panel opening pattern
content = content.replace(
    'window.closeAllPanels();\n        detailOverlay.classList.add(\'open\');\n        detailClose.focus();\n        document.body.style.overflow = \'hidden\';',
    'openOverlay(detailOverlay, null, detailClose);'
);

fs.writeFileSync(filePath, content);
console.log('Refactored detailOverlay open to use helper');