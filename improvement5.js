const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// Fix unguarded getElementById calls
// Lines around 121-123
content = content.replace(
    "document.getElementById('detailName').textContent = agent.name;\n        document.getElementById('detailRole').textContent = agent.role;\n        document.getElementById('detailTask').textContent = agent.task || (agent.status === 'idle' ? '\ud83d\udca4 Idle' : '\u2014');",
    `var detailName = document.getElementById('detailName');
        var detailRole = document.getElementById('detailRole');
        var detailTask = document.getElementById('detailTask');
        if (detailName) detailName.textContent = agent.name;
        if (detailRole) detailRole.textContent = agent.role;
        if (detailTask) detailTask.textContent = agent.task || (agent.status === 'idle' ? '\ud83d\udca4 Idle' : '\u2014');`
);

// Fix line around 364
content = content.replace(
    "document.getElementById('detailBody').innerHTML = body;",
    `var detailBody = document.getElementById('detailBody');
        if (detailBody) detailBody.innerHTML = body;`
);

fs.writeFileSync(filePath, content);
console.log('Added null guards to getElementById calls');