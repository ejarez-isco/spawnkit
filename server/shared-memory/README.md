# Shared Memory System (F009)

Runtime JSON files for cross-agent communication and state persistence. These files provide atomic read/write operations for shared data between agents and system components.

## Runtime Files

**Communication:**
- `communications.json` — Cross-agent communication logs and message queues
- `roster.json` — Agent roster and team data, active agent tracking

**System State:**
- `missions.json` — Mission state cache and persistence
- `preferences.json` — Agent and user preferences, configuration overrides

## File Characteristics

**Atomic Operations:**
- All read/write operations are atomic to prevent corruption
- Managed by `lib/memory-manager.js` with proper locking
- Safe for concurrent access from multiple agents/processes

**Runtime Only:**
- Files are NOT committed to git
- Generated and managed automatically by the system
- Can be safely deleted to reset to clean state
- Automatically recreated when needed

**JSON Structure:**
- All files contain valid JSON data
- Schema-validated for consistency
- Backward-compatible updates when possible

## Usage Pattern

Access shared memory through the memory manager API:

```javascript
const memoryManager = require('../lib/memory-manager.js');

// Read shared data
const communications = await memoryManager.read('communications');

// Update atomically
await memoryManager.write('roster', updatedRosterData);

// Append to communication log
await memoryManager.append('communications', newMessage);
```

## Data Persistence

The shared memory system provides:
- **Durability**: Data persists across agent restarts
- **Consistency**: Atomic operations prevent partial writes
- **Isolation**: Each file can be locked independently
- **Atomicity**: Either the full operation succeeds or fails cleanly

This enables reliable coordination between multiple agents and system components while maintaining data integrity.