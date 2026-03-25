const fs = require('fs');

// Read the file  
const filePath = 'server/office-executive/mission-desk.js';
let content = fs.readFileSync(filePath, 'utf8');

// Remove unused variables
content = content.replace(/\s*var _realAgentSessions = \[\];\n/, '');

// Write back
fs.writeFileSync(filePath, content);
console.log('ITERATION 6: Removed unused _realAgentSessions variable');
