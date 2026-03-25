const fs = require('fs');

const filePath = '/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js';
let content = fs.readFileSync(filePath, 'utf8');

// Extract the hero section rendering into a helper function
const heroHelper = `
    // Helper for detail panel hero section
    function renderDetailHero(agent, agentId) {
        var avatarId = AVATAR_MAP[agent.name];
        var avatarEl = document.getElementById('detailAvatar');
        if (avatarEl) {
            if (avatarId) {
                avatarEl.innerHTML = '<svg><use href="#' + esc(avatarId) + '"/></svg><div class="detail-hero-status" id="detailStatusDot"></div>';
            } else {
                avatarEl.innerHTML = '<div style="width:64px;height:64px;border-radius:50%;background:' + esc(agent.color) + ';display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px;font-weight:700">' + esc(agent.name.charAt(0)) + '</div>';
            }
        }
        var sc = (agent.status === 'active' || agent.status === 'working') ? 'var(--status-active)' :
                 (agent.status === 'busy' || agent.status === 'building') ? 'var(--status-busy)' : 'var(--status-idle)';
        var dot = document.getElementById('detailStatusDot');
        if (dot) dot.style.background = sc;

        var detailName = document.getElementById('detailName');
        var detailRole = document.getElementById('detailRole');
        var detailTask = document.getElementById('detailTask');
        if (detailName) detailName.textContent = agent.name;
        if (detailRole) detailRole.textContent = agent.role;
        if (detailTask) detailTask.textContent = agent.task || (agent.status === 'idle' ? '\ud83d\udca4 Idle' : '\u2014');
    }
`;

// Insert the helper after safeGetElement
content = content.replace(
    'return document.getElementById(id);\n    }',
    'return document.getElementById(id);\n    }' + heroHelper
);

// Replace the hero section in openDetailPanel with a function call
const heroCode = `        // Hero section
        var avatarId = AVATAR_MAP[agent.name];
        var avatarEl = document.getElementById('detailAvatar');
        if (avatarId) {
            avatarEl.innerHTML = '<svg><use href="#' + esc(avatarId) + '"/></svg><div class="detail-hero-status" id="detailStatusDot"></div>';
        } else {
            avatarEl.innerHTML = '<div style="width:64px;height:64px;border-radius:50%;background:' + esc(agent.color) + ';display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px;font-weight:700">' + esc(agent.name.charAt(0)) + '</div>';
        }
        var sc = (agent.status === 'active' || agent.status === 'working') ? 'var(--status-active)' :
                 (agent.status === 'busy' || agent.status === 'building') ? 'var(--status-busy)' : 'var(--status-idle)';
        var dot = document.getElementById('detailStatusDot');
        if (dot) dot.style.background = sc;

        document.getElementById('detailName').textContent = agent.name;
        document.getElementById('detailRole').textContent = agent.role;
        document.getElementById('detailTask').textContent = agent.task || (agent.status === 'idle' ? '\ud83d\udca4 Idle' : '\u2014');`;

content = content.replace(heroCode, '        // Hero section\n        renderDetailHero(agent, agentId);');

fs.writeFileSync(filePath, content);
console.log('Extracted hero rendering into helper function');