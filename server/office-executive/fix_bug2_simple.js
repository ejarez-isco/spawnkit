// BUG #2 FIX: Remove lines 772-826 (duplicate provider cards)
const fs = require('fs');
const content = fs.readFileSync('onboarding.js', 'utf8');
const lines = content.split('\n');

console.log(`[BUG #2] Removing duplicate cards from line 772 to 826`);

// Remove lines 772-826 (0-indexed: 771-825)
const newLines = [
  ...lines.slice(0, 771), // Keep everything before line 772
  ...lines.slice(826)     // Keep everything after line 826
];

const newContent = newLines.join('\n');
fs.writeFileSync('onboarding.js', newContent);
console.log('BUG #2 FIXED: Removed duplicate provider cards');
