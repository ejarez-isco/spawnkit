const fs = require('fs');

// Read the file  
const filePath = 'server/office-executive/mission-desk.js';
let content = fs.readFileSync(filePath, 'utf8');

// Extract agent card rendering from renderTeamGrid 
const newHelper = `
  function renderAgentCard(a) {
    var isTemplate = a.real === false && _isConnected;
    if (!_isConnected && a.real === false) console.log('[MissionDesk] Showing template agent at full opacity (demo mode):', a.name);
    var av = a.avatar
      ? '<svg viewBox="0 0 48 48"><use href="' + a.avatar + '"/></svg>'
      : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:20px;background:' + (a.color||'#007AFF') + '22;border-radius:50%;">' + esc(a.name.charAt(0)) + '</div>';
    var templateStyle = isTemplate ? 'opacity:0.5;' : '';
    var roleLabel = isTemplate ? esc(a.role) + ' (template)' : esc(a.role);
    return '<button class="md-agent' + (isTemplate ? ' md-agent--template' : '') + '" data-agent-id="' + a.id + '" aria-label="' + esc(a.name) + '" style="' + templateStyle + '">' +
      '<div class="md-agent-avatar">' + av +
        '<span class="md-agent-status' + (a.status==='active' ? ' md-agent-status--active' : '') + '"></span>' +
      '</div>' +
      '<div class="md-agent-name">' + esc(a.name) + '</div>' +
      '<div class="md-agent-role">' + roleLabel + '</div>' +
    '</button>';
  }
`;

// Find the renderTeamGrid function and replace it
const oldRenderTeamGrid = /function renderTeamGrid\(container\) \{[\s\S]*?bindTeamClicks\(container\);\s*\}/;

const newRenderTeamGrid = `function renderTeamGrid(container) {
    if (!container) return;
    var agents = getAllAgents();
    container.innerHTML = agents.map(renderAgentCard).join('') +
    '<button class="md-agent md-agent--add" aria-label="Add Agent">' +
      '<div class="md-agent-avatar"><div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:24px;border-radius:50%;border:2px dashed rgba(255,255,255,0.3);">+</div></div>' +
      '<div class="md-agent-name">Add Agent</div>' +
      '<div class="md-agent-role">New</div>' +
    '</button>';
    bindTeamClicks(container);
  }`;

// Insert helper before renderTeamGrid
content = content.replace(oldRenderTeamGrid, newHelper + '\n' + newRenderTeamGrid);

// Write back
fs.writeFileSync(filePath, content);
console.log('ITERATION 3: Extracted renderAgentCard helper to reduce complexity');
