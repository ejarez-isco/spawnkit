// BUG #3 FIX: Fix Mission Desk team grid refresh function call
const fs = require('fs');
const content = fs.readFileSync('agents.js', 'utf8');

// Replace the incorrect function call with the correct one
const oldCall = 'if (window.MissionDesk && typeof window.MissionDesk.refreshTeam === \'function\') {\n                window.MissionDesk.refreshTeam();\n            }';
const newCall = 'if (typeof window.refreshMissionDeskTeam === \'function\') {\n                console.log(\'[Agents] Refreshing Mission Desk team grid after agent creation\');\n                window.refreshMissionDeskTeam();\n            }';

const newContent = content.replace(oldCall, newCall);

if (newContent !== content) {
    fs.writeFileSync('agents.js', newContent);
    console.log('BUG #3 FIXED: Updated Mission Desk team grid refresh call');
} else {
    console.log('Pattern not found, trying alternative approach...');
    // Alternative: find the line with MissionDesk.refreshTeam and replace it
    const lines = content.split('\n');
    let found = false;
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('MissionDesk.refreshTeam')) {
            lines[i] = '            if (typeof window.refreshMissionDeskTeam === \'function\') {';
            lines[i + 1] = '                console.log(\'[Agents] Refreshing Mission Desk team grid after agent creation\');';
            lines[i + 2] = '                window.refreshMissionDeskTeam();';
            found = true;
            break;
        }
    }
    if (found) {
        fs.writeFileSync('agents.js', lines.join('\n'));
        console.log('BUG #3 FIXED: Updated Mission Desk team grid refresh call (alternative method)');
    } else {
        console.log('Could not find the function call to fix');
    }
}
