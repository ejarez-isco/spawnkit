const fs = require('fs');

// Update version in theme.json
const themeContent = fs.readFileSync('theme.json', 'utf8');
const updatedTheme = themeContent.replace(/"version": "1\.80\.6"/, '"version": "1.76.0"');
fs.writeFileSync('theme.json', updatedTheme);
console.log('Updated theme.json version to 1.76.0');

// Create changelog entry
const changelogEntry = `# SpawnKit Changelog

## v1.76.0 — 2026-03-26 05:52
### Fixed — QA Bug Fix Sprint (4 Critical Bugs)
- **BUG #1 (MEDIUM):** Fixed onboarding "Continue →" button staying disabled
  - **Modified:** \`onboarding.js\` line 1105 (\`initBeat2\` function)
  - Added missing input event listeners to enable button when both name and CEO fields are filled
  - Added click handler to call \`saveConfig\` and advance to beat 15
  - Debug logging: \`[Onboarding] Initializing beat 2 - Setup form\`

- **BUG #2 (MEDIUM):** Removed duplicate provider cards in onboarding 
  - **Modified:** \`onboarding.js\` lines 772-826
  - Deleted duplicate hardcoded HTML cards (Anthropic, OpenAI, Google, Ollama)
  - Kept only the dynamically generated cards via \`.map()\` + first Ollama card

- **BUG #3 (MEDIUM):** Fixed agent creation not refreshing Mission Desk team grid
  - **Modified:** \`agents.js\` line ~260 (\`createNewAgent\` function)
  - Fixed function call from \`window.MissionDesk.refreshTeam()\` to \`window.refreshMissionDeskTeam()\`
  - Debug logging: \`[Agents] Refreshing Mission Desk team grid after agent creation\`

- **BUG #4 (HIGH):** Fixed Active Missions panel being empty
  - **Modified:** \`mission-desk.js\` line 383 (\`panelRoutes.missions\` function)
  - Added \`window.openActiveMissions()\` call as first check before MissionControl fallback
  - Script tag for \`modules/active-missions.js\` was already present in \`index.html\`
  - Debug logging: \`[MissionDesk] Opening Active Missions panel\`

`;

const existingChangelog = fs.readFileSync('CHANGELOG.md', 'utf8');
const updatedChangelog = changelogEntry + existingChangelog;
fs.writeFileSync('CHANGELOG.md', updatedChangelog);
console.log('Updated CHANGELOG.md with v1.76.0 entries');
