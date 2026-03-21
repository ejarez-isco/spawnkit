# Theme Template

Minimal working SpawnKit theme — copy this folder to create a new theme.

## Quick Start

```bash
# From the repo root:
./scripts/new-theme.sh my-theme "My Theme Name"

# Or manually:
cp -r server/theme-template server/office-my-theme
# Then edit theme.json and customize
```

## Files

| File | Purpose |
|------|---------|
| `theme.json` | Theme manifest — id, name, features, SDK version |
| `index.html` | Entry point — loads SDK + shared libs + theme scripts |
| `styles.css` | Starter styles (dark theme, responsive grid) |
| `app.js` | Theme logic — renders agents, missions, crons from SDK |

## How It Works

1. `theme-auth.js` handles authentication (token overlay)
2. `demo-data.js` provides fallback data for demo mode
3. `spawnkit-sdk.js` initializes `SpawnKit.data` and starts live polling
4. `app.js` reads `SpawnKit.data` and renders the UI
5. `SpawnKit.on('data:refresh', callback)` updates the UI on changes

## SDK API Reference

```javascript
// Data (always available after init)
SpawnKit.data.agents       // Array of agent objects
SpawnKit.data.subagents    // Array of sub-agent objects
SpawnKit.data.missions     // Array of mission objects
SpawnKit.data.crons        // Array of cron job objects
SpawnKit.data.metrics      // Usage metrics object
SpawnKit.data.memory       // Shared memory state
SpawnKit.data.sessions     // Raw session data
SpawnKit.data.tasks        // Task objects
SpawnKit.data.skills       // Installed skills

// Mode
SpawnKit.mode              // 'live' | 'demo' | 'degraded'

// Events
SpawnKit.on('data:refresh', fn)    // Data updated
SpawnKit.on('agent:status', fn)    // Agent status changed
SpawnKit.on('subagent:spawn', fn)  // New sub-agent spawned
SpawnKit.on('mission:new', fn)     // New mission created
SpawnKit.on('cron:trigger', fn)    // Cron job triggered

// API
SpawnKit.api.getSessions()
SpawnKit.api.getCrons()
SpawnKit.api.getAgentInfo(agentId)
SpawnKit.api.getMemory()
SpawnKit.api.sendMission(taskText)
SpawnKit.api.spawnSubagent(parent, role, task)
SpawnKit.api.forceRefresh()

// Auth (via ThemeAuth)
ThemeAuth.getToken()
ThemeAuth.fetch(url, options)  // Authenticated fetch
```

## Customization Tips

- Change CSS variables in `:root` for quick theme changes
- Add panels by creating new `<section class="panel">` blocks
- Use `SpawnKit.registerDemoData(fn)` to customize demo mode data
- See `docs/THEME-DEV-GUIDE.md` for the full guide
