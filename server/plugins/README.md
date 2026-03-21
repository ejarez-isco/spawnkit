# Plugin System

SpawnKit's plugin marketplace and runtime system for extending AI agent capabilities.

## Core Files

**Plugin Server:**
- `plugins-server.js` — Plugin marketplace server and plugin system runtime

## Plugin Architecture

**Plugin Loading:**
- Plugins are discovered and registered automatically at startup
- Each plugin exports a standard interface for integration
- Plugin metadata includes capabilities, dependencies, and version info
- Runtime plugin invocation through standardized hooks

**Plugin Registration:**
- Plugins register with the server on load
- Capabilities are declared and validated
- Dependencies are resolved automatically
- Sandboxed execution environment for security

**Plugin Invocation:**
- Event-driven plugin system
- Hooks for agent actions, chat processing, and workflow steps
- Async plugin execution with timeout handling
- Error isolation prevents plugin failures from affecting core system

## Marketplace Integration

**Plugin Discovery:**
- Browse plugins by category (Productivity, Development, Business, etc.)
- Search functionality with keywords and filters
- Verified plugin system with trusted developer badges
- Download counts, ratings, and community feedback

**Plugin Management:**
- Install/uninstall plugins via CLI or web interface
- Version management and update notifications
- Dependency resolution and conflict detection
- Plugin configuration and settings management

## API Endpoints

**Marketplace API:**
```bash
GET /api/plugins                    # List all plugins
GET /api/plugins?category=development  # Filter by category  
GET /api/plugin/{plugin-id}         # Get plugin details
GET /api/categories                 # List categories
```

**Plugin Runtime API:**
```bash
POST /api/plugin/{plugin-id}/invoke   # Execute plugin action
GET /api/plugin/{plugin-id}/status    # Get plugin status
```

## Development

**Creating Plugins:**
1. Follow the plugin schema specification
2. Implement required hooks and interfaces
3. Include proper metadata and documentation
4. Submit for marketplace review

**Plugin Schema:**
```javascript
{
  id: 'unique-plugin-id',
  name: 'Plugin Name',
  description: 'Plugin functionality description',
  category: 'development',
  version: '1.0.0',
  hooks: ['agent-action', 'chat-process'],
  dependencies: ['openai-api'],
  install_command: 'spawnkit install unique-plugin-id'
}
```

The plugin system is designed for extensibility while maintaining security and stability of the core SpawnKit platform.