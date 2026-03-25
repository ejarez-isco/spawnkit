const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// Fix the edit form getElementById calls (around line 630)
content = content.replace(
    /var name = document\.getElementById\('editName'\)\.value\.trim\(\);\s*var role = document\.getElementById\('editRole'\)\.value\.trim\(\);\s*var traits = document\.getElementById\('editTraits'\)\.value\.trim\(\);/,
    `var nameEl = document.getElementById('editName');
                    var roleEl = document.getElementById('editRole');
                    var traitsEl = document.getElementById('editTraits');
                    if (!nameEl || !roleEl || !traitsEl) return;
                    var name = nameEl.value.trim();
                    var role = roleEl.value.trim();
                    var traits = traitsEl.value.trim();`
);

// Fix the cron form getElementById calls (around line 982)
content = content.replace(
    /var name = document\.getElementById\('cronCreateName'\)\.value\.trim\(\);\s*var schedule = document\.getElementById\('cronCreateSchedule'\)\.value\.trim\(\);\s*var task = document\.getElementById\('cronCreateTask'\)\.value\.trim\(\);/,
    `var nameEl = document.getElementById('cronCreateName');
        var scheduleEl = document.getElementById('cronCreateSchedule');
        var taskEl = document.getElementById('cronCreateTask');
        if (!nameEl || !scheduleEl || !taskEl) return;
        var name = nameEl.value.trim();
        var schedule = scheduleEl.value.trim();
        var task = taskEl.value.trim();`
);

fs.writeFileSync(filePath, content);
console.log('Added null guards to more getElementById calls');