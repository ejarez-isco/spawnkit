const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// Remove excessive empty lines (more than 2 consecutive empty lines)
content = content.replace(/\n\n\n+/g, '\n\n');

// Remove trailing whitespace on lines
content = content.replace(/[ \t]+$/gm, '');

fs.writeFileSync(filePath, content);
console.log('Cleaned up whitespace');