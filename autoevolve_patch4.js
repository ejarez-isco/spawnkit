const fs = require('fs');

// Read the file  
const filePath = 'server/office-executive/mission-desk.js';
let content = fs.readFileSync(filePath, 'utf8');

// Replace unguarded getElementById calls with $ helper
content = content.replace(/document\.getElementById\('([^']+)'\)/g, "$('$1')");

// Write back
fs.writeFileSync(filePath, content);
console.log('ITERATION 4: Replaced unguarded getElementById calls with $ helper');
