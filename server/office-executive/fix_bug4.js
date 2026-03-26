// BUG #4 FIX: Add openActiveMissions call to panelRoutes.missions
const fs = require('fs');
const content = fs.readFileSync('mission-desk.js', 'utf8');

// Find the missions function and add the openActiveMissions call as the first check
const oldMissionsFunction = `    missions: function() {
      if (window.MissionControl) { window.MissionControl.open(); return; }`;

const newMissionsFunction = `    missions: function() {
      if (typeof window.openActiveMissions === 'function') {
        console.log('[MissionDesk] Opening Active Missions panel');
        window.openActiveMissions();
        return;
      }
      if (window.MissionControl) { window.MissionControl.open(); return; }`;

const newContent = content.replace(oldMissionsFunction, newMissionsFunction);

if (newContent !== content) {
    fs.writeFileSync('mission-desk.js', newContent);
    console.log('BUG #4 FIXED: Added openActiveMissions call to panelRoutes.missions');
} else {
    console.log('Could not find the missions function to fix');
}
