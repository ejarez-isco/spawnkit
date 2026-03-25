const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// Look for a simple dead code removal opportunity instead
// Remove the commented out "Meeting Panel elements" that seem unused
content = content.replace(
    /\/\/ Meeting Panel elements\s*var meetingOverlay\s*= document\.getElementById\('meetingOverlay'\);\s*var meetingBackdrop = document\.getElementById\('meetingBackdrop'\);\s*var meetingClose\s*= document\.getElementById\('meetingClose'\);\s*var meetingContent\s*= document\.getElementById\('meetingContent'\);/g,
    '// Meeting Panel elements (removed unused vars)'
);

fs.writeFileSync(filePath, content);
console.log('Removed unused meeting panel variables');