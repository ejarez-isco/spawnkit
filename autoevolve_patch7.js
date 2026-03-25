const fs = require('fs');

// Read the file  
const filePath = 'server/office-executive/mission-desk.js';
let content = fs.readFileSync(filePath, 'utf8');

// Add a helper for state transitions
const stateHelper = `
  function transitionState(fromState, toState, focusEl) {
    document.body.classList.add('md-transitioning');
    setTimeout(function() {
      document.body.classList.add('md-state-' + toState);
      document.body.classList.remove('md-state-' + fromState);
    }, 10);
    setTimeout(function() {
      document.body.classList.remove('md-transitioning');
      if (focusEl) { var el = $(focusEl); if (el) el.focus(); }
    }, 310);
  }
`;

// Find the place to insert this helper (before activate function)
const beforeActivate = content.indexOf('  function activate(');
content = content.slice(0, beforeActivate) + stateHelper + '\n' + content.slice(beforeActivate);

// Replace activate function
const oldActivate = /function activate\(initialMessage\) \{[\s\S]*?updateAgentBar\(\);/;
const newActivate = `function activate(initialMessage) {
    transitionState('idle', 'chat', 'mdChatInput');
    var history = JSON.parse(localStorage.getItem(getChatHistoryKey(_currentChatAgent)) || '[]');
    renderChat(history);
    updateChatHeader();
    updateAgentBar();`;

content = content.replace(oldActivate, newActivate);

// Replace deactivate function  
const oldDeactivate = /function deactivate\(\) \{[\s\S]*?updateChatResumeBtn\(\);/;
const newDeactivate = `function deactivate() {
    transitionState('chat', 'idle', 'missionDeskInput');
    updateChatResumeBtn();`;

content = content.replace(oldDeactivate, newDeactivate);

// Write back
fs.writeFileSync(filePath, content);
console.log('ITERATION 7: Extracted state transition helper to reduce duplication');
