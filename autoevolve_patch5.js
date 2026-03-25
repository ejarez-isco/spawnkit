const fs = require('fs');

// Read the file  
const filePath = 'server/office-executive/mission-desk.js';
let content = fs.readFileSync(filePath, 'utf8');

// Add error handling around localStorage operations that aren't already protected
// Look for pattern: localStorage.getItem(...) that's not in try-catch

// Replace patterns like: var x = localStorage.getItem(...); with try-catch
const unguardedPatterns = [
  {
    old: /var name = localStorage\.getItem\('spawnkit-user-name'\) \|\| 'User';/g,
    new: "var name; try { name = localStorage.getItem('spawnkit-user-name') || 'User'; } catch(e) { name = 'User'; }"
  },
  {
    old: /var img = localStorage\.getItem\('spawnkit-user-avatar'\) \|\| '';/g,
    new: "var img; try { img = localStorage.getItem('spawnkit-user-avatar') || ''; } catch(e) { img = ''; }"
  },
  {
    old: /var hasToken = !!localStorage\.getItem\('spawnkit-token'\) \|\| !!localStorage\.getItem\('spawnkit-api-token'\);/g,
    new: "var hasToken; try { hasToken = !!localStorage.getItem('spawnkit-token') || !!localStorage.getItem('spawnkit-api-token'); } catch(e) { hasToken = false; }"
  },
  {
    old: /var isConnectedOnce = localStorage\.getItem\('spawnkit-connected-once'\) === '1';/g,
    new: "var isConnectedOnce; try { isConnectedOnce = localStorage.getItem('spawnkit-connected-once') === '1'; } catch(e) { isConnectedOnce = false; }"
  }
];

unguardedPatterns.forEach(pattern => {
  content = content.replace(pattern.old, pattern.new);
});

// Write back
fs.writeFileSync(filePath, content);
console.log('ITERATION 5: Added error handling around localStorage operations');
