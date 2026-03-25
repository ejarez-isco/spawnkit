const fs = require('fs');

// Read the file  
const filePath = 'server/office-executive/mission-desk.js';
let content = fs.readFileSync(filePath, 'utf8');

// Remove excessive empty lines (multiple consecutive empty lines -> single)
content = content.replace(/\n\n\n+/g, '\n\n');

// Remove trailing spaces
content = content.replace(/ +$/gm, '');

// Look for a specific pattern of multiple empty lines in helpers section
const pattern = /(\n\n){8,}/;
const matches = content.match(pattern);
if (matches) {
  content = content.replace(pattern, '\n\n');
}

// Write back
fs.writeFileSync(filePath, content);
console.log('ITERATION 2: Cleaned up excessive whitespace');
